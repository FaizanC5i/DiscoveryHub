# Tech Discovery Agent (TDA): flow, data and tables

This document describes the Tech Discovery Agent. It runs the **same pipeline** as the [User Discovery Agent](UDA.md) (and the [Data Discovery Agent](DATA_DISCOVERY.md)): `answer_pipeline.py`, `user_context.py`, `user_agent.py`, `answer_review.py`, parameterized by an `AgentSpec` (`backend/app/services/answers/agent_specs.py`). Read `UDA.md` first. This document lists only what is specific to Tech Discovery.

---

## 1. What is shared, and what is not

Shared (identical code path, driven by `spec`):

- The batch builder, the Agent5i call, the reply unwrap and validation (UDA.md sections 7 and 8).
- Run, proposal, approval and overview code (`answer_pipeline.py`, `answer_review.py`).
- The state machines in UDA.md section 10.
- Auto-start after mapping: `chunk_mapping_service.run_mapping_job` starts a User, a Tech and a Data run on the chunks a mapping job just mapped.

Different, defined in `AgentSpec`:

| Field | `TECH_SPEC` |
|---|---|
| `pillar_code` | `TECH` |
| `db_agent_code` (`agents.agent_code`) | `TECH_AGENT` |
| `prompt_agent_code` / `prompt_pillar_code` (sent to Agent5i) | `TECH_DISCOVERY_AGENT` / `TECH_DISCOVERY` |
| `request_prefix` | `TECH DISCOVERY REQUEST\n` |
| Agent5i `name` (config) | `AGENT5I_TECH_AGENT_NAME` (default `Tech Discovery`) |
| Timeout (config) | `TECH_AGENT_TIMEOUT_SECONDS` (300) |
| In-process run lock key | `TECH` |

A Tech run and a User or Data run on the same project use different locks and may overlap. Two runs of the same agent on the same project cannot.

---

## 2. Checkpoints

18 active checkpoints, pillar `TECH` (`discovery_pillars.id = 3`), ids 301-318, codes `TEC-01`..`TEC-18`, added by migration `024_tech_checkpoints` (inserted only when the code is missing, so re-running it is harmless). `config_json` holds `expected_information` and `evidence_examples` for every row.

| Code | Name |
|---|---|
| TEC-01 | Solution Architecture Assessment |
| TEC-02 | Technology Stack Assessment |
| TEC-03 | Third-Party Dependency Assessment |
| TEC-04 | Authentication Mechanisms Assessment |
| TEC-05 | Authorization and Access Control Assessment |
| TEC-06 | Encryption Standards Assessment |
| TEC-07 | Security Monitoring and Audit Assessment |
| TEC-08 | Regulatory Compliance Assessment |
| TEC-09 | External System Integration Inventory |
| TEC-10 | API Contract and Protocol Assessment |
| TEC-11 | Integration Failure Handling Assessment |
| TEC-12 | Infrastructure Hosting Assessment |
| TEC-13 | Network Architecture Assessment |
| TEC-14 | Application Performance Assessment |
| TEC-15 | Scalability Strategy Assessment |
| TEC-16 | Service Availability Assessment |
| TEC-17 | Fault Tolerance and Resilience Assessment |
| TEC-18 | Backup and Disaster Recovery Assessment |

The `agents` row `TECH_AGENT` (pillar 3) already existed before this work (migration `009_rebuild_agent_tables`).

---

## 3. The agent call

Same transport and wrapping as the User agent (UDA.md section 7), with the Tech values:

```json
{
  "username": "<AGENT5I_USERNAME>",
  "password": "<AGENT5I_PASSWORD>",
  "name": "Tech Discovery",
  "source_files": "TECH DISCOVERY REQUEST\n{ ...batch JSON... }"
}
```

The batch holds one entry per active `TEC-xx` checkpoint, with `agent.agent_code = "TECH_DISCOVERY_AGENT"` and `agent.pillar_code = "TECH_DISCOVERY"`.

The reply follows the contract in UDA.md sections 7.3 and 8, with two extra accepted forms:

- The list may be named `proposals` or `checkpoint_results`. The live Tech agent uses `checkpoint_results`.
- The evidence reason may be `reason` or `supporting_information`. The live Tech agent uses `supporting_information`.

`completion_score` is optional. When omitted, the status decides completion.

Known problem: the live Tech agent has returned `Needs Clarification` for every checkpoint. That is a configuration issue in Agent5i, not in this repo.

---

## 4. Endpoints

All under `/api/projects/{project_id}/tech-discovery` (`backend/app/api/routes/tech_answers.py`), same shape as the User routes:

| Method and path | Purpose | Starts a run |
|---|---|---|
| `GET` | Review overview, Tech checkpoints only | no |
| `POST /runs` | Run all Tech checkpoints | yes (202) |
| `POST /checkpoints/{checkpoint_id}/regenerate` | Run one Tech checkpoint | yes (202) |
| `POST /checkpoints/{checkpoint_id}/input` | Save owner input, then run that checkpoint | yes (202) |
| `POST /proposals/{proposal_id}/approve` | Approve a proposal, optionally with edited text | no |
| `POST /proposals/approve-all` | Approve every pending Tech proposal | no |
| `GET /checkpoints/{checkpoint_id}/evidence` | Every chunk mapped to one checkpoint, with text | no |

Approving a Tech proposal writes a `checkpoint_answer_versions` row, the same as a User approval. It starts no background regeneration. The PRD is built on demand (`prd_runs.py`) and reads approved answers from the USER, TECH and DATA pillars, so an approved Tech answer is used the next time the PRD runs or refreshes. The BRD does not read Tech answers.

---

## 5. Frontend

- **Tech page** (`/discovery/tech`): renders the shared `UserDiscoveryChecklist` with `pillar="tech"`, which calls the endpoints above.
- **Discovery checklists modal** (Context Library): includes a Tech checklist.
- **Side panel:** `QuestionSidePanel` and the review panel label the agent as "Tech Discovery", not "User Discovery".
- **Badge:** the checklist icon's count includes Tech proposals waiting for review.
- **Hub score:** the Discovery Hub counts TECH in its headline numbers.

The page's design-thinking phases still come from placeholder data (`frontend/features/pillar-discovery/data/tech-discovery-data.ts`). Only the checklist is live.

---

## 6. What is not yet built

- **Agent5i configuration.** The Tech agent must return `Pending Approval` or `Needs Clarification` per checkpoint with a real answer when evidence exists. Until it does, the checklist shows mostly "Needs Clarification".
- **Phase placeholders.** The phase and artifact panels on the Tech page are placeholders.
