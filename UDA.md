# User Discovery Agent (UDA): flow, data and tables

This document describes the User Discovery Agent as it is implemented in the backend on branch `feature/prd_agent_workflow`, so another agent or developer can follow the whole flow without reading the code first. Every statement here comes from the code in `backend/app/services/answers/`, `backend/app/services/chunk_mapping_service.py` and `backend/app/api/routes/answers.py`, and from `DATABASE_TABLES.md`. Where something is not verified, the text says so.

---

## 1. What the agent does, in one paragraph

Users upload documents or type notes into a project. The **Helper Agent** (a separate agent, the "mapping job") reads each chunk of text and tags it with the discovery checkpoints it answers, quoting the exact evidence. The **User Discovery Agent** (agent code `USER_AGENT`) then receives, for each of the 19 User checkpoints, the mapped chunks plus the current approved answer and any owner note. It writes a **proposed answer** per checkpoint, with a status, a completion score, missing information, clarification questions and the chunks it relied on. The project owner reviews each proposal and approves it, which creates a numbered, immutable version of the checkpoint answer. Approved answers later feed the BRD and PRD generators.

The agent never writes approved answers itself. It only writes **proposals**. Only the owner, through an approve call, changes an approved answer.

---

## 2. Vocabulary

| Term | Meaning in code |
|---|---|
| Checkpoint | One row of `discovery_checkpoints` in the USER pillar (codes `USR-01`..`USR-19`, all `is_active = 1`). Question the documents should answer. |
| Mapping | A row of `context_checkpoint_mappings`: "this chunk is evidence for this checkpoint", produced by the Helper Agent. Only `is_active = 1` mappings are used. |
| Evidence | A row of `mapping_evidence`: the quote inside the chunk that justifies a mapping (offsets into the document text). |
| Run | A row of `agent_runs` with `run_type = 'pillar_answer'`. One call to the UDA plus the storage of its result. |
| Answer | A row of `project_checkpoint_answers`: the current state of one checkpoint in one project. One row per (project, checkpoint). |
| Proposal | A row of `checkpoint_answer_proposals`: what one run said about one checkpoint. At most one `PENDING` proposal per answer. |
| Version | A row of `checkpoint_answer_versions`: an approved, numbered, immutable snapshot of the answer text. |
| Owner input | Free text the owner typed for one checkpoint (`project_checkpoint_answers.owner_input`). Sent to the agent on the next run for that checkpoint. |

---

## 3. Triggers: how a run starts

A run is always `execute_run()` in `answer_pipeline.py`, executed by `run_in_background(project_id, checkpoint_ids, chunk_ids)`. Four things start it.

| Trigger | Where | `checkpoint_ids` | `chunk_ids` | Notes |
|---|---|---|---|---|
| Owner clicks "Run" | `POST /api/projects/{id}/user-discovery/runs` (`answers.py`) | all | none | `request_run` checks first (see section 4) |
| Owner clicks "Regenerate" on one checkpoint | `POST .../checkpoints/{checkpoint_id}/regenerate` | `[checkpoint_id]` | none | Same checks |
| Owner submits input for a checkpoint | `POST .../checkpoints/{checkpoint_id}/input` | `[checkpoint_id]` | none | Saves the text, then starts a run |
| Mapping finished | `_start_user_discovery_if_ready()`, `_start_tech_discovery_if_ready()` and `_start_data_discovery_if_ready()` in `chunk_mapping_service.py` | all | the chunks this mapping job just mapped | Automatic, one start per agent (User, Tech, Data). Each starts only if no chunk is still pending and that agent has no active run. Runs in a daemon thread. |

Approving a proposal does **not** start a run. It calls `brd_service.refresh_brd(project_id)` in the background instead (see section 9).

`run_in_background` takes a per-project in-process lock (`threading.Lock`, `answer_pipeline.py`). If the lock is already held, the second call logs a message and returns without doing anything. The lock lives in one process only (see section 12).

---

## 4. Pre-run checks (`request_run`, `save_owner_input`)

Checked in this order, with the HTTP error each produces:

