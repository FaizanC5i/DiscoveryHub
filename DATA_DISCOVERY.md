# Data Discovery Agent (DDA): flow, data and tables

This document describes the Data Discovery Agent. It runs the **same pipeline** as the [User Discovery Agent](UDA.md) and the [Tech Discovery Agent](TECH_DISCOVERY.md): `answer_pipeline.py`, `user_context.py`, `user_agent.py`, `answer_review.py`, parameterized by `DATA_SPEC` (`backend/app/services/answers/agent_specs.py`). Read `UDA.md` first. Everything there about the run lifecycle, validation, proposal storage and state machines applies here unchanged. This document lists only what is specific to Data Discovery.

---

## 1. What is shared, and what is not

Shared (same code path, driven by `spec`): the batch builder, the Agent5i call, the reply unwrap and validation, run and proposal storage, approval, the overview, and the state machines in `UDA.md` section 10.

Different, defined in `AgentSpec`:

| Field | `USER_SPEC` | `TECH_SPEC` | `DATA_SPEC` |
|---|---|---|---|
| `pillar_code` | `USER` | `TECH` | `DATA` |
| `db_agent_code` (`agents.agent_code`) | `USER_AGENT` | `TECH_AGENT` | `DATA_AGENT` |
| `prompt_agent_code` (sent to Agent5i) | `USER_DISCOVERY_AGENT` | `TECH_DISCOVERY_AGENT` | `DATA_DISCOVERY_AGENT` |
| `prompt_pillar_code` (sent to Agent5i) | `USER_DISCOVERY` | `TECH_DISCOVERY` | `DATA_DISCOVERY` |
| `request_prefix` | `USER DISCOVERY REQUEST\n` | `TECH DISCOVERY REQUEST\n` | `DATA DISCOVERY REQUEST\n` |
| Agent5i `name` (config) | `AGENT5I_USER_AGENT_NAME` (default `User Discovery Agent`) | `AGENT5I_TECH_AGENT_NAME` (default `Tech Discovery`) | `AGENT5I_DATA_AGENT_NAME` (default `Data Discovery Agent`) |
| Timeout (config) | `USER_AGENT_TIMEOUT_SECONDS` (300) | `TECH_AGENT_TIMEOUT_SECONDS` (300) | `DATA_AGENT_TIMEOUT_SECONDS` (300) |
| In-process run lock key | `USER` | `TECH` | `DATA` |

Runs of different agents on the same project use different locks and may overlap. Two runs of the same agent on the same project cannot.

---

## 2. Checkpoints

18 active checkpoints, pillar `DATA` (`discovery_pillars.id = 2`), ids **201-218**, codes `DAT-01`..`DAT-18`. Added by migration `026_data_checkpoints`, which inserts a row only when its code or id is missing.

The ids are not 301-318. Those belong to the TECH rows (migration 024), so DATA uses the 2xx range. Pillar ranges: USER 101-119, DATA 201-218, TECH 301-318.

| Code | Name | Priority |
|---|---|---|
| DAT-01 | Data Source Inventory | critical |
| DAT-02 | Data Ownership and Stewardship Assessment | high |
| DAT-03 | Database Inventory and Configuration Survey | critical |
| DAT-04 | Data Schema and Structure Assessment | critical |
| DAT-05 | Business Data Entity Identification | critical |
| DAT-06 | Data Relationships and Dependency Assessment | high |
| DAT-07 | Data Classification and Sensitivity Assessment | critical |
| DAT-08 | Data Volume and Growth Assessment | high |
| DAT-09 | Data Characteristics and Update Frequency Assessment | high |
| DAT-10 | Data Ingestion and Acquisition Assessment | critical |
| DAT-11 | Data Transformation and Processing Assessment | critical |
| DAT-12 | Data Movement and Synchronization Assessment | high |
| DAT-13 | Data Storage and Repository Assessment | critical |
| DAT-14 | Data Retention and Archival Assessment | high |
| DAT-15 | Data Quality and Validation Assessment | high |
| DAT-16 | Data Access and Consumption Assessment | high |
| DAT-17 | Data Security and Privacy Assessment | critical |
| DAT-18 | Data Governance and Migration Assessment | high |

DAT-18's description says it should be split into two checkpoints if both halves are substantial. The rows were loaded as supplied; the split has not been made.

The `agents` row `DATA_AGENT` (pillar 2) already existed before this change, seeded by migration `009_rebuild_agent_tables`.

---

## 3. Where the Data answers are used

