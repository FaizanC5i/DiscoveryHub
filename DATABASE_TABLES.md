# Database tables

This is a reference for every table in the `Discoveryhub` database on Azure SQL. It lists what each table stores, its columns, keys, constraints and indexes. Structure (types, keys, indexes, constraints, row counts) was read from the live database catalog on 2026-11-30, so it describes the real database, not the ORM models or earlier documentation.

The schema is created only by Alembic migrations in `backend/alembic/versions/`. Current revision: `030_prd_13_sections` (the latest migration in `backend/alembic/versions/`).

**30 tables** (29 application tables plus `alembic_version`), 30 clustered primary keys, 60 other indexes, 63 foreign keys and 37 check constraints. For which indexes help which queries, see `DATABASE_INDEX_ANALYSIS.md`.

---

## The tables at a glance

| Table | Rows | Purpose | Written by |
|---|---|---|---|
| `users` | 50 | Accounts that can sign in | Sign-up, password reset |
| `refresh_tokens` | 372 | Long-lived sign-in sessions | Login, refresh, logout |
| `password_reset_tokens` | 4 | One-time password reset links | Forgot-password flow |
| `projects` | 19 | Discovery projects, one owner each | Project create, edit, delete |
| `context_sources` | 32 | Each uploaded document (`FILE_UPLOAD`) and each manual note (`MANUAL_NOTE`) | Upload, note create and edit, retry, delete |
| `context_content` | 32 | The text of a document or note | Upload, note create and edit, retry |
| `context_chunks` | 722 | Overlapping pieces of the text, with their mapping progress | Chunking, mapping job |
| `discovery_pillars` | 3 | The three discovery areas (User, Data, Tech) | Migration 007 (fixed data) |
| `discovery_checkpoints` | 55 | The questions each pillar must answer | Migration 022 (19 User), 024 (18 Tech, ids 301-318), 026 (18 Data, ids 201-218) |
| `agents` | 6 | Who produced a mapping, run or artifact: Helper, pillar agents, BRD and PRD agents | Migrations 008, 009, 012, 019 (seeded) |
| `agent_runs` | 132 | One row per agent execution: mapping batches, pillar answer runs, BRD and PRD runs | Mapping job, answer pipeline, BRD and PRD services |
| `agent_run_checkpoints` | 182 | Per-checkpoint result inside one `pillar_answer` run | Answer pipeline |
| `agent_run_chunks` | 2 | Chunks sent into one run (not written by any current code path) | Nothing yet |
| `context_checkpoint_mappings` | 722 | A chunk tagged with a checkpoint (active, or deactivated history) | Mapping job, note edit and delete |
| `mapping_evidence` | 722 | The quote that justifies each mapping | Mapping job |
| `project_checkpoint_answers` | 118 | Current answer and review state of each checkpoint in a project | Answer pipeline, proposal approval, owner input |
| `checkpoint_answer_proposals` | 154 | AI-proposed answers, several per checkpoint answer, at most one pending | Answer pipeline |
| `proposal_evidence` | 279 | Chunks and mappings that support a proposal | Answer pipeline |
| `checkpoint_answer_versions` | 104 | Saved, numbered snapshots of each checkpoint answer | Proposal approval |
| `checkpoint_answer_evidence` | 197 | Chunks that support one saved answer version | Proposal approval |
| `artifact_types` | 2 | The kinds of document Discovery Hub writes (BRD, PRD) | Migrations 012, 019 (seeded) |
| `artifact_type_pillars` | 4 | Which pillars' approved answers an artifact type is written from | Migration 014 (BRD: USER), 019 (PRD: USER, TECH), 027 (PRD: DATA) |
| `artifact_sections` | 60 | Template sections of an artifact type (BRD 14 active + 8 retired, PRD 13 active + 25 retired) | Migrations 012, 018, 019, 029, 030 (seeded) |
| `artifact_section_checkpoints` | 0 | Which checkpoint feeds which section (a section with no rows reads every answer) | Configuration; empty today |
| `project_artifacts` | 9 | One artifact (BRD or PRD) of one project: status, version, draft settings | BRD and PRD services |
| `project_artifact_sections` | 148 | Current content and review state of each section of a project's artifact | BRD and PRD services |
| `artifact_section_proposals` | 461 | What the agent wrote for a section, or the questions it asked | BRD and PRD runs |
| `artifact_section_clarifications` | 7 | The user's answers to agent questions, re-sent on every regeneration | Clarification endpoint |
| `project_artifact_versions` | 0 | Frozen JSON snapshots of an artifact, one per approval | Artifact approval |
| `alembic_version` | 1 | The migration revision the database is at | Alembic |

Row counts are from the development database on 2026-11-30 and change with use. They include data left by test runs.

---

## How the tables connect

Documents, chunks and checkpoint mappings:

```
users ──< projects ──< context_sources ──< context_content ──< context_chunks
  │          │              │                                       │
  │          │              └── (trigger_source_id, created_by)     │
  │          │                                                      │
  │          ├──< agent_runs ──< agent_run_checkpoints              │
  │          │       │  └──< agent_run_chunks ──────────────────────┤
  │          │       │          └── (mapping_id)                    │
  │          │       └── agents                                     │
  │          │                                                      │
  │          └──< context_checkpoint_mappings >── context_chunks ───┘
  │                     │         │          │
  │                     │         │          └── discovery_checkpoints ──> discovery_pillars
  │                     │         └── agent_runs
  │                     └── agents (mapped_by_agent_id)
  │                     └──< mapping_evidence
  ├──< refresh_tokens
  └──< password_reset_tokens
```

`──<` means one-to-many. `>──` means many-to-one.

Checkpoint answers (migrations 010, 013, 017), which hang off a project's checkpoint answers:

```
projects ──< project_checkpoint_answers ──< checkpoint_answer_proposals ──< proposal_evidence
                  │                              │ (superseded_by, self-reference)
                  │                              └──< checkpoint_answer_versions (proposal_id)
                  ├──< checkpoint_answer_versions ──< checkpoint_answer_evidence >── context_chunks
                  └──< checkpoint_answer_evidence
discovery_checkpoints ──< project_checkpoint_answers
users ──< project_checkpoint_answers (approved_by)     users ──< checkpoint_answer_versions (created_by)
agent_runs ──< checkpoint_answer_proposals             agent_runs ──< project_checkpoint_answers (completion_updated_by_run_id)
context_checkpoint_mappings ──< proposal_evidence >── context_chunks
```

Document generation (BRD and PRD, migrations 012 to 019):

```
artifact_types ──< artifact_sections ──< artifact_section_checkpoints >── discovery_checkpoints
      │  │               │
      │  │               └──< project_artifact_sections ──< artifact_section_proposals ──< artifact_section_clarifications
      │  └──< artifact_type_pillars >── discovery_pillars          │ (agent_run_id)
      └── agents                                                    └── agent_runs
projects ──< project_artifacts ──< project_artifact_sections
                    │
                    ├──< project_artifact_versions
                    └──< agent_runs (project_artifact_id, project_artifact_section_id)
users ──< project_artifacts (created_by, approved_by)
```

Deleting a project removes its sources, text, chunks, agent runs, mappings, checkpoint answers and artifacts (cascade). Deleting a user removes their projects, tokens and reset links; a user who is still referenced by `created_by`, `approved_by`, `answered_by` or `reviewed_by` on another row cannot be deleted (no cascade on those keys).

---

## users

Accounts that can sign in. 50 rows.

| Column | Type | Nullable | Default | Meaning |
|---|---|---|---|---|
| `id` | BIGINT identity | no |  | Primary key |
| `name` | NVARCHAR(100) | no |  | Display name |
| `email` | NVARCHAR(255) | no |  | Sign-in address, stored lowercase and unique |
| `password_hash` | NVARCHAR(255) | no |  | Argon2id hash of the password. The password itself is never stored. |
| `is_active` | BIT | no | 1 | 0 blocks sign-in |
| `created_at` | DATETIME | no | UTC now | When the account was created |
| `updated_at` | DATETIME | no | UTC now | Last change to the row |

**Primary key:** `id` (`pk_users`, clustered).

**Constraints**

- Unique `uq_users_email`: (email)

**Indexes**