1. The project belongs to the caller (`require_owner`): otherwise **404 `PROJECT_NOT_FOUND`**.
2. No run is active for the project (in-process lock): otherwise **409 `RUN_ALREADY_IN_PROGRESS`**.
3. No chunk of the project is `PENDING` or `IN_PROGRESS` (`pending_mapping_count`): otherwise **409 `MAPPING_IN_PROGRESS`** with the count.
4. There is at least one active User mapping to send (`project_mapping_rows`): otherwise **422 `NO_EVIDENCE`**.

For owner input, `save_owner_input` also rejects empty text (**422 `EMPTY_INPUT`**), a checkpoint that is not an active User checkpoint (**404 `CHECKPOINT_NOT_FOUND`**), and the same running/mapping checks. Input is trimmed, stored, and only then is the run started.

Note: the automatic trigger in section 3 skips checks 3 and 4 and instead checks the pending count itself before starting.

---

## 5. The run, step by step (`execute_run`)

1. **Build the batch** (`build_agent_batch`, `user_context.py`). See section 6 for what is read.
   - If the batch is empty (no checkpoint definitions, or with `chunk_ids` no checkpoint has evidence in that set), the run returns `nothing_to_run`. **No `agent_runs` row is written.**
2. **Look up the agent**: the `agents` row with `agent_code = 'USER_AGENT'` (id 5 in the live DB). If it is missing, a `RuntimeError` is raised, which the code does not catch. The message says to run migrations.
3. **Insert the run**: an `agent_runs` row with `status = 'running'`, `run_type = 'pillar_answer'`, `chunk_count` (distinct chunks sent), and `batch_id = 'PILLAR-' + 12 random hex characters`. **Committed** before the agent call, so the run is visible while it executes. The database session is released before the slow call.
4. **Call the agent** (`call_user_agent`, `user_agent.py`). One HTTP POST to the Agent5i webhook with a 300 s timeout (`USER_AGENT_TIMEOUT_SECONDS`). Section 7 gives the exact request and response.
5. **Unwrap the answer** (`final_output`): see section 8.
6. **Validate every proposal** (`parse_proposals`): see section 8. Each checkpoint ends up either accepted or failed. Nothing is dropped silently.
7. **Store the result** (`_store`), in **one transaction**:
   - For each sent checkpoint that was accepted: get or create its `project_checkpoint_answers` row, write a new `checkpoint_answer_proposals` row (superseding the previous `PENDING` one if any), write the `proposal_evidence` rows, set the answer's `status`, and add an `agent_run_checkpoints` row with status `ANSWERED`.
   - For each checkpoint that failed: add an `agent_run_checkpoints` row with status `FAILED`.
   - Set the run to `status = 'succeeded'`, save `raw_output` (the whole agent reply as JSON), `completed_at`, and `error_message` (a summary of the failed checkpoints, if any).
8. **If anything raises** (`AgentCallError`, `ContractError`, or any other exception), `_fail_run` rolls back, sets the run to `status = 'failed'` with the message (cut to 1000 characters), keeps `raw_output` if the reply arrived, and adds one `agent_run_checkpoints` row with `FAILED` for every sent checkpoint. **Nothing from that run's proposals is kept.**
9. The lock is released in `finally`.

A run therefore ends as `succeeded` (even if some checkpoints failed) or `failed` (nothing stored).

---

## 6. What the run reads from the database

### 6.1 `discovery_pillars` and `discovery_checkpoints` (read only)

`active_user_checkpoints`: every `discovery_checkpoints` row whose pillar has `code = 'USER'` and whose `is_active = 1`. Sorted by `sort_order`, then `id`. Live: 19 rows, codes `USR-01`..`USR-19`. The fields sent to the agent are: `id`, `code`, `name`, `description`, `question`, `why_it_matters`, `priority`, `readiness_required_count`, `feeds_details`, `sort_order`, `is_active`, and `config_json` (parsed from JSON text; holds `expected_information` and `evidence_examples`).

### 6.2 `context_checkpoint_mappings` + `mapping_evidence` + `context_chunks` + `context_content` + `context_sources` + `discovery_checkpoints` (read only)