- **Mapping.** The Helper Agent maps chunks to every active checkpoint, including DAT-xx, so Data evidence is found like any other.
- **Auto-start.** When a mapping job finishes, `chunk_mapping_service.run_mapping_job` starts a User, a Tech and a Data run on the chunks that job just mapped (`_start_data_discovery_if_ready`).
- **Checklist UI.** Data has its own checklist on the Data page (`/discovery/data`) and in the "Discovery checklists" modal in the Context Library. Both use the shared `UserDiscoveryChecklist` with `pillar="data"`.
- **Notification badge.** The checklist icon's count sums pending proposals across User, Tech and Data (`usePendingProposalCount`).
- **Scores.** The Discovery Hub headline counts DATA (`COUNTED_PILLARS` in `discovery-stats.ts`). The backend score endpoint (`artifact_readiness.discovery_scores`) already includes every pillar.
- **PRD.** Approved DATA answers are sent to the PRD agent in `prd_checkpoints`, together with Tech answers (`artifact_type_pillars` for PRD, migration `027_prd_data_pillar`). See `PRD_GENERATION.md`.
- **BRD.** Not included. The BRD reads USER only.

---

## 4. The agent call

Same transport and wrapping as UDA.md section 7, with the Data values:

```json
{
  "username": "<AGENT5I_USERNAME>",
  "password": "<AGENT5I_PASSWORD>",
  "name": "Data Discovery Agent",
  "source_files": "DATA DISCOVERY REQUEST\n{ ...batch JSON... }"
}
```

The batch holds one entry per active `DAT-xx` checkpoint, with `agent.agent_code = "DATA_DISCOVERY_AGENT"` and `agent.pillar_code = "DATA_DISCOVERY"`.

The reply must follow the contract in `UDA.md` sections 7.3 and 8. Two extra accepted forms, both shared with the Tech agent:

- The list may be named `proposals` or `checkpoint_results`.
- The evidence reason may be `reason` or `supporting_information`.

`completion_score` is optional. When omitted, the status decides completion.

**The reply must be a list.** The Data agent's first live run (run 41387) returned `checkpoint_results` as one prose summary string. There was no list, so the run failed with `Agent final output has no proposals list`, and no checkpoint got a proposal. The fix is on the Agent5i side (see section 7).

---

## 5. Endpoints

All under `/api/projects/{project_id}/data-discovery` (`backend/app/api/routes/data_answers.py`), same shape as the User and Tech routes:

| Method and path | Purpose | Starts a run |
|---|---|---|
| `GET` | Review overview, DATA checkpoints only | no |
| `POST /runs` | Run all DATA checkpoints | yes (202) |
| `POST /checkpoints/{checkpoint_id}/regenerate` | Run one DATA checkpoint | yes (202) |
| `POST /checkpoints/{checkpoint_id}/input` | Save owner input, then run that checkpoint | yes (202) |
| `POST /proposals/{proposal_id}/approve` | Approve a proposal, optionally with edited text | no |
| `POST /proposals/approve-all` | Approve every pending DATA proposal | no |
| `GET /checkpoints/{checkpoint_id}/evidence` | Every chunk mapped to one checkpoint, with text | no |

Frontend: `API_PATHS.dataDiscovery` in `frontend/lib/api/endpoints.ts`, and `ROUTES.data` in `userDiscoveryService.ts`.

---

## 6. Status

| Area | Status |
|---|---|
| Backend pipeline (`DATA_SPEC`, routes, auto-start) | Built. Covered by `tests/test_data_agent_flow.py` and `tests/test_agent_spec_dispatch.py`. Full backend suite: 207 passed. |
| Checkpoints (DAT-01..18) | In the database (migration 026). |
| PRD input | Built (migration 027). |
| Frontend (checklist page, modal, badge, Hub score) | Built. `tsc --noEmit` passes. Not checked in a browser. |
| Agent5i Data agent | **Not working yet.** Its first run returned prose instead of a list (see section 4). |

---

## 7. Open items

- **Agent5i output contract.** Ask the owner of the Data Discovery Agent prompt to return `checkpoint_results` as a JSON array with one object per checkpoint: `checkpoint_code`, `status` (`Pending Approval` or `Needs Clarification`), `proposed_answer`, `missing_information`, `clarification_questions`, and ideally `evidence` and `completion_score`. Every checkpoint in the batch needs an object, even when there is nothing to say. Tech Discovery's working reply is the reference.
- **DAT-18 split.** Decide whether to split DAT-18 into governance and migration checkpoints.
- **Live test.** Run one upload, then a Data run, and check the terminal for the reply and the stored proposals.