| Index | Key columns | Included | Filter | Unique |
|---|---|---|---|---|
| `uq_users_email` | email |  |  | yes |

The database column is `name` (earlier documentation said `full_name`).

---

## refresh_tokens

Long-lived sign-in sessions. 372 rows.

| Column | Type | Nullable | Default | Meaning |
|---|---|---|---|---|
| `id` | BIGINT identity | no |  | Primary key |
| `user_id` | BIGINT | no |  | Owner. FK to `users.id`, cascade delete |
| `token_hash` | NVARCHAR(128) | no |  | SHA-256 of the token. The token itself is only in the cookie. |
| `expires_at` | DATETIME | no |  | When the token stops working |
| `revoked_at` | DATETIME | yes |  | Set on logout or rotation. Reuse of a revoked token revokes all of the user's sessions. |
| `created_at` | DATETIME | no | UTC now | When it was issued |

**Primary key:** `id` (`pk_refresh_tokens`, clustered).

**Foreign keys**

| Column | References | On delete |
|---|---|---|
| `user_id` | `users.id` | cascade |

**Constraints**

- Unique `uq_refresh_tokens_token_hash`: (token_hash)

**Indexes**

| Index | Key columns | Included | Filter | Unique |
|---|---|---|---|---|
| `uq_refresh_tokens_token_hash` | token_hash |  |  | yes |
| `ix_refresh_tokens_user_id` | user_id |  |  |  |

---

## password_reset_tokens

One-time password reset links. 4 rows.

| Column | Type | Nullable | Default | Meaning |
|---|---|---|---|---|
| `id` | BIGINT identity | no |  | Primary key |
| `user_id` | BIGINT | no |  | Owner. FK to `users.id`, cascade delete |
| `token_hash` | NVARCHAR(128) | no |  | SHA-256 of the reset token |
| `expires_at` | DATETIME | no |  | Usually 30 minutes after creation |
| `used_at` | DATETIME | yes |  | Set when the password is changed |
| `created_at` | DATETIME | no | UTC now | When the link was created |

**Primary key:** `id` (`pk_password_reset_tokens`, clustered).

**Foreign keys**

| Column | References | On delete |
|---|---|---|
| `user_id` | `users.id` | cascade |

**Constraints**

- Unique `uq_password_reset_tokens_token_hash`: (token_hash)

**Indexes**

| Index | Key columns | Included | Filter | Unique |
|---|---|---|---|---|
| `uq_password_reset_tokens_token_hash` | token_hash |  |  | yes |
| `ix_password_reset_tokens_user_id` | user_id |  |  |  |

---

## projects

Discovery projects, one owner each. 19 rows.

| Column | Type | Nullable | Default | Meaning |
|---|---|---|---|---|
| `id` | BIGINT identity | no |  | Primary key |
| `name` | NVARCHAR(255) | no |  | Project name |
| `description` | NVARCHAR(MAX) | yes |  | Free text. Empty input is stored as NULL. |
| `owner_id` | BIGINT | no |  | FK to `users.id`, cascade delete |
| `start_date` | DATE | yes |  | Optional |
| `end_date` | DATE | yes |  | Optional. Must not be before `start_date`. |
| `created_at` | DATETIME2 | no | UTC now | When created |
| `updated_at` | DATETIME2 | no | UTC now | Last edit. Used to sort the dashboard. |

**Primary key:** `id` (`pk_projects`, clustered).

**Foreign keys**

| Column | References | On delete |
|---|---|---|
| `owner_id` | `users.id` | cascade |

**Constraints**

- Check `ck_projects_end_after_start`: `([end_date] IS NULL OR [start_date] IS NULL OR [end_date]>=[start_date])`

**Indexes**

| Index | Key columns | Included | Filter | Unique |
|---|---|---|---|---|
| `ix_projects_owner_id_created_at` | owner_id, created_at |  |  |  |

---

## context_sources

Each uploaded document (`FILE_UPLOAD`) and each manual note (`MANUAL_NOTE`). 32 rows.

| Column | Type | Nullable | Default | Meaning |
|---|---|---|---|---|
| `id` | BIGINT identity | no |  | Primary key |
| `project_id` | BIGINT | no |  | FK to `projects.id`, cascade delete |
| `created_by` | BIGINT | no |  | FK to `users.id` (who uploaded or wrote it). No cascade. |
| `source_type` | NVARCHAR(30) | no | 'FILE_UPLOAD' | `FILE_UPLOAD` (uploaded file) or `MANUAL_NOTE` (typed note). Checked. |
| `title` | NVARCHAR(255) | no |  | File name without its extension, or the note's title |
| `original_filename` | NVARCHAR(255) | yes |  | The name as uploaded. NULL for notes. |
| `blob_path` | NVARCHAR(500) | yes |  | Where the file is in Blob Storage, e.g. `projects/12/sources/<uuid>.docx`. NULL for notes. |
| `mime_type` | NVARCHAR(100) | no |  | e.g. `application/pdf`, or `text/plain` for notes |
| `file_size_bytes` | BIGINT | no |  | Size of the uploaded file, or the UTF-8 byte length of a note's text |
| `processing_status` | NVARCHAR(20) | no |  | `processing`, `ready` or `failed` |
| `failure_reason` | NVARCHAR(500) | yes |  | Why extraction or chunking failed, shown to the user |
| `created_at` | DATETIME2 | no | UTC now | When uploaded or created |
| `deleted_at` | DATETIME2 | yes |  | Set when the user removes the document or note (soft delete). Hidden from lists. |
| `updated_at` | DATETIME2 | yes |  | When a note's title or text was last edited. NULL if never edited. |

**Primary key:** `id` (`pk_context_sources`, clustered).

**Foreign keys**

| Column | References | On delete |
|---|---|---|
| `created_by` | `users.id` | no action |
| `project_id` | `projects.id` | cascade |

**Constraints**

- Check `ck_context_sources_source_type`: `([source_type]='MANUAL_NOTE' OR [source_type]='FILE_UPLOAD')`
- Check `ck_context_sources_status`: `([processing_status]='failed' OR [processing_status]='ready' OR [processing_status]='processing')`

**Indexes**

| Index | Key columns | Included | Filter | Unique |
|---|---|---|---|---|
| `ix_context_sources_project_id_created_at` | project_id, created_at |  |  |  |

Lifecycle of a note:
- **Create:** one `MANUAL_NOTE` row, one `context_content` row (`extraction_method = 'manual'`), then chunks and mapping as for a file.
- **Edit title only:** the same row is updated, and `updated_at` is set.
- **Edit text:** the old row is soft-deleted (`deleted_at` set) and its mappings are deactivated. A new `MANUAL_NOTE` row takes its place, with its own content and chunks. Its `updated_at` is the edit time, and the note's id changes with its text.
- **Delete:** soft delete, and the note's mappings are deactivated.

---

## context_content

The text of a document or note. 32 rows.

| Column | Type | Nullable | Default | Meaning |
|---|---|---|---|---|
| `id` | BIGINT identity | no |  | Primary key |
| `context_source_id` | BIGINT | no |  | FK to `context_sources.id`, cascade delete. Unique. |
| `content_text` | NVARCHAR(MAX) | no |  | The full extracted text. Chunk offsets refer to this exact string. |
| `extraction_method` | NVARCHAR(50) | no |  | Which extractor produced it, e.g. `utf-8`, `python-docx`, `pdfplumber`. `manual` for a typed note. |
| `created_at` | DATETIME2 | no | UTC now | When extracted, or when the note was saved |

**Primary key:** `id` (`pk_context_content`, clustered).

**Foreign keys**

| Column | References | On delete |
|---|---|---|
| `context_source_id` | `context_sources.id` | cascade |

**Constraints**

- Unique `uq_context_content_source_id`: (context_source_id)

**Indexes**

| Index | Key columns | Included | Filter | Unique |
|---|---|---|---|---|
| `uq_context_content_source_id` | context_source_id |  |  | yes |

For a note, `content_text` is exactly what the user typed (trimmed at both ends), with its line breaks kept. Average size today: about 36 KB per row, and it is `NVARCHAR(MAX)`.

---

## context_chunks

Overlapping pieces of the text, with their mapping progress. 722 rows.