`project_mapping_rows`, one row per evidence item, filtered to:

- `context_checkpoint_mappings.project_id = :project` and `is_active = 1`
- `context_sources.deleted_at IS NULL` (soft-deleted documents are excluded)
- checkpoint in the USER pillar and active
- optionally `checkpoint_id IN (...)` (regenerate) and, for auto-start, only the chunks just mapped

It returns, per row: `mapping_id`, `checkpoint_id`, `checkpoint_code`, `chunk_id`, `chunk_number`, `chunk_text`, `page_number`, `source_id`, `source_title` (the original file name, or the note title), the evidence quote and reason, and the evidence offsets. Ordered by source, chunk number, mapping and evidence id.

The rows are then grouped in Python: for each checkpoint, one entry per distinct chunk (the first evidence row wins). A chunk that has several evidence quotes for the same checkpoint is sent once.

### 6.3 `project_checkpoint_answers` (read, and written later)

`current_answers`: the row for each sent checkpoint in this project, if one exists. Used to build `current_answer` and `owner_input` in the request.

### 6.4 `agents` (read)

`agents` row with `agent_code = 'USER_AGENT'`, for the `agent_id` of the run.

### 6.5 `context_chunks` (read, for the counts)

`pending_mapping_count` and `failed_mapping_count` count chunks whose `mapping_status` is `PENDING`/`IN_PROGRESS` (blocking) or `FAILED` (reported to the UI) in non-deleted sources of the project.

---

## 7. The agent call

### 7.1 Transport

- Method `POST` to `AGENT5I_WEBHOOK_URL` (shared webhook with the other Agent5i agents).
- Body is a JSON object:

```json
{
  "username": "<AGENT5I_USERNAME>",
  "password": "<AGENT5I_PASSWORD>",
  "name": "User Discovery Agent",
  "source_files": "USER DISCOVERY REQUEST\n{ ...batch JSON... }"
}
```

  The key `source_files` comes from `AGENT5I_SOURCE_INPUT_NAME`. The `name` comes from `AGENT5I_USER_AGENT_NAME` (default `"User Discovery Agent"`). The text after `USER DISCOVERY REQUEST` line is the batch below.
- Timeout: `USER_AGENT_TIMEOUT_SECONDS` (default 300).
- The client does **not** retry (see section 12).
- Not configured → `AgentCallError` ("Agent5i is not configured").
- HTTP error → `AgentCallError("Agent5i returned HTTP <code>.")`.
- Network error → `AgentCallError`.
- Reply not JSON → `ContractError`.
- Reply JSON without `success: true` → `AgentCallError`.

### 7.2 The batch (the agent's input)

```json
{
  "project_id": 12,
  "run_id": null,
  "agent": { "agent_code": "USER_DISCOVERY_AGENT", "pillar_code": "USER_DISCOVERY" },
  "checkpoints": [
    {
      "checkpoint": {
        "id": 101,
        "code": "USR-01",
        "name": "Problem Statement",
        "description": "...",
        "question": "What problem are we trying to solve...?",
        "why_it_matters": "...",
        "priority": "high",
        "readiness_required_count": 1,
        "feeds_details": "...",
        "sort_order": 1,
        "is_active": true,
        "config_json": { "expected_information": ["..."], "evidence_examples": ["..."] }
      },
      "chunk_ids": ["5501", "5507"],
      "evidence": [
        {
          "chunk_id": 5501,
          "source_title": "Scheduler brief.docx",
          "page_number": 2,
          "chunk_text": "...full chunk text..."
        }
      ],
      "current_answer": { "text": "...", "status": "APPROVED", "is_completed": true,
                          "completion_score": 0.9, "approved_at": "2026-11-20T10:00:00" },
      "owner_input": "optional text typed by the owner, or null"
    }
  ]
}
```

Facts about the batch:

