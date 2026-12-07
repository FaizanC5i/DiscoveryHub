# Tech Discovery Agent (TDA): flow, data and tables

This document describes the Tech Discovery Agent as implemented on branch `feature/score_logic`. It runs the **same pipeline** as the [User Discovery Agent](UDA.md) — `answer_pipeline.py`, `user_context.py`, `user_agent.py`, `answer_review.py` — parameterized by an `AgentSpec` (`backend/app/services/answers/agent_specs.py`) instead of a second copy of the code. Read `UDA.md` first: everything there about the run lifecycle, validation rules, proposal storage, and state machines applies here unchanged. This document only lists what is different for Tech Discovery, plus the checkpoint set and the agent call shape.

---

## 1. What is shared, and what is not

Shared (identical code path, driven by `spec`):

- `build_agent_batch`, `active_user_checkpoints`, `project_mapping_rows` (`user_context.py`)
- `call_user_agent`, `final_output`, `parse_proposals`, `_validate` (`user_agent.py`) — the reply contract, unwrap depth, and every validation rule in UDA.md section 8 are unchanged.
- `request_run`, `save_owner_input`, `run_in_background`, `execute_run`, `_store`, `_store_proposal`, `_link_evidence`, `_fail_run` (`answer_pipeline.py`)
- `approve_proposal`, `build_overview` (`answer_review.py`)
- The state machines in UDA.md section 10 (run, answer, proposal, per-checkpoint).
- Auto-start after mapping (`chunk_mapping_service.run_mapping_job`): both a User run and a Tech run are started for the chunks a mapping job just mapped.

Different, defined in `AgentSpec` (`agent_specs.py`):

| Field | `USER_SPEC` | `TECH_SPEC` |
|---|---|---|
| `pillar_code` | `USER` | `TECH` |
| `db_agent_code` (`agents.agent_code`) | `USER_AGENT` | `TECH_AGENT` |
| `prompt_agent_code` (sent to Agent5i) | `USER_DISCOVERY_AGENT` | `TECH_DISCOVERY_AGENT` |
| `prompt_pillar_code` (sent to Agent5i) | `USER_DISCOVERY` | `TECH_DISCOVERY` |
| `request_prefix` | `USER DISCOVERY REQUEST\n` | `TECH DISCOVERY REQUEST\n` |
| Agent5i `name` (config) | `AGENT5I_USER_AGENT_NAME` (default `User Discovery Agent`) | `AGENT5I_TECH_AGENT_NAME` (default `Tech Discovery`) |
| Timeout (config) | `USER_AGENT_TIMEOUT_SECONDS` (300) | `TECH_AGENT_TIMEOUT_SECONDS` (300) |
| In-process run lock key | `USER` | `TECH` |
| BRD refresh on approve | yes (route adds the background task) | no |

A User run and a Tech run on the same project use **different locks**, so they may run at the same time; two runs of the *same* agent on the same project still cannot overlap (same as before).

---

## 2. Checkpoints

18 active checkpoints, pillar `TECH` (`discovery_pillars.id = 3`), ids 301-318, codes `TEC-01`..`TEC-18`, added by migration `024_tech_checkpoints` (inserted only when the code is missing, so re-running it is harmless). `config_json` holds `expected_information` for every row, same shape as the User checkpoints.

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

The `agents` row `TECH_AGENT` (pillar_id 3) already existed before this change (migration `009_rebuild_agent_tables`); `execute_run` looks it up by `spec.db_agent_code` the same way it looks up `USER_AGENT`.

---

## 3. The agent call

Same transport and wrapping as the User Discovery Agent (UDA.md section 7), with the Tech values substituted:

```json
{
  "username": "<AGENT5I_USERNAME>",
  "password": "<AGENT5I_PASSWORD>",
  "name": "Tech Discovery",
  "source_files": "TECH DISCOVERY REQUEST\n{ ...batch JSON... }"
}
```

Batch shape (identical structure to the User batch, one entry per active `TEC-xx` checkpoint):

```json
{
  "project_id": 12,
  "run_id": null,
  "agent": { "agent_code": "TECH_DISCOVERY_AGENT", "pillar_code": "TECH_DISCOVERY" },
  "checkpoints": [
    {
      "checkpoint": {
        "id": 301, "code": "TEC-01", "name": "Solution Architecture Assessment",
        "description": "...", "question": "What is the overall architecture of the solution...?",
        "why_it_matters": "...", "priority": "high", "readiness_required_count": 1,
        "feeds_details": "TECH_AGENT — solution architecture, component inventory, and architecture overview",
        "sort_order": 1, "is_active": true,
        "config_json": { "expected_information": ["..."], "evidence_examples": ["..."] }
      },
      "chunk_ids": ["5601"],
      "evidence": [{ "chunk_id": 5601, "source_title": "Architecture.docx", "page_number": 3, "chunk_text": "..." }],
      "current_answer": null,
      "owner_input": null
    }
  ]
}
```

Reply shape and unwrap rules (`message` → `chunk_results` → `proposals`, max depth 4) and the proposal fields (`checkpoint_code`, `status`, `completion_score`, `evidence`, ...) are unchanged from UDA.md sections 7.3 and 8 — the Tech agent on Agent5i must follow the same contract, with `checkpoint_code` values from the `TEC-xx` set.

---

## 4. Endpoints

All under `/api/projects/{project_id}/tech-discovery` (`backend/app/api/routes/tech_answers.py`), same shape as the User routes:

| Method and path | Purpose | Starts a run |
|---|---|---|
| `GET` | Review overview, Tech checkpoints only | no |
| `POST /runs` | Run all Tech checkpoints | yes (202) |
| `POST /checkpoints/{checkpoint_id}/regenerate` | Run one Tech checkpoint | yes (202) |
| `POST /checkpoints/{checkpoint_id}/input` | Save owner input, then run that checkpoint | yes (202) |
| `POST /proposals/{proposal_id}/approve` | Approve a proposal, optionally with edited text | no (does **not** refresh the BRD or PRD) |

Approving a Tech proposal writes a `checkpoint_answer_versions` row exactly as approving a User proposal does. It does not trigger any background regeneration: the PRD is built on demand (`prd_runs.py`), and already reads approved answers from both the `USER` and `TECH` pillars (`artifact_type_pillars`, migration `019_prd_artifact`), so a newly approved Tech answer is picked up the next time someone runs or refreshes the PRD.

---

## 5. What is not yet built

- **Frontend.** The Tech Discovery feature folder (`frontend/features/pillar-discovery/data/tech-discovery-data.ts`) still serves placeholder data; it has not been wired to the new `/tech-discovery` endpoints.
- **Agent5i side.** This document assumes the Tech agent configured in Agent5i under the name in `AGENT5I_TECH_AGENT_NAME` accepts the request shape in section 3 and replies with `TEC-xx` checkpoint codes. That has not been verified against a live Agent5i call.