| Column | Type | Nullable | Default | Meaning |
|---|---|---|---|---|
| `id` | BIGINT identity | no |  | Primary key |
| `context_content_id` | BIGINT | no |  | FK to `context_content.id`, cascade delete |
| `chunk_number` | INT | no |  | Position in the document, starting at 1. Unique per content. |
| `chunk_text` | NVARCHAR(MAX) | no |  | The chunk's text |
| `start_char` | INT | no |  | Offset of its first character in `content_text` |
| `end_char` | INT | no |  | Offset just after its last character |
| `char_count` | INT | no |  | `end_char - start_char` |
| `page_number` | INT | yes |  | Page from a `Page N:` marker, if the extractor wrote one |
| `created_at` | DATETIME2 | no | UTC now | When created |
| `mapping_status` | NVARCHAR(20) | no | 'PENDING' | `PENDING`, `IN_PROGRESS`, `MAPPED`, `NO_MATCH` or `FAILED` |
| `mapping_attempts` | INT | no | '0' | How many times the mapping job has tried this chunk |
| `mapped_at` | DATETIME2 | yes |  | When mapping finished |
| `mapping_error` | NVARCHAR(MAX) | yes |  | Why mapping failed |

**Primary key:** `id` (`pk_context_chunks`, clustered).

**Foreign keys**

| Column | References | On delete |
|---|---|---|
| `context_content_id` | `context_content.id` | cascade |

**Constraints**

- Unique `uq_context_chunks_content_number`: (context_content_id, chunk_number)
- Check `ck_context_chunks_char_count`: `([char_count]=([end_char]-[start_char]))`
- Check `ck_context_chunks_chunk_number`: `([chunk_number]>=(1))`
- Check `ck_context_chunks_end_after_start`: `([end_char]>[start_char])`
- Check `ck_context_chunks_mapping_status`: `([mapping_status]='FAILED' OR [mapping_status]='NO_MATCH' OR [mapping_status]='MAPPED' OR [mapping_status]='IN_PROGRESS' OR [mapping_status]='PENDING')`
- Check `ck_context_chunks_start_char`: `([start_char]>=(0))`

**Indexes**

| Index | Key columns | Included | Filter | Unique |
|---|---|---|---|---|
| `uq_context_chunks_content_number` | context_content_id, chunk_number |  |  | yes |
| `ix_context_chunks_content_mapping_status` | context_content_id, mapping_status |  |  |  |
| `ix_context_chunks_mapping_status` | mapping_status | context_content_id |  |  |

`content_text[start_char:end_char]` always equals `chunk_text`. Chunk text is never edited; only the mapping columns change.

---

## discovery_pillars

The three discovery areas (User, Data, Tech). 3 rows.

| Column | Type | Nullable | Default | Meaning |
|---|---|---|---|---|
| `id` | BIGINT | no |  | Fixed ID (1, 2, 3). Not an identity column. |
| `code` | NVARCHAR(20) | no |  | Unique short code: `USER`, `DATA`, `TECH` |
| `name` | NVARCHAR(255) | no |  | `User Discovery`, `Data Discovery`, `Tech Discovery` |
| `description` | NVARCHAR(MAX) | yes |  | What the pillar covers and what it does not |

**Primary key:** `id` (`pk_discovery_pillars`, clustered).

**Constraints**

- Unique `uq_discovery_pillars_code`: (code)

**Indexes**

| Index | Key columns | Included | Filter | Unique |
|---|---|---|---|---|
| `uq_discovery_pillars_code` | code |  |  | yes |

---

## discovery_checkpoints

The questions each pillar must answer. 55 rows (19 USER, 18 DATA, 18 TECH).

| Column | Type | Nullable | Default | Meaning |
|---|---|---|---|---|
| `id` | BIGINT | no |  | Fixed ID. The live database holds 101 to 119 (all User). Migration 007 seeded 201 to 205, 301 to 305 and 401 to 405. |
| `pillar_id` | BIGINT | no |  | FK to `discovery_pillars.id` |
| `code` | NVARCHAR(20) | no |  | Unique, e.g. `TECH03` |
| `name` | NVARCHAR(255) | no |  | e.g. `Technical Constraints` |
| `description` | NVARCHAR(MAX) | yes |  | What to look for |
| `question` | NVARCHAR(MAX) | no |  | The question the document should answer |
| `why_it_matters` | NVARCHAR(MAX) | yes |  | Why the answer is useful |
| `priority` | NVARCHAR(20) | no |  | `high` or `medium` |
| `readiness_required_count` | INT | no |  | How many answers are needed for readiness |
| `feeds_details` | NVARCHAR(255) | yes |  | Which agent or section uses the answer |
| `config_json` | NVARCHAR(MAX) | yes |  | Extra settings as JSON text. Migration 021 adds `expected_information`: the information elements a complete answer should cover. |
| `sort_order` | INT | no |  | Order within the pillar |
| `is_active` | BIT | no | 1 | 0 stops the checkpoint being sent to the agent |

**Primary key:** `id` (`pk_discovery_checkpoints`, clustered).

**Foreign keys**

| Column | References | On delete |
|---|---|---|
| `pillar_id` | `discovery_pillars.id` | no action |

**Constraints**

- Unique `uq_discovery_checkpoints_code`: (code)

**Indexes**

| Index | Key columns | Included | Filter | Unique |
|---|---|---|---|---|
| `uq_discovery_checkpoints_code` | code |  |  | yes |

The database holds 55 checkpoints: 19 in the User pillar (IDs 101 to 119, codes `USR-01` to `USR-19`), 18 in the Data pillar (IDs 201 to 218, codes `DAT-01` to `DAT-18`, migration 026) and 18 in the Tech pillar (IDs 301 to 318, codes `TEC-01` to `TEC-18`, migration 024). Migration 007 originally seeded 15 others (IDs 201 to 205 Data, 301 to 305 Tech, 401 to 405 User); the replacement was first made by hand, and migration 022 now records it: it inserts any missing `USR-xx` row and deletes an old seeded row only when nothing references it. Code and tests should look checkpoints up by `code`, not by ID (`tests/checkpoint_lookup.py`).

---

## agents

Who produced a mapping, run or artifact: Helper, pillar agents, BRD and PRD agents. 6 rows.

| Column | Type | Nullable | Default | Meaning |
|---|---|---|---|---|
| `id` | BIGINT identity | no |  | Primary key |
| `agent_code` | NVARCHAR(50) | no |  | Unique code: `HELPER_AGENT`, `USER_AGENT`, `DATA_AGENT`, `TECH_AGENT` |
| `name` | NVARCHAR(255) | no |  | Display name |
| `pillar_id` | BIGINT | yes |  | FK to `discovery_pillars.id`. NULL for the Helper Agent. |
| `created_at` | DATETIME2 | no | UTC now | When added |

**Primary key:** `id` (`pk_agents`, clustered).

**Foreign keys**

| Column | References | On delete |
|---|---|---|
| `pillar_id` | `discovery_pillars.id` | no action |

**Constraints**

- Unique `uq_agents_agent_code`: (agent_code)
- Unique `ux_agents_pillar_id`: (pillar_id) where ([pillar_id] IS NOT NULL)

**Indexes**

| Index | Key columns | Included | Filter | Unique |
|---|---|---|---|---|
| `uq_agents_agent_code` | agent_code |  |  | yes |
| `ux_agents_pillar_id` | pillar_id |  | `([pillar_id] IS NOT NULL)` | yes |

Live rows:

| id | agent_code | pillar_id |
|---|---|---|
| 1 | HELPER_AGENT | NULL |
| 5 | USER_AGENT | 1 |
| 6 | DATA_AGENT | 2 |
| 7 | TECH_AGENT | 3 |
| 60020 | BRD_AGENT | NULL |
| 60038 | PRD_AGENT | NULL |

Code should look agents up by `agent_code`, not by ID.

---

## agent_runs

One row per agent execution: mapping batches, pillar answer runs, BRD and PRD runs. 132 rows.