- `checkpoints` contains **every** active User checkpoint, including those with no evidence (`chunk_ids` and `evidence` are then empty), so the agent can report what is missing. The exception is a run limited by `checkpoint_ids` or `chunk_ids`, which only includes the selected checkpoints.
- `current_answer` is `null` when the checkpoint has no approved text.
- `chunk_ids` are strings in the request. The agent must return them as text too, or as whole numbers (section 8 accepts both).
- `run_id` is always `null` in the request.
- Each `evidence` item carries the full chunk text. This is the main size driver. There is no size cap on the batch.

### 7.3 The reply

The platform wraps the agent's answer in several layers. Only the innermost object is read:

```json
{
  "success": true,
  "message": "<JSON string>"
}
```

`message` decodes to either the object with `proposals`, or to an object `{ "chunk_results": "<JSON string>" }` whose decoded value holds `proposals`. `final_output` unwraps up to 4 layers (`MAX_UNWRAP_DEPTH = 4`) and raises `ContractError` if no `proposals` list is found.

The object that holds the answer:

```json
{
  "proposals": [
    {
      "checkpoint_code": "USR-01",
      "checkpoint_id": 101,
      "status": "Pending Approval",
      "is_completed": true,
      "completion_score": 0.85,
      "proposed_answer": "The problem is ...",
      "missing_information": ["Measured baseline for appointment no-shows."],
      "clarification_questions": ["What is the current no-show rate?"],
      "evidence": [
        { "chunk_id": "5501", "reason": "States the coordination problem directly." }
      ]
    }
  ]
}
```

---

## 8. Validation of the reply (`parse_proposals`, `_validate`)

Every proposal is checked on its own. A bad proposal fails only its own checkpoint. The others are still stored.

| Rule | Effect when violated |
|---|---|
| A proposal whose `checkpoint_code` was not sent in this run is ignored. | Silently skipped. |
| A second proposal for the same checkpoint is ignored, with a warning. | Warning only. |
| If `checkpoint_id` is present, it must equal the id of the sent checkpoint with that code. A `bool` is rejected. | Checkpoint fails. |
| `status` must be `Pending Approval` or `Needs Clarification`. | Checkpoint fails. |
| `proposed_answer` must be a string. For `Pending Approval` it must not be blank. | Checkpoint fails. |
| `is_completed` from the agent is **ignored**. It is set to `status == 'Pending Approval'`. | None. |
| `completion_score` is optional. When sent, it must be a number from 0 to 1 (not a bool), rounded to 2 decimals. When absent, it is stored as NULL and the status alone decides completion. | Checkpoint fails only when a sent value is invalid. |
| The list of proposals may be named `proposals` or `checkpoint_results` (both are unwrapped the same way). Evidence reason may be `reason` or `supporting_information`. | None. |
| The list must be a JSON array. A prose string in its place fails the whole run: `Agent final output has no proposals list.` | Run fails. |
| Each evidence `chunk_id` (text or whole number) must be one of the chunks sent for that checkpoint. Other ids are dropped with a warning. | Evidence item dropped. |
| `missing_information` and `clarification_questions`: non-empty strings only. | Non-strings dropped. |
| A checkpoint sent but not answered gets the failure "The agent returned no proposal for this checkpoint." | Checkpoint fails. |

The two statuses mean:

- `Pending Approval`: the agent believes the checkpoint has enough evidence. The answer is complete (`is_completed = true`) and can be approved.
- `Needs Clarification`: the agent could not answer. `proposed_answer` may be empty. Missing information and questions are shown to the owner. The owner can still approve the (empty) text, though the approve endpoint refuses an empty answer (see section 9).

---

## 9. What happens to each accepted proposal (`_store_proposal`)

For a checkpoint that was accepted:

1. Find the current `PENDING` proposal of the answer, if any. Its `status` becomes `SUPERSEDED` (flushed first, to free the unique slot), and the new proposal's id is written to its `superseded_by_proposal_id`.
2. Insert the `checkpoint_answer_proposals` row:
   - `current_answer_id` = the answer's id
   - `agent_run_id` = this run
   - `base_version_number` = the highest existing version number of the answer (0 if none). The approve call checks this (section 9.1).
   - `proposed_answer`, `completion_score`, `agent_status`, `is_completed`
   - `missing_information` and `clarification_questions` as JSON text
   - `status = 'PENDING'`
