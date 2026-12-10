# PRD generation

The PRD works exactly like the BRD (see BRD_GENERATION.md): same tables, same screens, same
buttons (Generate, Refresh, Regenerate, Clarify, Edit, Save new version, Export). Only three
things differ: what it reads, its sections, and its agent.

| | BRD | PRD |
|---|---|---|
| Reads | approved User Discovery answers | approved User, Tech **and** Data Discovery answers |
| Sections | 14 | 13 (migration 030; the 25 of migration 019 are retired) |
| Agent | BRD Extraction Agent (text request) | PRD Generation Agent (JSON request) |

## Setup

1. `alembic upgrade head` (migration `019_prd_artifact`): adds rows only, no new tables.
   - `agents`: PRD_AGENT
   - `artifact_types`: PRD
   - `artifact_type_pillars`: PRD reads USER, TECH and DATA (DATA added by migration `027_prd_data_pillar`)
   - `artifact_sections`: the 13 sections of migration 030 (Product Summary, Goals and Success Metrics, Users and Scope, Functional Requirements, Business Rules and Validation, User Stories, UX and Screens, Technical Specification, Data Model Spec, Nonfunctional Requirements, QA Test Matrix, Delivery Plan and Release Criteria, Risks, Assumptions and Open Decisions). The 25 sections of migration 019 are switched off and renamed with a `_v1` suffix (their content stays as history). `prompt` holds each section's definition as JSON
     (key contents, required details, expected format, question). `fallback_questions` holds
     3 questions, used when the agent sends none.
2. Optional `.env` settings (the defaults work):
   - `PRD_AGENT_NAME` (default "PRD Generation Agent")
   - `PRD_AGENT5I_USERNAME` / `PRD_AGENT5I_PASSWORD` (empty means use the AGENT5I_* login)
   - `PRD_TIMEOUT_SECONDS=300`, `PRD_BATCH_SIZE=3`, `PRD_PARALLEL_CALLS=3`
3. Which answers feed the PRD is set by `artifact_type_pillars`, not by code. The code reads
   every approved answer whose pillar is not USER into `prd_checkpoints`, so a new non-User
   pillar only needs a row there. The database has no PRDCP01-PRDCP04 checkpoints; the PRD
   reads the TEC-xx and DAT-xx checkpoints (see `TECH_DISCOVERY.md` and `DATA_DISCOVERY.md`).
   Only approved answers are sent. Until a Tech or Data answer is approved, the PRD is
   written without it.

## The agent request

The text `PRD_REQUEST`, a new line, then JSON. This is the format of the PRD agent builder's
stand-alone app (`app/services/prd_agent_io.py`):

- `action`: generate | clarify | regenerate
- `approved_user_discovery`: User answers
- `prd_checkpoints`: approved Tech and Data answers (every non-User pillar)
- `prd_sections`: the sections to write, ids 1-13 (= sort_order), codes PRDS01-PRDS13
- `existing_sections`: current text and the saved clarification answers
- `clarifications`, `target_section_id`
- Added by us: `document_settings` (title, audience, scope) and `new_or_updated_answers`
  (Refresh: answers approved since the last generation, HIGHEST PRIORITY)

The reply is a `sections` array: `section_id`, `proposed_answer`, `missing_information`,
`clarification_questions`. A section can come back with text, with questions, or with both.

## Buttons and agent calls (`app/services/prd_runs.py`)

| Button | Agent call |
|---|---|
| Generate / Refresh | `generate`, 3 sections per call (5 calls for 13 sections), 3 calls at a time. A section the agent leaves out is asked for again on its own. |
| Clarify | `generate` for 1 section, asking for 3 questions (fallback questions if it sends none) |
| Regenerate with answers | `clarify` for 1 section with the user's answers; no new questions after that |
| Regenerate without answers | `regenerate` for 1 section |

Requests and replies are saved under `backend/logs/prd_agent_inputs/` and `prd_agent_replies/`.
Both folders are git-ignored because they contain client text.