| Column | Type | Nullable | Default | Meaning |
|---|---|---|---|---|
| `id` | BIGINT identity | no |  | Primary key |
| `project_id` | BIGINT | no |  | FK to `projects.id`, cascade delete |
| `run_type` | NVARCHAR(50) | no | 'checkpoint_mapping' | `checkpoint_mapping`, `pillar_answer`, `brd_generate`, `brd_regenerate`, `brd_clarify` (PRD runs use the `brd_*` types) or legacy `user_discovery`. Checked. |
| `status` | NVARCHAR(20) | no |  | `running`, `succeeded` or `failed`. Checked. |
| `model` | NVARCHAR(100) | yes |  | Model the agent reported, e.g. `gpt-5.6-luna` |
| `chunk_count` | INT | no |  | Number of chunks sent in the batch |
| `prompt_tokens` | INT | yes |  | Tokens in the request, from the agent's metadata |
| `completion_tokens` | INT | yes |  | Tokens in the reply |
| `raw_output` | NVARCHAR(MAX) | yes |  | The agent's output, stored as JSON text. This is the only copy of the reply. |
| `error_message` | NVARCHAR(1000) | yes |  | Why the run failed, e.g. `Agent5i returned HTTP 401.` |
| `started_at` | DATETIME2 | no | UTC now | When the run started |
| `completed_at` | DATETIME2 | yes |  | When it finished |
| `agent_id` | BIGINT | yes |  | FK to `agents.id`: the agent that ran. NULL for the removed User Discovery runs. |
| `batch_id` | NVARCHAR(50) | yes |  | Readable batch name, e.g. `BATCH-20261116-1A2B3C4D`. Older runs have `LEGACY-<id>`. |
| `trigger_source_id` | BIGINT | yes |  | FK to `context_sources.id`: the document that caused the run. Not used yet. |
| `attempt_count` | INT | no | 0 | Attempts made. Must be 0 or more. |
| `input_payload` | NVARCHAR(MAX) | yes |  | The request sent to the agent, as JSON text. Written by BRD and PRD runs, not by mapping runs. Must be valid JSON. |
| `project_artifact_id` | BIGINT | yes |  | BRD and PRD runs only: the artifact the run writes. FK to `project_artifacts.id`, no cascade (the project cascade already reaches this table). |
| `project_artifact_section_id` | BIGINT | yes |  | Single-section regenerate or clarify runs only: the section. FK to `project_artifact_sections.id`, no cascade. |

**Primary key:** `id` (`pk_agent_runs`, clustered).

**Foreign keys**

| Column | References | On delete |
|---|---|---|
| `agent_id` | `agents.id` | no action |
| `project_artifact_id` | `project_artifacts.id` | no action |
| `project_artifact_section_id` | `project_artifact_sections.id` | no action |
| `project_id` | `projects.id` | cascade |
| `trigger_source_id` | `context_sources.id` | no action |

**Constraints**

- Unique `ux_agent_runs_one_running_artifact`: (project_artifact_id) where ([status]='running' AND [project_artifact_id] IS NOT NULL)
- Check `ck_agent_runs_attempt_count`: `([attempt_count]>=(0))`
- Check `ck_agent_runs_input_payload_json`: `([input_payload] IS NULL OR isjson([input_payload])=(1))`
- Check `ck_agent_runs_run_type`: `([run_type]='pillar_answer' OR [run_type]='brd_clarify' OR [run_type]='brd_regenerate' OR [run_type]='brd_generate' OR [run_type]='user_discovery' OR [run_type]='checkpoint_mapping')`
- Check `ck_agent_runs_status`: `([status]='failed' OR [status]='succeeded' OR [status]='running')`

**Indexes**

| Index | Key columns | Included | Filter | Unique |
|---|---|---|---|---|
| `ix_agent_runs_project_id_status` | project_id, status |  |  |  |
| `ix_agent_runs_agent_id` | agent_id |  |  |  |
| `ix_agent_runs_batch_id` | batch_id |  |  |  |
| `ix_agent_runs_trigger_source_id` | trigger_source_id |  | `([trigger_source_id] IS NOT NULL)` |  |
| `ix_agent_runs_project_artifact_id` | project_artifact_id |  | `([project_artifact_id] IS NOT NULL)` |  |
| `ux_agent_runs_one_running_artifact` | project_artifact_id |  | `([status]='running' AND [project_artifact_id] IS NOT NULL)` | yes |

Live run types and outcomes: `checkpoint_mapping` (29 succeeded, 27 failed), `pillar_answer` (18 / 1), `brd_generate` (35 / 12), `brd_regenerate` (2 / 2), `brd_clarify` (2 / 2).
`raw_output` and `input_payload` are `NVARCHAR(MAX)` and can be large; queries that only need the status should not load them (`brd_service.get_brd` defers them).

---

## agent_run_checkpoints

Per-checkpoint result inside one `pillar_answer` run. 182 rows.

| Column | Type | Nullable | Default | Meaning |
|---|---|---|---|---|
| `id` | BIGINT identity | no |  | Primary key |
| `agent_run_id` | BIGINT | no |  | FK to `agent_runs.id`, cascade delete |
| `checkpoint_id` | BIGINT | no |  | FK to `discovery_checkpoints.id` |
| `status` | NVARCHAR(20) | no | 'PENDING' | `PENDING`, `ANSWERED`, `NO_EVIDENCE` or `FAILED`. Checked. |

**Primary key:** `id` (`pk_agent_run_checkpoints`, clustered).

**Foreign keys**

| Column | References | On delete |
|---|---|---|
| `agent_run_id` | `agent_runs.id` | cascade |
| `checkpoint_id` | `discovery_checkpoints.id` | no action |

**Constraints**

- Unique `uq_agent_run_checkpoints_run_checkpoint`: (agent_run_id, checkpoint_id)
- Check `ck_agent_run_checkpoints_status`: `([status]='FAILED' OR [status]='NO_EVIDENCE' OR [status]='ANSWERED' OR [status]='PENDING')`

**Indexes**

| Index | Key columns | Included | Filter | Unique |
|---|---|---|---|---|
| `uq_agent_run_checkpoints_run_checkpoint` | agent_run_id, checkpoint_id |  |  | yes |
| `ix_agent_run_checkpoints_checkpoint_id` | checkpoint_id |  |  |  |

---

## agent_run_chunks

Chunks sent into one run (not written by any current code path). 2 rows.

| Column | Type | Nullable | Default | Meaning |
|---|---|---|---|---|
| `id` | BIGINT identity | no |  | Primary key |
| `agent_run_id` | BIGINT | no |  | FK to `agent_runs.id`, cascade delete |
| `context_chunk_id` | BIGINT | no |  | FK to `context_chunks.id`. No cascade, to avoid a second delete path. |
| `created_at` | DATETIME2 | no | UTC now | When linked |
| `mapping_id` | BIGINT | yes |  | FK to `context_checkpoint_mappings.id`: the mapping that caused the chunk to be sent. No cascade. |

**Primary key:** `id` (`pk_agent_run_chunks`, clustered).

**Foreign keys**

| Column | References | On delete |
|---|---|---|
| `agent_run_id` | `agent_runs.id` | cascade |
| `context_chunk_id` | `context_chunks.id` | no action |
| `mapping_id` | `context_checkpoint_mappings.id` | no action |

**Constraints**

- Unique `uq_agent_run_chunks_run_chunk`: (agent_run_id, context_chunk_id)

**Indexes**

| Index | Key columns | Included | Filter | Unique |
|---|---|---|---|---|
| `uq_agent_run_chunks_run_chunk` | agent_run_id, context_chunk_id |  |  | yes |
| `ix_agent_run_chunks_context_chunk_id` | context_chunk_id |  |  |  |
| `ix_agent_run_chunks_mapping_id` | mapping_id |  | `([mapping_id] IS NOT NULL)` |  |

---

## context_checkpoint_mappings

A chunk tagged with a checkpoint (active, or deactivated history). 722 rows.

| Column | Type | Nullable | Default | Meaning |
|---|---|---|---|---|
| `id` | BIGINT identity | no |  | Primary key |
| `project_id` | BIGINT | no |  | FK to `projects.id`, cascade delete |
| `context_chunk_id` | BIGINT | no |  | FK to `context_chunks.id` |
| `checkpoint_id` | BIGINT | no |  | FK to `discovery_checkpoints.id` |
| `agent_run_id` | BIGINT | no |  | FK to `agent_runs.id`: the run that produced it |
| `mapped_by_agent_id` | BIGINT | no |  | FK to `agents.id`: the agent that produced it |
| `is_active` | BIT | no | 1 | 1 = current. 0 = kept as history after deactivation. |
| `created_at` | DATETIME2 | no | UTC now | When created |
| `deactivated_at` | DATETIME2 | yes |  | When deactivated. Must be set exactly when `is_active` is 0. |