3. Insert `proposal_evidence` rows, one per cited chunk. If the agent cited no valid chunk, **every chunk sent for that checkpoint** is linked, so the owner always sees evidence. Each row keeps the `mapping_id` that justified the chunk and the agent's reason (or NULL).
4. Set the answer's `status`: `APPROVED` if it was ever approved (`approved_at` set), otherwise `PENDING_REVIEW`.
5. The run's `agent_run_checkpoints` row gets `ANSWERED`.

Example rows after one successful run for `USR-01`:

`project_checkpoint_answers` (one row, per project and checkpoint):

| id | project_id | checkpoint_id | current_answer | status | is_completed | completion_score | approved_by | approved_at | owner_input |
|---|---|---|---|---|---|---|---|---|---|
| 40 | 12 | 101 | NULL | PENDING_REVIEW | 0 | NULL | NULL | NULL | NULL |

`checkpoint_answer_proposals` (one row, status PENDING):

| id | current_answer_id | agent_run_id | base_version_number | proposed_answer | completion_score | status | agent_status | is_completed | missing_information | clarification_questions |
|---|---|---|---|---|---|---|---|---|---|---|
| 88 | 40 | 131 | 0 | "The problem is ..." | 0.85 | PENDING | Pending Approval | 1 | `["Measured baseline..."]` | `["What is the current no-show rate?"]` |

`proposal_evidence`:

| id | proposal_id | context_chunk_id | mapping_id | reason |
|---|---|---|---|---|
| 301 | 88 | 5501 | 1204 | "States the coordination problem directly." |

### 9.1 Owner approval (`approve_proposal`, `answer_review.py`)

`POST /api/projects/{id}/user-discovery/proposals/{proposal_id}/approve` with an optional `override_text`.

Checks, in order:

1. The owner owns the project (**404 `PROJECT_NOT_FOUND`**).
2. The proposal exists and belongs to this project (**404 `PROPOSAL_NOT_FOUND`**).
3. It is not already `APPROVED` (**409 `ALREADY_APPROVED`**) and not `SUPERSEDED` (**409 `PROPOSAL_SUPERSEDED`**).
4. The text to save is `override_text` (trimmed) if non-empty, otherwise `proposed_answer`. Empty text → **409 `NO_ANSWER_TO_APPROVE`**.
5. The proposal's `base_version_number` must equal the current latest version. Otherwise **409 `STALE_PROPOSAL`** ("a newer answer was approved after this proposal").

Then, in one transaction:

- Insert `checkpoint_answer_versions`: `version_number = latest + 1`, `answer_text`, `source = 'MANUAL'` if an override was typed, else `'AI_PROPOSAL'`, `proposal_id`, `created_by = owner`.
- Copy each `proposal_evidence` row into `checkpoint_answer_evidence` linked to the new version.
- Update `project_checkpoint_answers`: `current_answer`, `status = 'APPROVED'`, `is_completed` and `completion_score` from the proposal, `completion_updated_by_run_id`, `approved_by`, `approved_at`, `updated_at`.
- Set the proposal `status = 'APPROVED'` and `reviewed_at`.

Then the route calls `brd_service.refresh_brd(project_id)` in the background, so the BRD is rewritten from the new approved answer.

Versions are never edited. A new version always gets the next number. Approving a `Needs Clarification` proposal with blank text is refused; with override text it is accepted as a manual version.

### 9.2 The review screen (`build_overview`)

`GET /api/projects/{id}/user-discovery` returns, for each of the 19 checkpoints: the checkpoint definition (`id`, `code`, `name`, `question`), `current_answer` (text, status, completion, approval time), `owner_input`, `chunk_count` and the `evidence` list (chunk id, source title, page, full chunk text), and `pending_proposal` (proposal id, text, status, completion, base version, questions, missing information, and the evidence with reasons). It also returns `running`, `pending_mapping_chunks` and `failed_mapping_chunks`.

Note: this is the heaviest read in the feature. It loads full chunk text for every checkpoint, one query per pending proposal for its evidence, and is polled by the UI (see `DATABASE_OPTIMIZATION_IMPLEMENTATION_PLAN.md`).

---

## 10. State machine

### 10.1 Run (`agent_runs`, `run_type = 'pillar_answer'`)

```
running ──> succeeded    (reply parsed and stored; some checkpoints may be FAILED)
running ──> failed       (agent error, contract error or crash; nothing stored)
```

Set `running` at insert, so a run that never finishes stays `running` (see section 12).

### 10.2 Answer (`project_checkpoint_answers.status`)

```
NOT_STARTED ──(first accepted proposal)──> PENDING_REVIEW
PENDING_REVIEW ──(approve)──> APPROVED
APPROVED ──(new accepted proposal)──> APPROVED      (approved text stays until the next approve)
```

A new accepted proposal on an `APPROVED` answer keeps `APPROVED`, because `_store_proposal` sets `APPROVED` when `approved_at` is set. The approved text does not change until the owner approves the new proposal.

### 10.3 Proposal (`checkpoint_answer_proposals.status`)

```
PENDING ──(approve)──> APPROVED
PENDING ──(a newer proposal for the same answer is stored)──> SUPERSEDED
```

At most one `PENDING` per answer (filtered unique index `ux_checkpoint_answer_proposals_one_pending`).

### 10.4 Checkpoint inside a run (`agent_run_checkpoints.status`)

`ANSWERED` when a proposal was stored, `FAILED` otherwise. `PENDING` is in the check constraint but is not written by the current code.

---

## 11. Tables touched, and what each holds

| Table | Read by | Written by | What a row means |
|---|---|---|---|
| `discovery_pillars` | batch build | never | The three pillars. The UDA uses only `USER`. |
| `discovery_checkpoints` | batch build, review, validation | never (seed data) | The 19 `USR-xx` questions, with `config_json` expected information. |
| `agents` | run start | never | Row `USER_AGENT` (id 5) is the agent of every run. |
| `projects` | ownership | never here | The project. |
| `context_sources` | evidence query, counts | never here | A document or note. `deleted_at` hides it. |
| `context_content` | evidence query | never here | The document text (`content_text`). |
| `context_chunks` | evidence query, counts | never here (the mapping job writes `mapping_status`) | A piece of document text. Read-only for this agent. |
| `context_checkpoint_mappings` | evidence query | never here (the mapping job writes it) | "This chunk is evidence for this checkpoint". Only active rows used. |
| `mapping_evidence` | evidence query | never here | The quote and offsets behind each mapping. |
| `agent_runs` | run record | insert (`running`), then `succeeded` or `failed`, with `raw_output`, `error_message`, `completed_at` | One UDA call. `batch_id` = `PILLAR-<12 hex>`. `chunk_count` = distinct chunks sent. |
| `agent_run_checkpoints` | never | one row per sent checkpoint: `ANSWERED` or `FAILED` | Outcome of one checkpoint in one run. |
| `project_checkpoint_answers` | current answer, owner input | created on first run or input; `status`, `owner_input`, and on approve: `current_answer`, `approved_*`, `is_completed`, `completion_score`, `completion_updated_*` | The state of one checkpoint in one project. |
| `checkpoint_answer_proposals` | review | insert (`PENDING`), supersede, approve | What the agent proposed in one run. |
| `proposal_evidence` | review, approval | insert with proposal | Chunks and mappings cited by a proposal. |
| `checkpoint_answer_versions` | base version check | insert on approve only | Immutable, numbered answer history. |
| `checkpoint_answer_evidence` | never read by the app today | insert on approve | Evidence kept with each approved version. |
| `artifact_*` tables | not touched | not touched | Written later by the BRD/PRD services from the approved answers. |

The run record keeps the whole agent reply in `agent_runs.raw_output` (JSON text). It is the only full copy of what the agent returned. Proposal rows keep the parsed parts.

---

## 12. Known limits and risks (from the engineering audit)