**Primary key:** `id` (`pk_context_checkpoint_mappings`, clustered).

**Foreign keys**

| Column | References | On delete |
|---|---|---|
| `agent_run_id` | `agent_runs.id` | no action |
| `checkpoint_id` | `discovery_checkpoints.id` | no action |
| `context_chunk_id` | `context_chunks.id` | no action |
| `mapped_by_agent_id` | `agents.id` | no action |
| `project_id` | `projects.id` | cascade |

**Constraints**

- Unique `uq_mappings_active_project_chunk_checkpoint`: (project_id, context_chunk_id, checkpoint_id) where ([is_active]=(1))
- Check `ck_mappings_active_state`: `([is_active]=(1) AND [deactivated_at] IS NULL OR [is_active]=(0) AND [deactivated_at] IS NOT NULL)`

**Indexes**

| Index | Key columns | Included | Filter | Unique |
|---|---|---|---|---|
| `uq_mappings_active_project_chunk_checkpoint` | project_id, context_chunk_id, checkpoint_id |  | `([is_active]=(1))` | yes |
| `ix_mappings_project_id_chunk` | project_id, context_chunk_id |  |  |  |
| `ix_mappings_project_id_checkpoint_active` | project_id, checkpoint_id |  | `([is_active]=(1))` |  |
| `ix_context_checkpoint_mappings_chunk` | context_chunk_id |  |  |  |
| `ix_context_checkpoint_mappings_agent_run_id` | agent_run_id |  |  |  |

Live split: 698 active and 24 deactivated. Evidence for each mapping is in `mapping_evidence`.

---

## mapping_evidence

The quote that justifies each mapping. 722 rows.

| Column | Type | Nullable | Default | Meaning |
|---|---|---|---|---|
| `id` | BIGINT identity | no |  | Primary key |
| `mapping_id` | BIGINT | no |  | FK to `context_checkpoint_mappings.id`, cascade delete |
| `evidence_quote` | NVARCHAR(MAX) | no |  | The quote, copied exactly from the chunk |
| `reason` | NVARCHAR(MAX) | no |  | Why the agent says the quote supports the checkpoint |
| `created_at` | DATETIME2 | no | UTC now | When created |
| `evidence_start_char` | INT | no |  | Offset of the quote in `content_text` |
| `evidence_end_char` | INT | no |  | Offset just after the quote |

**Primary key:** `id` (`pk_mapping_evidence`, clustered).

**Foreign keys**

| Column | References | On delete |
|---|---|---|
| `mapping_id` | `context_checkpoint_mappings.id` | cascade |

**Constraints**

- Check `ck_mapping_evidence_end_after_start`: `([evidence_end_char]>[evidence_start_char])`
- Check `ck_mapping_evidence_length`: `(([evidence_end_char]-[evidence_start_char])=len([evidence_quote]))`

**Indexes**

| Index | Key columns | Included | Filter | Unique |
|---|---|---|---|---|
| `ix_mapping_evidence_mapping_id` | mapping_id | evidence_quote, reason, evidence_start_char, evidence_end_char |  |  |

`content_text[evidence_start_char:evidence_end_char] = evidence_quote` holds for every stored row.

---

## project_checkpoint_answers

Current answer and review state of each checkpoint in a project. 118 rows.

| Column | Type | Nullable | Default | Meaning |
|---|---|---|---|---|
| `id` | BIGINT identity | no |  | Primary key |
| `project_id` | BIGINT | no |  | FK to `projects.id`, cascade delete |
| `checkpoint_id` | BIGINT | no |  | FK to `discovery_checkpoints.id` |
| `current_answer` | NVARCHAR(MAX) | yes |  | The approved answer text |
| `status` | NVARCHAR(30) | no | 'NOT_STARTED' | `NOT_STARTED`, `PENDING_REVIEW` or `APPROVED`. Checked. |
| `is_completed` | BIT | no | 0 | Whether the checkpoint counts as complete |
| `completion_score` | NUMERIC(3,2) | yes |  | Between 0.00 and 1.00 |
| `completion_updated_by_run_id` | BIGINT | yes |  | FK to `agent_runs.id`: the run that last changed completion |
| `completion_updated_at` | DATETIME2 | yes |  | When completion last changed |
| `approved_by` | BIGINT | yes |  | FK to `users.id`: who approved the answer |
| `approved_at` | DATETIME2 | yes |  | When it was approved |
| `updated_at` | DATETIME2 | no | UTC now | Last change to the row |
| `owner_input` | NVARCHAR(MAX) | yes |  | Text the owner typed to add information the documents lack (migration 017) |

**Primary key:** `id` (`pk_project_checkpoint_answers`, clustered).

**Foreign keys**

| Column | References | On delete |
|---|---|---|
| `approved_by` | `users.id` | no action |
| `checkpoint_id` | `discovery_checkpoints.id` | no action |
| `completion_updated_by_run_id` | `agent_runs.id` | no action |
| `project_id` | `projects.id` | cascade |

**Constraints**

- Unique `uq_project_checkpoint_answers_project_checkpoint`: (project_id, checkpoint_id)
- Check `ck_project_checkpoint_answers_completion_score`: `([completion_score] IS NULL OR [completion_score]>=(0) AND [completion_score]<=(1))`
- Check `ck_project_checkpoint_answers_status`: `([status]='APPROVED' OR [status]='PENDING_REVIEW' OR [status]='NOT_STARTED')`

**Indexes**

| Index | Key columns | Included | Filter | Unique |
|---|---|---|---|---|
| `uq_project_checkpoint_answers_project_checkpoint` | project_id, checkpoint_id |  |  | yes |
| `ix_project_checkpoint_answers_checkpoint_id` | checkpoint_id |  |  |  |
| `ix_project_checkpoint_answers_status` | status |  |  |  |

Each project has at most one row per checkpoint. The row is created when the answer pipeline first runs for the checkpoint.

---

## checkpoint_answer_proposals

AI-proposed answers, several per checkpoint answer, at most one pending. 154 rows.

| Column | Type | Nullable | Default | Meaning |
|---|---|---|---|---|
| `id` | BIGINT identity | no |  | Primary key |
| `current_answer_id` | BIGINT | no |  | FK to `project_checkpoint_answers.id`, cascade delete |
| `agent_run_id` | BIGINT | no |  | FK to `agent_runs.id`: the run that generated the proposal |
| `base_version_number` | INT | no |  | The answer version the proposal was written against. 0 or more. |
| `proposed_answer` | NVARCHAR(MAX) | no |  | The proposed answer text |
| `completion_score` | NUMERIC(3,2) | yes |  | Between 0.00 and 1.00 |
| `status` | NVARCHAR(20) | no | 'PENDING' | `PENDING`, `APPROVED` or `SUPERSEDED`. Checked. At most one `PENDING` per answer. |
| `superseded_by_proposal_id` | BIGINT | yes |  | FK to this same table: the newer proposal that replaced this one |
| `created_at` | DATETIME2 | no | UTC now | When generated |
| `reviewed_at` | DATETIME2 | yes |  | When reviewed |
| `agent_status` | NVARCHAR(30) | no | 'Needs Clarification' | The agent's own status: `Pending Approval` or `Needs Clarification`. Checked, and tied to `is_completed`. |
| `is_completed` | BIT | no | 0 | Whether the agent considers the answer complete |
| `missing_information` | NVARCHAR(MAX) | yes |  | What is still missing, as a JSON array (valid JSON is checked) |
| `clarification_questions` | NVARCHAR(MAX) | yes |  | Questions for the owner, as a JSON array (valid JSON is checked) |

**Primary key:** `id` (`pk_checkpoint_answer_proposals`, clustered).

**Foreign keys**

| Column | References | On delete |
|---|---|---|
| `agent_run_id` | `agent_runs.id` | no action |
| `current_answer_id` | `project_checkpoint_answers.id` | cascade |
| `superseded_by_proposal_id` | `checkpoint_answer_proposals.id` | no action |

**Constraints**

- Unique `ux_checkpoint_answer_proposals_one_pending`: (current_answer_id) where ([status]='PENDING')
- Check `ck_checkpoint_answer_proposals_agent_status`: `([agent_status]='Needs Clarification' OR [agent_status]='Pending Approval')`
- Check `ck_checkpoint_answer_proposals_base_version_number`: `([base_version_number]>=(0))`
- Check `ck_checkpoint_answer_proposals_completion_score`: `([completion_score] IS NULL OR [completion_score]>=(0) AND [completion_score]<=(1))`
- Check `ck_checkpoint_answer_proposals_is_completed`: `([is_completed]=(1) AND [agent_status]='Pending Approval' OR [is_completed]=(0) AND [agent_status]='Needs Clarification')`
- Check `ck_checkpoint_answer_proposals_missing_json`: `([missing_information] IS NULL OR isjson([missing_information])=(1))`
- Check `ck_checkpoint_answer_proposals_questions_json`: `([clarification_questions] IS NULL OR isjson([clarification_questions])=(1))`
- Check `ck_checkpoint_answer_proposals_status`: `([status]='SUPERSEDED' OR [status]='APPROVED' OR [status]='PENDING')`

**Indexes**

| Index | Key columns | Included | Filter | Unique |
|---|---|---|---|---|
| `ix_checkpoint_answer_proposals_agent_run_id` | agent_run_id |  |  |  |
| `ix_checkpoint_answer_proposals_status` | status |  |  |  |
| `ix_checkpoint_answer_proposals_superseded_by_proposal_id` | superseded_by_proposal_id |  | `([superseded_by_proposal_id] IS NOT NULL)` |  |
| `ux_checkpoint_answer_proposals_one_pending` | current_answer_id |  | `([status]='PENDING')` | yes |
| `ix_checkpoint_answer_proposals_answer_status` | current_answer_id, status |  |  |  |

---

## proposal_evidence

Chunks and mappings that support a proposal. 279 rows.

| Column | Type | Nullable | Default | Meaning |
|---|---|---|---|---|
| `id` | BIGINT identity | no |  | Primary key |
| `proposal_id` | BIGINT | no |  | FK to `checkpoint_answer_proposals.id`, cascade delete |
| `context_chunk_id` | BIGINT | no |  | FK to `context_chunks.id`. No cascade. |
| `mapping_id` | BIGINT | no |  | FK to `context_checkpoint_mappings.id`. No cascade. |
| `created_at` | DATETIME2 | no | UTC now | When linked |
| `reason` | NVARCHAR(MAX) | yes |  | The agent's reason for using this chunk |

**Primary key:** `id` (`pk_proposal_evidence`, clustered).

**Foreign keys**

| Column | References | On delete |
|---|---|---|
| `context_chunk_id` | `context_chunks.id` | no action |
| `mapping_id` | `context_checkpoint_mappings.id` | no action |
| `proposal_id` | `checkpoint_answer_proposals.id` | cascade |

**Constraints**

- Unique `uq_proposal_evidence_proposal_mapping`: (proposal_id, mapping_id)

**Indexes**

| Index | Key columns | Included | Filter | Unique |
|---|---|---|---|---|
| `uq_proposal_evidence_proposal_mapping` | proposal_id, mapping_id |  |  | yes |
| `ix_proposal_evidence_context_chunk_id` | context_chunk_id |  |  |  |
| `ix_proposal_evidence_mapping_id` | mapping_id |  |  |  |

---

## checkpoint_answer_versions

Saved, numbered snapshots of each checkpoint answer. 104 rows.

| Column | Type | Nullable | Default | Meaning |
|---|---|---|---|---|
| `id` | BIGINT identity | no |  | Primary key |
| `checkpoint_answer_id` | BIGINT | no |  | FK to `project_checkpoint_answers.id`, cascade delete |
| `version_number` | INT | no |  | 1 or more. Unique per answer. |
| `answer_text` | NVARCHAR(MAX) | no |  | The answer text at this version |
| `source` | NVARCHAR(20) | no |  | `AI_PROPOSAL` or `MANUAL` |
| `proposal_id` | BIGINT | yes |  | FK to `checkpoint_answer_proposals.id`. Required when `source` is `AI_PROPOSAL`. |
| `created_by` | BIGINT | no |  | FK to `users.id`: who saved this version |
| `created_at` | DATETIME2 | no | UTC now | When saved |

**Primary key:** `id` (`pk_checkpoint_answer_versions`, clustered).

**Foreign keys**

| Column | References | On delete |
|---|---|---|
| `checkpoint_answer_id` | `project_checkpoint_answers.id` | cascade |
| `created_by` | `users.id` | no action |
| `proposal_id` | `checkpoint_answer_proposals.id` | no action |

**Constraints**

- Unique `uq_checkpoint_answer_versions_answer_version`: (checkpoint_answer_id, version_number)
- Check `ck_checkpoint_answer_versions_proposal_required`: `([source]<>'AI_PROPOSAL' OR [proposal_id] IS NOT NULL)`
- Check `ck_checkpoint_answer_versions_source`: `([source]='MANUAL' OR [source]='AI_PROPOSAL')`
- Check `ck_checkpoint_answer_versions_version_number`: `([version_number]>=(1))`

**Indexes**

| Index | Key columns | Included | Filter | Unique |
|---|---|---|---|---|
| `uq_checkpoint_answer_versions_answer_version` | checkpoint_answer_id, version_number |  |  | yes |
| `ix_checkpoint_answer_versions_proposal_id` | proposal_id |  |  |  |
| `ix_checkpoint_answer_versions_created_by` | created_by |  |  |  |

---

## checkpoint_answer_evidence

Chunks that support one saved answer version. 197 rows.

| Column | Type | Nullable | Default | Meaning |
|---|---|---|---|---|
| `id` | BIGINT identity | no |  | Primary key |
| `checkpoint_answer_id` | BIGINT | no |  | FK to `project_checkpoint_answers.id`. No cascade: the version cascade reaches these rows. |
| `answer_version_id` | BIGINT | no |  | FK to `checkpoint_answer_versions.id`, cascade delete |
| `context_chunk_id` | BIGINT | no |  | FK to `context_chunks.id`. No cascade. |
| `created_at` | DATETIME2 | no | UTC now | When linked |

**Primary key:** `id` (`pk_checkpoint_answer_evidence`, clustered).

**Foreign keys**

| Column | References | On delete |
|---|---|---|
| `checkpoint_answer_id` | `project_checkpoint_answers.id` | no action |
| `context_chunk_id` | `context_chunks.id` | no action |
| `answer_version_id` | `checkpoint_answer_versions.id` | cascade |

**Constraints**

- Unique `uq_checkpoint_answer_evidence_version_chunk`: (answer_version_id, context_chunk_id)

**Indexes**

| Index | Key columns | Included | Filter | Unique |
|---|---|---|---|---|
| `uq_checkpoint_answer_evidence_version_chunk` | answer_version_id, context_chunk_id |  |  | yes |
| `ix_checkpoint_answer_evidence_checkpoint_answer_id` | checkpoint_answer_id |  |  |  |
| `ix_checkpoint_answer_evidence_context_chunk_id` | context_chunk_id |  |  |  |

---

## artifact_types

The kinds of document Discovery Hub writes (BRD, PRD). 2 rows.

| Column | Type | Nullable | Default | Meaning |
|---|---|---|---|---|
| `id` | BIGINT identity | no |  | Primary key |
| `code` | NVARCHAR(50) | no |  | Unique code: `BRD` or `PRD` |
| `name` | NVARCHAR(150) | no |  | Display name |
| `description` | NVARCHAR(MAX) | yes |  | What the document is for |
| `agent_id` | BIGINT | yes |  | FK to `agents.id`: the agent that writes it |
| `is_active` | BIT | no | 1 | 0 hides the type |
| `created_at` | DATETIME2 | no | UTC now | When the row was created |

**Primary key:** `id` (`pk_artifact_types`, clustered).

**Foreign keys**

| Column | References | On delete |
|---|---|---|
| `agent_id` | `agents.id` | no action |

**Constraints**

- Unique `uq_artifact_types_code`: (code)

**Indexes**