These are verified in code and are listed in `VULNERABILITIES.md`. They matter for anyone changing this flow.

- **Stuck runs after a restart.** Runs execute as in-process threads. If the process stops during a run, its `agent_runs` row stays `running`. The per-project lock is not persisted, so a restart clears it, but the row is never closed. Crash recovery for the mapping step exists (see `REL-01`); the same sweep for `pillar_answer` runs is not implemented yet. (`REL-01`, `REL-02`)
- **Single worker only.** The per-project lock (`answer_pipeline.py`) is a `threading.Lock` in memory. With more than one worker or instance, two runs can start for the same project. There is no database uniqueness rule for `pillar_answer` runs, unlike BRD and PRD. (`REL-05`)
- **No retry on the agent call.** `call_user_agent` makes one attempt. A 5xx or timeout fails the whole run, while the other agents use `call_with_retry`. (`REL-10`)
- **Raw error text stored.** `AgentCallError` messages include the network exception text. That text appears in `agent_runs.error_message`, which the UI shows. (`REL-10`)
- **Full chunk text in every request.** Every evidence item carries its full chunk text, and there is no size limit on the batch. (section 7.2)
- **Overview cost.** `build_overview` is heavy and polled. (`DATABASE_OPTIMIZATION_IMPLEMENTATION_PLAN.md`)
- **Mapping-side stale state.** If a mapping job is interrupted, chunks stay `IN_PROGRESS`. `request_run` then refuses to run with `MAPPING_IN_PROGRESS` until someone fixes the rows. (`REL-01`)
- **Migration 022 on fresh databases.** A fresh build can leave old, seeded User checkpoints active, so the agent would receive more than 19 checkpoints. (`DB-01`)
- **Checkpoint definition source.** The live database holds 19 `USR-xx` rows (pillar `USER`, id 1, ids 101-119), 18 `TEC-xx` rows (pillar `TECH`, id 3, ids 301-318, migration `024_tech_checkpoints`) and 18 `DAT-xx` rows (pillar `DATA`, id 2, ids 201-218, migration `026_data_checkpoints`). Each agent reads only its own pillar — see `TECH_DISCOVERY.md` and `DATA_DISCOVERY.md`.

---

## 13. Quick reference: endpoints

All under `/api/projects/{project_id}/user-discovery`, all require sign-in, all return 404 for projects the caller does not own.

| Method and path | Purpose | Starts a run |
|---|---|---|
| `GET ` | Review overview (section 9.2) | no |
| `POST /runs` | Run all checkpoints | yes (202) |
| `POST /checkpoints/{checkpoint_id}/regenerate` | Run one checkpoint | yes (202) |
| `POST /checkpoints/{checkpoint_id}/input` | Save owner input, then run that checkpoint | yes (202) |
| `POST /proposals/{proposal_id}/approve` | Approve a proposal, optionally with edited text | no (refreshes the BRD in the background) |

---

## 14. Glossary of statuses and codes

| Value | Where | Meaning |
|---|---|---|
| `running`, `succeeded`, `failed` | `agent_runs.status` | Run state |
| `pillar_answer` | `agent_runs.run_type` | A UDA run |
| `checkpoint_mapping` | `agent_runs.run_type` | A Helper Agent mapping batch (different flow) |
| `NOT_STARTED`, `PENDING_REVIEW`, `APPROVED` | `project_checkpoint_answers.status` | Answer state |
| `PENDING`, `APPROVED`, `SUPERSEDED` | `checkpoint_answer_proposals.status` | Proposal state |
| `Pending Approval`, `Needs Clarification` | agent `status`, `checkpoint_answer_proposals.agent_status` | What the agent says about the checkpoint |
| `ANSWERED`, `FAILED` | `agent_run_checkpoints.status` | Outcome of one checkpoint in one run |
| `AI_PROPOSAL`, `MANUAL` | `checkpoint_answer_versions.source` | Where an approved version came from |
| `PENDING`, `IN_PROGRESS`, `MAPPED`, `NO_MATCH`, `FAILED` | `context_chunks.mapping_status` | Helper Agent progress per chunk |