| Index | Key columns | Included | Filter | Unique |
|---|---|---|---|---|
| `uq_artifact_types_code` | code |  |  | yes |

Live rows: `BRD` (id 1, agent 60020) and `PRD` (id 4, agent 60038).

---

## artifact_type_pillars

Which pillars' approved answers an artifact type is written from. 4 rows (BRD: USER; PRD: USER, TECH, DATA).

| Column | Type | Nullable | Default | Meaning |
|---|---|---|---|---|
| `id` | BIGINT identity | no |  | Primary key |
| `artifact_type_id` | BIGINT | no |  | FK to `artifact_types.id`, cascade delete |
| `pillar_id` | BIGINT | no |  | FK to `discovery_pillars.id` |
| `created_at` | DATETIME2 | no | UTC now | When the row was created |

**Primary key:** `id` (`pk_artifact_type_pillars`, clustered).

**Foreign keys**

| Column | References | On delete |
|---|---|---|
| `artifact_type_id` | `artifact_types.id` | cascade |
| `pillar_id` | `discovery_pillars.id` | no action |

**Constraints**

- Unique `uq_artifact_type_pillars`: (artifact_type_id, pillar_id)

**Indexes**

| Index | Key columns | Included | Filter | Unique |
|---|---|---|---|---|
| `uq_artifact_type_pillars` | artifact_type_id, pillar_id |  |  | yes |

---

## artifact_sections

Template sections of an artifact type (BRD 14 active + 8 retired = 22; PRD 13 active + 25 retired = 38). 60 rows.
Migration `030` retired the 25 PRD sections of migration `019` (renamed with a `_v1` suffix, `is_active = 0`) and
added the 13 PRD sections of the new PRD agent prompt.
Migration `029` replaced 8 of the BRD's 14 sections, kept 6 in place (same key, new title/order),
and set the 8 old ones `is_active = 0` instead of deleting them, so existing proposals and
clarifications attached to those rows stay valid as history.

| Column | Type | Nullable | Default | Meaning |
|---|---|---|---|---|
| `id` | BIGINT identity | no |  | Primary key |
| `artifact_type_id` | BIGINT | no |  | FK to `artifact_types.id` |
| `section_key` | NVARCHAR(50) | no |  | Short key, unique per artifact type (e.g. `scope`) |
| `title` | NVARCHAR(255) | no |  | Heading shown for the section |
| `prompt` | NVARCHAR(MAX) | yes |  | Writing instructions for the agent |
| `fallback_questions` | NVARCHAR(MAX) | yes |  | Questions to ask when the agent has none, as a JSON array |
| `sort_order` | INT | no |  | Order within the document |
| `is_active` | BIT | no | 1 | 0 hides the section from new drafts |
| `created_at` | DATETIME2 | no | UTC now | When the row was created |

**Primary key:** `id` (`pk_artifact_sections`, clustered).

**Foreign keys**

| Column | References | On delete |
|---|---|---|
| `artifact_type_id` | `artifact_types.id` | no action |

**Constraints**

- Unique `uq_artifact_sections_type_key`: (artifact_type_id, section_key)
- Check `ck_artifact_sections_fallback_questions_json`: `([fallback_questions] IS NULL OR isjson([fallback_questions])=(1))`

**Indexes**

| Index | Key columns | Included | Filter | Unique |
|---|---|---|---|---|
| `uq_artifact_sections_type_key` | artifact_type_id, section_key |  |  | yes |

---

## artifact_section_checkpoints

Which checkpoint feeds which section (a section with no rows reads every answer). 0 rows.

| Column | Type | Nullable | Default | Meaning |
|---|---|---|---|---|
| `id` | BIGINT identity | no |  | Primary key |
| `artifact_section_id` | BIGINT | no |  | FK to `artifact_sections.id`, cascade delete |
| `checkpoint_id` | BIGINT | no |  | FK to `discovery_checkpoints.id` |
| `is_required` | BIT | no | 0 | Whether the section needs this checkpoint approved before it can be written |
| `created_at` | DATETIME2 | no | UTC now | When the row was created |

**Primary key:** `id` (`pk_artifact_section_checkpoints`, clustered).

**Foreign keys**

| Column | References | On delete |
|---|---|---|
| `checkpoint_id` | `discovery_checkpoints.id` | no action |
| `artifact_section_id` | `artifact_sections.id` | cascade |

**Constraints**

- Unique `uq_artifact_section_checkpoints`: (artifact_section_id, checkpoint_id)

**Indexes**

| Index | Key columns | Included | Filter | Unique |
|---|---|---|---|---|
| `uq_artifact_section_checkpoints` | artifact_section_id, checkpoint_id |  |  | yes |
| `ix_artifact_section_checkpoints_checkpoint_id` | checkpoint_id |  |  |  |

Empty today. With no rows for a section, the section reads every approved answer of the type's pillars.

---

## project_artifacts

One artifact (BRD or PRD) of one project: status, version, draft settings. 9 rows.

| Column | Type | Nullable | Default | Meaning |
|---|---|---|---|---|
| `id` | BIGINT identity | no |  | Primary key |
| `project_id` | BIGINT | no |  | FK to `projects.id`, cascade delete |
| `artifact_type_id` | BIGINT | no |  | FK to `artifact_types.id`. Unique with `project_id`. |
| `status` | NVARCHAR(30) | no | 'NOT_STARTED' | `NOT_STARTED`, `DRAFT`, `IN_REVIEW` or `APPROVED`. Checked. |
| `current_version` | INT | no | 0 | Number of the last approved version. 0 or more. |
| `instructions` | NVARCHAR(MAX) | yes |  | Free-text instructions sent to the agent |
| `created_by` | BIGINT | no |  | FK to `users.id` |
| `approved_by` | BIGINT | yes |  | FK to `users.id` |
| `approved_at` | DATETIME2 | yes |  | When it was last approved |
| `created_at` | DATETIME2 | no | UTC now | When the row was created |
| `updated_at` | DATETIME2 | no | UTC now | Last change to the row |
| `title` | NVARCHAR(255) | yes |  | "Configure the draft" form: document title (migration 016) |
| `audience` | NVARCHAR(100) | yes |  | "Configure the draft" form: intended readers |
| `scope` | NVARCHAR(1000) | yes |  | "Configure the draft" form: scope text |

**Primary key:** `id` (`pk_project_artifacts`, clustered).

**Foreign keys**

| Column | References | On delete |
|---|---|---|
| `approved_by` | `users.id` | no action |
| `artifact_type_id` | `artifact_types.id` | no action |
| `created_by` | `users.id` | no action |
| `project_id` | `projects.id` | cascade |

**Constraints**

- Unique `uq_project_artifacts_project_type`: (project_id, artifact_type_id)
- Check `ck_project_artifacts_current_version`: `([current_version]>=(0))`
- Check `ck_project_artifacts_status`: `([status]='APPROVED' OR [status]='IN_REVIEW' OR [status]='DRAFT' OR [status]='NOT_STARTED')`

**Indexes**

| Index | Key columns | Included | Filter | Unique |
|---|---|---|---|---|
| `uq_project_artifacts_project_type` | project_id, artifact_type_id |  |  | yes |

---

## project_artifact_sections

Current content and review state of each section of a project's artifact. 148 rows.

| Column | Type | Nullable | Default | Meaning |
|---|---|---|---|---|
| `id` | BIGINT identity | no |  | Primary key |
| `project_artifact_id` | BIGINT | no |  | FK to `project_artifacts.id`, cascade delete |
| `artifact_section_id` | BIGINT | no |  | FK to `artifact_sections.id` |
| `current_content` | NVARCHAR(MAX) | yes |  | The approved text of the section |
| `status` | NVARCHAR(30) | no | 'NOT_STARTED' | `NOT_STARTED`, `DRAFT`, `PENDING_REVIEW`, `NEEDS_CLARIFICATION` or `APPROVED`. Checked. |
| `source` | NVARCHAR(20) | yes |  | Who wrote the current content: `AGENT` or `USER`. Checked. |
| `approved_by` | BIGINT | yes |  | FK to `users.id` |
| `approved_at` | DATETIME2 | yes |  | When the content was approved |
| `created_at` | DATETIME2 | no | UTC now | When the row was created |
| `updated_at` | DATETIME2 | no | UTC now | Last change to the row |

**Primary key:** `id` (`pk_project_artifact_sections`, clustered).

**Foreign keys**

| Column | References | On delete |
|---|---|---|
| `approved_by` | `users.id` | no action |
| `project_artifact_id` | `project_artifacts.id` | cascade |
| `artifact_section_id` | `artifact_sections.id` | no action |

**Constraints**

- Unique `uq_project_artifact_sections_artifact_section`: (project_artifact_id, artifact_section_id)
- Check `ck_project_artifact_sections_source`: `([source] IS NULL OR ([source]='USER' OR [source]='AGENT'))`
- Check `ck_project_artifact_sections_status`: `([status]='APPROVED' OR [status]='NEEDS_CLARIFICATION' OR [status]='PENDING_REVIEW' OR [status]='DRAFT' OR [status]='NOT_STARTED')`

**Indexes**

| Index | Key columns | Included | Filter | Unique |
|---|---|---|---|---|
| `uq_project_artifact_sections_artifact_section` | project_artifact_id, artifact_section_id |  |  | yes |

---

## artifact_section_proposals

What the agent wrote for a section, or the questions it asked. 461 rows.

| Column | Type | Nullable | Default | Meaning |
|---|---|---|---|---|
| `id` | BIGINT identity | no |  | Primary key |
| `project_artifact_section_id` | BIGINT | no |  | FK to `project_artifact_sections.id`, cascade delete |
| `proposed_content` | NVARCHAR(MAX) | yes |  | The section text the agent wrote. NULL when it asked questions instead. |
| `status` | NVARCHAR(30) | no | 'PENDING' | `PENDING`, `APPROVED`, `REJECTED`, `NEEDS_CLARIFICATION` or `SUPERSEDED`. Checked. |
| `missing_reason` | NVARCHAR(1000) | yes |  | Why the agent could not write the section |
| `clarification_questions` | NVARCHAR(MAX) | yes |  | The agent's questions, as a JSON array (valid JSON is checked) |
| `generated_by_agent_id` | BIGINT | no |  | FK to `agents.id` |
| `agent_run_id` | BIGINT | yes |  | FK to `agent_runs.id`: the run that produced it. No cascade. |
| `reviewed_by` | BIGINT | yes |  | FK to `users.id`: who approved or rejected it |
| `reviewed_at` | DATETIME2 | yes |  | When it was reviewed |
| `created_at` | DATETIME2 | no | UTC now | When the row was created |

**Primary key:** `id` (`pk_artifact_section_proposals`, clustered).

**Foreign keys**

| Column | References | On delete |
|---|---|---|
| `generated_by_agent_id` | `agents.id` | no action |
| `reviewed_by` | `users.id` | no action |
| `agent_run_id` | `agent_runs.id` | no action |
| `project_artifact_section_id` | `project_artifact_sections.id` | cascade |

**Constraints**

- Check `ck_artifact_section_proposals_questions_json`: `([clarification_questions] IS NULL OR isjson([clarification_questions])=(1))`
- Check `ck_artifact_section_proposals_status`: `([status]='SUPERSEDED' OR [status]='NEEDS_CLARIFICATION' OR [status]='REJECTED' OR [status]='APPROVED' OR [status]='PENDING')`

**Indexes**

| Index | Key columns | Included | Filter | Unique |
|---|---|---|---|---|
| `ix_artifact_section_proposals_section_status` | project_artifact_section_id, status |  |  |  |
| `ix_artifact_section_proposals_agent_run` | agent_run_id |  |  |  |

---

## artifact_section_clarifications

The user's answers to agent questions, re-sent on every regeneration. 7 rows.

| Column | Type | Nullable | Default | Meaning |
|---|---|---|---|---|
| `id` | BIGINT identity | no |  | Primary key |
| `project_artifact_section_id` | BIGINT | no |  | FK to `project_artifact_sections.id`, cascade delete |
| `proposal_id` | BIGINT | yes |  | FK to `artifact_section_proposals.id`: the proposal that asked the question. No cascade. |
| `question` | NVARCHAR(1000) | no |  | The agent's question |
| `answer` | NVARCHAR(MAX) | no |  | The user's answer |
| `answered_by` | BIGINT | no |  | FK to `users.id` |
| `created_at` | DATETIME2 | no | UTC now | When the row was created |

**Primary key:** `id` (`pk_artifact_section_clarifications`, clustered).

**Foreign keys**

| Column | References | On delete |
|---|---|---|
| `answered_by` | `users.id` | no action |
| `proposal_id` | `artifact_section_proposals.id` | no action |
| `project_artifact_section_id` | `project_artifact_sections.id` | cascade |

**Indexes**

| Index | Key columns | Included | Filter | Unique |
|---|---|---|---|---|
| `ix_artifact_section_clarifications_section_id` | project_artifact_section_id |  |  |  |

---

## project_artifact_versions

Frozen JSON snapshots of an artifact, one per approval. 0 rows.

| Column | Type | Nullable | Default | Meaning |
|---|---|---|---|---|
| `id` | BIGINT identity | no |  | Primary key |
| `project_artifact_id` | BIGINT | no |  | FK to `project_artifacts.id`, cascade delete |
| `version_number` | INT | no |  | 1 or more. Unique per artifact. |
| `snapshot` | NVARCHAR(MAX) | no |  | The whole artifact at approval time, as JSON (valid JSON is checked) |
| `approved_by` | BIGINT | yes |  | FK to `users.id` |
| `approved_at` | DATETIME2 | no | UTC now | When the version was approved |

**Primary key:** `id` (`pk_project_artifact_versions`, clustered).

**Foreign keys**

| Column | References | On delete |
|---|---|---|
| `approved_by` | `users.id` | no action |
| `project_artifact_id` | `project_artifacts.id` | cascade |

**Constraints**

- Unique `uq_project_artifact_versions`: (project_artifact_id, version_number)
- Check `ck_project_artifact_versions_snapshot_json`: `(isjson([snapshot])=(1))`
- Check `ck_project_artifact_versions_version_number`: `([version_number]>=(1))`

**Indexes**

| Index | Key columns | Included | Filter | Unique |
|---|---|---|---|---|
| `uq_project_artifact_versions` | project_artifact_id, version_number |  |  | yes |

---

## alembic_version

The migration revision the database is at. 1 rows.

| Column | Type | Nullable | Default | Meaning |
|---|---|---|---|---|
| `version_num` | VARCHAR(32) | no |  | The current revision id |

**Primary key:** `version_num` (`alembic_version_pkc`, clustered).

---

## Notes

- **Timestamps:** `DATETIME2` columns are set by the database clock (`SYSUTCDATETIME()`), so they are UTC. `users`, `refresh_tokens` and `password_reset_tokens` use the older `DATETIME`.
- **Soft deletes:** documents are soft-deleted (`context_sources.deleted_at`). Their text and chunks remain in the database. Projects are hard-deleted.
- **Immutable chunks:** chunk rows are never deleted, and their text never changes. A changed document or note gets new content and new chunks. Only `mapping_status`, `mapping_attempts`, `mapped_at` and `mapping_error` change.
- **Mapping history:** mappings are deactivated, not deleted. When a note's text changes or the note is removed, its active mappings are deactivated, so retrieval never uses a mapping whose chunk text is no longer current. Deleting an uploaded file does not deactivate its mappings.
- **Filtered indexes:** several indexes carry a `WHERE` clause (for example `is_active = 1`). SQL Server can use one only when the query's predicate matches it exactly; a bound parameter in place of the literal (`status = ?`) prevents this. See `DATABASE_INDEX_ANALYSIS.md`.
- **Models and migrations:** the ORM models in `backend/app/db/models.py` match the live columns and indexes; `alembic check` reports no differences. Migration 023 added three indexes and removed four redundant ones (see `DATABASE_INDEX_ANALYSIS.md`).
- **Checkpoint data:** migration 007 seeds 15 checkpoints and migration 022 replaces them with the 19 `USR-xx` ones. Migration 024 adds 18 `TEC-xx` (ids 301-318) and migration 026 adds 18 `DAT-xx` (ids 201-218). See that table's note.
- **`agent_run_chunks`** is empty: mapping runs record their chunks through `context_checkpoint_mappings.agent_run_id`, and nothing else writes to it.
