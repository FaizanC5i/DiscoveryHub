# Database and application performance optimization: implementation plan

## Context

`DATABASE_INDEX_ANALYSIS.md` found that the database is small (largest table 722 rows) and that most latency
comes from **how many queries and requests the app makes**, not from missing indexes. The repo's own note in
`backend/app/db/session.py` puts one round trip to Azure SQL at about 0.25 s from a developer PC. This plan turns that
analysis, plus a review of the API routes and frontend call sites, into an ordered set of changes.

**Status: proposal only.** Nothing described here has been implemented. No application code, migration, index or
database object was changed in preparing it. Implementation starts with Phase 0 once this plan is accepted.

### What the review found (verified by reading the code)

| # | Finding | Evidence |
|---|---|---|
| 1 | One project page load fires **3 to 4 full User Discovery overviews** | Discovery Hub: `useDiscoveryOverview` + `usePendingProposalCount` + `useDiscoveryProgress`. Pillar page: `UserDiscoveryChecklist` (`useUserDiscovery`) + `usePillarDiscovery` + the same two library hooks. Overview page: `FeaturedDiscoverySection` + the two library hooks. |
| 2 | Each overview costs **7 queries + 1 per pending proposal** (up to 26) | `api/routes/answers.py:40` (ownership) + `answer_review.build_overview` (6 queries) + `_proposal_view` per proposal (`answer_review.py:159`). |
| 3 | The badge count polls the whole overview every 15 s; a run polls it every 3 s | `usePendingProposalCount.ts` (15 s), `useUserDiscovery.ts` (3 s while running). |
| 4 | `context_checkpoint_mappings.agent_run_id` is filtered on and has no index | `pillar_dispatch_service.py:263`; usage stats show 284 scans + 161 lookups on that table's clustered key. |
| 5 | Every authenticated request runs a user lookup; project requests add an ownership lookup | `dependencies/auth.py:22-41`, plus `require_owner` / `_require_project` / `_owned_project`. |
| 6 | The BRD/PRD editor reloads the full draft every 10 s while generating | `DraftEditorView.tsx:59`. |

Note: finding 1 includes `useDiscoveryProgress`, which I added earlier this session. The plan consolidates it.

---

## Summary table

| Area | Proposed Change | Files Affected | Priority | Expected Benefit |
|---|---|---|---|---|
| Backend query | B1: fetch all pending proposals' evidence in one query | `services/answers/answer_review.py` | **High** | Overview goes from 7+N to 8 queries |
| API | B2: lightweight `GET .../user-discovery/summary` (counts only, no text) | `api/routes/answers.py`, `answers/user_context.py`, new service function | **High** | Badge, progress card and run polling stop loading full overviews |
| Frontend | F1/F3: badge, progress card and run polling use the summary; one shared hook | `usePendingProposalCount.ts`, `useDiscoveryProgress.ts`, `useUserDiscovery.ts`, `ContextLibrary.tsx` | **High** | Largest cut in requests per page and per minute |
| Frontend | F2: de-duplicate overview requests on a page (in-flight sharing + short cache, cleared on writes) | `userDiscoveryService.ts`, `discovery.service.ts`, `usePillarDiscovery.ts` | **High** | 3 to 4 overviews per page load become 1 |
| Index | R1: index on `context_checkpoint_mappings (agent_run_id)` | new migration `023`, `db/models.py` | **High** | Removes a table scan per mapping batch and per run delete |
| Index | R2: `context_chunks (mapping_status) INCLUDE (context_content_id)` | migration `023`, `models.py` | Medium | Seek for pending/failed chunk counts |
| Index | R3 + D6/D7: `(current_answer_id, status)` on proposals, drop 2 single-column indexes | migration `023`, `models.py` | Medium | Parameter-safe lookup; one fewer index |
| Index | D1-D5: drop 5 redundant or unused indexes | migration `023`, `models.py` | Low | Less write cost; no read loss |
| Backend query | B3: narrower evidence query for the overview | `answers/user_context.py`, `answer_review.py` | Medium | Less data over the remote connection |
| Backend query | B4: batch the per-checkpoint lookups in an answer run | `answers/answer_pipeline.py`, `answers/common.py` | Medium | About 57 small reads become 3 |
| Backend query | B14: one grouped chunk-count query instead of two | `answers/user_context.py` | Medium | 1 fewer query per overview/summary |
| API | F4: status-only endpoint for the editor's 10 s poll | `api/routes/artifact_studio.py`, `brd_service.py`, `DraftEditorView.tsx` | Medium | Cheaper polls during generation |
| Backend query | B5: join content only when searching; optional limit | `services/context_service.py` | Low | Simpler plan for the common list |
| Backend query | B6/B7: defer LOB columns on run status; `COUNT(*)` for chunk count | `brd_service.py`, `context_chunk_service.py`, `context_service.py` | Low | Less data read for status/count calls |
| Caching | B12: in-process cache for active checkpoint definitions | `answers/user_context.py`, `artifact_readiness.py` | Low | 1 fewer query per call; needs an invalidation rule |
| Frontend | F5/F7: search debounce/min length; pause polling on hidden tabs | `useSourceSearch.ts`, polling hooks | Low | Fewer idle requests |
| Index | R7: full-text index for source search | migration, `context_service.py` | Low (when data grows) | Word search without a text scan |
| Index | R4, R5, R6: small optional indexes | migration | Low | Only if deletes / long lists / dashboards get slow |
| Cleanup | B8-B9: token purge job; combine ownership + main query on hot GETs | `auth_service.py`, answer/context services | Low | Growth control; 1 fewer query on some requests |

---

## 1. Database indexing changes

All indexes go in **one new migration `backend/alembic/versions/023_performance_indexes.py`** (022 is already used by
`022_user_checkpoints.py`). The ORM models are updated in the same change so `alembic revision --autogenerate` stays clean.

### Create

| ID | Table | Key columns (include / filter) | Type | Queries that benefit | Priority |
|---|---|---|---|---|---|
| R1 | `context_checkpoint_mappings` | `(agent_run_id)` | non-clustered, non-unique | `pillar_dispatch_service.py:263` (active mappings of a run, once per batch); FK probe when `agent_runs` rows are deleted (project delete) | High |
| R2 | `context_chunks` | `(mapping_status) INCLUDE (context_content_id)` | non-clustered, covering | `user_context.py:131` (`_chunk_count`, twice per overview); `context_service.py:196` (`sources_still_mapping`); the engine's own missing-index report (260 seeks, 37.7 % impact) | Medium |
| R3 | `checkpoint_answer_proposals` | `(current_answer_id, status)` | non-clustered composite | `answer_review.py:146`, `answer_pipeline.py:246`, `artifact_readiness.py:50` | Medium |

R2 and R3 are deliberately **not filtered**: the app passes statuses as bound parameters, and SQL Server cannot use a
filtered index for a parameterised predicate.

Optional, not in the first migration (create only if the trigger below appears):

| ID | Index | Trigger |
|---|---|---|
| R4 | `agent_runs (project_artifact_section_id) WHERE ... IS NOT NULL` | Project deletes become slow |
| R5 | `context_sources (project_id, created_at) INCLUDE (title) WHERE deleted_at IS NULL` | Projects reach hundreds of sources |
| R6 | `projects (owner_id, updated_at DESC, id DESC)` replacing `ix_projects_owner_id_created_at` | Dashboards with many projects per owner |
| R7 | Full-text index on `context_content (content_text)` + `CONTAINS` | Search is slow on production-sized text; changes search from substring to word matching |

### Remove (same migration, after R3 exists)

| ID | Index | Reason |
|---|---|---|
| D1 | `ix_context_chunks_context_content_id` | Leading prefix of two other indexes |
| D2 | `ix_proposal_evidence_proposal_id` | Prefix of `uq_proposal_evidence_proposal_mapping` |
| D3 | `ix_checkpoint_answer_evidence_answer_version_id` | Prefix of `uq_checkpoint_answer_evidence_version_chunk` |
| D4 | `ix_agent_runs_batch_id` | No query filters on `batch_id` (verified by search of `backend/app`) |
| D5 | `ix_project_checkpoint_answers_status` | No query filters answers by `status` alone |
| D6 | `ix_checkpoint_answer_proposals_status` | Replaced by R3 |
| D7 | `ix_checkpoint_answer_proposals_current_answer_id` | Replaced by R3 |

Before D4 and D5: search for scripts or reports outside `backend/app` that use those columns.

### Keep (confirmed needed)

The unique and filtered constraint indexes, the migration-020 indexes, `ix_mappings_project_id_chunk` (serves the
project cascade for inactive rows), `ix_agent_runs_project_artifact_id`, and the FK-support indexes on cascade paths.
The low-value FK indexes (`ix_agent_runs_agent_id`, `ix_agent_runs_trigger_source_id`, `ix_*_checkpoint_id`,
`ix_checkpoint_answer_versions_created_by`) stay for now; they only cost write time.

### Trade-offs

- R1 and R2 add maintenance to the busiest tables (mappings, chunks). The five drops recover part of it.
- Net index count after the migration: +3 created, -7 dropped.
- Filtered indexes are avoided where the query uses a parameter (see above).
- Declaring the migration-only indexes in `models.py` (`ix_agent_runs_agent_id`, `ix_agent_runs_trigger_source_id`,
  `ix_agent_runs_project_artifact_id`, `ix_mapping_evidence_mapping_id`, `ix_context_checkpoint_mappings_chunk`,
  `ix_artifact_section_proposals_agent_run`) is part of this change; otherwise autogenerate proposes to drop them.

---

## 2. Backend query optimizations

| ID | File and function | Current behaviour | Proposed improvement | Priority |
|---|---|---|---|---|
| B1 | `services/answers/answer_review.py` `build_overview` (:110) and `_proposal_view` (:158) | One evidence query per pending proposal (N+1), up to 19 extra | One query `... WHERE proposal_id IN (:ids)`, grouped in Python. Response payload stays identical. | **High** |
| B2 | new `summary` function in `services/answers/answer_review.py` using `user_context.py`; route in `api/routes/answers.py` | The only way to get a count or progress is the full overview | `GET /api/projects/{id}/user-discovery/summary` returning counts only: `verified`, `total`, `critical_gaps`, `awaiting_review`, `pending_proposals`, `running`, `pending_mapping_chunks`, `failed_mapping_chunks`. About 5 queries, no text columns. `pending_proposals` must equal today's client-side count (non-empty `proposed_answer`). | **High** |
| B14 | `answers/user_context.py` `_chunk_count` (:131), `pending_mapping_count`, `failed_mapping_count` | Two queries with the same 4-table join, different status list | One query grouped by `mapping_status`; callers read both counts. Used by B1's overview and B2. | Medium |
| B3 | `answers/user_context.py` `project_mapping_rows` (:58) used by `build_overview` (:110) | 6-table join plus outer join to `mapping_evidence`; returns checkpoint text, pillar names, quote, reason and offsets that the overview never shows; chunk text repeated per checkpoint | Add an overview-specific query: `checkpoint_id`, `chunk_id`, `page_number`, `chunk_text`, source title; no `mapping_evidence` join, no pillar join, no checkpoint text columns. Keep the full query for `build_agent_batch`. | Medium |
| B4 | `answers/answer_pipeline.py` `get_or_create_answer` (:129), `_store_proposal` (:239), `common.py` `latest_version_number` (:28) | Per checkpoint: one answer select, one pending-proposal select, one `MAX(version)` select (about 57 reads for 19 checkpoints) | Load all three once with `IN (...)` / `GROUP BY` before the loop and pass dictionaries in. Reuse `user_context.current_answers` (:110). Create missing answers in one flush. | Medium |
| B5 | `services/context_service.py` `list_sources` (:100) | Always outer-joins `context_content`, even with no search text; no limit | Join content only when `query` is set; search titles/file names first and content only if needed; add an optional `limit`/`offset`. | Low |
| B6 | `services/brd_service.py` `get_run` (:957) | Loads full `AgentRun` including `raw_output` / `input_payload` (large `NVARCHAR(MAX)`) to return a status | `options(defer(AgentRun.raw_output), defer(AgentRun.input_payload))`, as `get_brd` already does at :939. | Low |
| B7 | `services/context_chunk_service.py` `chunk_ids_for_content` (:171) via `context_service.get_note` (:236) | Loads every chunk row with text to get a count | `SELECT COUNT(*)` for `get_note`; keep the id list for other callers (check all callers first). | Low |
| B9 | ownership checks: `answers/common.py` `require_owner` (:22), `context_service._require_project` (:359), `brd_service._owned_project` | Separate query per request before the real query | For hot GETs, fold the owner condition into the main query (join `projects`) and raise 404 when no rows and no project. Saves 1 query per request. | Low |
| B12 | `answers/user_context.py` `active_user_checkpoints` (:46), `artifact_readiness.checkpoint_states` (:27), `mapping_payload_service` (:22) | Re-reads the 19 fixed checkpoint rows on every call | In-process cache with a 5-minute expiry and a `clear()` for tests. Reference data changes only by migration. | Low |
| B8 | `services/auth_service.py` | Expired and revoked `refresh_tokens` and used reset tokens are never deleted | Scheduled purge of rows past expiry plus a retention window. | Low |
| B10 | `answers.py` approve route (:proposals/{id}/approve) | One request per approval, each repeating ownership and lookups | Batch approve endpoint, only if "approve all" returns to the UI. Currently unused (`ProposedAnswersDialog` no longer opened). | Low (defer) |

Auth lookup (`dependencies/auth.py:22`): one `SELECT` per request. The code comment explains it is deliberate so a
disabled user loses access immediately. A TTL cache would weaken that. **Not proposed**; revisit only if measurement
shows it matters.

---

## 3. API and application performance

### Requests per page (today, from the code)

| Page | Full overviews fired on load | Source |
|---|---|---|
| Discovery Hub | 3 | `useDiscoveryOverview`, `usePendingProposalCount`, `useDiscoveryProgress` |
| Pillar (User) | 4 | `UserDiscoveryChecklist`, `usePillarDiscovery` (`getDiscoveryOverview`), + the two library hooks |
| Project overview | 3 | `FeaturedDiscoverySection`, + the two library hooks |
| Artifact studio | 3 | `useDiscoveryOverview`, + the two library hooks |

Each overview is 7 + N queries, so a page load runs 21 to 30 queries plus N per overview, before the page's own data.

### Polling

| Poll | Interval | Calls | Proposed |
|---|---|---|---|
| `usePendingProposalCount` | 15 s, always | full overview | summary endpoint; pause when the tab is hidden |
| `useUserDiscovery` | 3 s, while a run is active | full overview | poll summary; fetch the full overview once when `running` turns false or counts change |
| `useLiveSources` | while a source is processing | `GET sources` | keep (bounded by processing); pause when hidden |
| `DraftEditorView` | 10 s, while generating | full draft (`get_brd`) | status-only endpoint (F4); full draft once when done |
| `useSourceSearch` | 250 ms after the last keystroke | `GET sources?query=` | 400 ms debounce, minimum 2 to 3 characters |

### Frontend changes

| ID | Change | Files |
|---|---|---|
| F1 | One shared `useDiscoverySummary(projectId)` hook (replaces `usePendingProposalCount` and `useDiscoveryProgress`); `ContextLibrary` reads badge count and progress from it; `refresh()` after the checklist modal closes | `features/user-discovery/hooks/`, `features/discovery/hooks/useDiscoveryProgress.ts`, `features/context/components/ContextLibrary.tsx`, `lib/api/endpoints.ts`, `features/discovery/components/DiscoveryProgressCard.tsx` (input shape) |
| F2 | In-flight request sharing and a 2 to 3 s cache in `getUserDiscovery`, cleared by `approve`, `submitInput`, `startRun`, `regenerate`; `getDiscoveryOverview` reuses it | `features/user-discovery/services/userDiscoveryService.ts`, `features/discovery/services/discovery.service.ts`, `features/pillar-discovery/hooks/usePillarDiscovery.ts` |
| F3 | `useUserDiscovery` polls the summary while running | `features/user-discovery/hooks/useUserDiscovery.ts` |
| F4 | Status poll for the editor | `features/artifact-studio/components/DraftEditorView.tsx`, `artifact-studio.service.ts` |
| F5 | Search debounce and minimum length | `features/context/hooks/useSourceSearch.ts` |
| F7 | A small `useVisiblePolling` helper used by the interval hooks | new `lib/hooks/useVisiblePolling.ts` (or alongside existing hooks) |

### Caching

- **Server-side Next fetches** already use `cache: "no-store"` for user-specific data and React `cache()` to share one
  `/auth/me` and project call per render. No change.
- **Browser**: F2's short cache only; no long-lived client cache because answers change on approval.
- **Backend**: B12 for fixed reference rows only. No cache for per-user or per-project data.
- **HTTP caching** (`ETag` on the summary): not proposed; revisit if summary polling is still significant after F1.

---

## 4. Prioritization

- **High**: removes a measured or code-verified bottleneck on every project page, or an unindexed hot filter: B1, B2, F1, F2, F3, R1.
- **Medium**: moderate reduction in data or queries on a frequent path: R2, R3, B3, B4, B14, F4.
- **Low**: small gain, or a scalability hedge that is not needed at today's data size: D1-D5, B5-B10, B12, F5, F7, R4-R7.

The table in "Summary table" carries each item's class.

---

## 5. Implementation plan

Each phase is a separate commit so it can be reverted alone.

### Phase 0: Baseline and deliverable (no behaviour change)

1. Add a test helper `backend/tests/query_counter.py` that counts SQL statements with SQLAlchemy's
   `before_cursor_execute` event.
2. Record baselines (see section 6): statements per endpoint, median wall time per endpoint, requests per page load.

### Phase 1: Request-volume reductions (largest value, no schema change)

- Backend: `answer_review.py` (B1), `user_context.py` (B14, summary queries), `api/routes/answers.py` (new
  `GET .../user-discovery/summary`).
- Frontend: F1, F2, F3 files listed above, plus F7.
- Tests: `test_answer_flow.py` (overview payload unchanged; add a query-count assertion); new
  `tests/test_user_discovery_summary.py` (summary equals counts derived from the full overview, ownership 404, auth 401).
- Validation: compare summary against overview counts for several projects; count requests per page in the browser.
- Rollback: revert the commit. The overview endpoint's contract is unchanged, so old and new frontends both work.

### Phase 2: Index migration

- New: `backend/alembic/versions/023_performance_indexes.py`. `upgrade()` creates R1, R2, R3, then drops D1-D7.
  `downgrade()` recreates D1-D7 and drops R1-R3.
- Update: `backend/app/db/models.py` (declare new indexes, remove dropped ones, declare the migration-only ones).
- Validation: run on the dev DB first; compare execution plans for the queries in `DATABASE_INDEX_ANALYSIS.md`
  section 4 before and after; confirm `alembic revision --autogenerate` produces no diff; full test suite.
- Rollback: `alembic downgrade 022_user_checkpoints`.

### Phase 3: Backend batching and narrower reads

- `answer_pipeline.py`, `common.py` (B4); `user_context.py` + `answer_review.py` (B3); `context_service.py` (B5);
  `brd_service.py` (B6); `context_chunk_service.py` (B7).
- Tests: existing `test_answer_flow.py`, `test_context_*`, `test_artifact_studio.py`; add query-count assertions for B4.
- Rollback: revert the commit.

### Phase 4: Optional and conditional

- F4 status endpoint, B9, B12, B8, F5, and R4-R7 only when their trigger appears.

### Cross-cutting risks

- **Behaviour drift**: B1/B3 must return the identical overview payload. Add a golden-payload test before changing it.
- **Summary vs overview mismatch**: the badge count and progress must use the same definitions as today
  (pending = proposals with non-empty text; verified = approved answers over active non-featured checkpoints).
- **Stale cache** (F2, B12): clear on every write path and in tests.
- **Dropped indexes**: if a plan regresses, recreate from `downgrade()`.
- **Shared dev database**: the test suite writes to the same DB as development; use per-project assertions
  (done for `test_answer_flow.py`).

---

## 6. Expected performance improvements

Only counts that follow directly from the code are stated as numbers. **No timing improvements are claimed**; they
must come from the Phase 0 baseline.

| Change | Current bottleneck | Expected improvement | How it is measured | Assumptions / limits |
|---|---|---|---|---|
| B1 | 7 + N queries per overview | 8 queries regardless of N (**countable**) | `query_counter` on `GET user-discovery` with N pending proposals | N up to 19; round trips dominate, so time should fall roughly with query count (**expected, unmeasured**) |
| B2, F1, F3 | Badge/progress/run polling fetch full overviews | Each poll becomes about 5 lightweight queries with no text (**countable**) | statements and response bytes per poll; requests per minute in the browser | Summary must match overview definitions |
| F2 | 3 to 4 overview requests per page load | 1 (**countable** in the Network panel) | requests per page load before/after | Short cache must not hide a just-saved change |
| R1 | Scan of `context_checkpoint_mappings` per batch/delete | Seek by `agent_run_id` (**expected**) | execution plan; logical reads from Query Store or `SET STATISTICS IO` | Invisible at 722 rows; matters with growth |
| R2 | Status counts walk chunks per source | Seek on non-terminal statuses (**expected**) | plan and logical reads for `_chunk_count` | Dev data has 56 % `FAILED`, which limits the gain for the failed count here |
| R3, D1-D7 | Index set is larger than needed | Fewer indexes to maintain (**countable**: -4 net) | index count; writes per insert from `sys.dm_db_index_usage_stats` | Usage stats include test traffic |
| B4 | About 57 reads per 19-checkpoint run | About 3 (**countable**) | `query_counter` around `execute_run` | Run time is still dominated by the agent call |
| B3 | Quote, reason and offsets read but unused | Fewer bytes per row (**expected**) | response/transfer size, `SET STATISTICS IO` | |
| F4 | Full draft every 10 s | Status call every 10 s (**expected**) | statements per poll | |

Measurement protocol (Phase 0, repeat after each phase): (1) statements per endpoint via `query_counter`; (2) median
and p95 wall time over 20 calls per endpoint on the same network; (3) requests per page load from the browser
Network panel; (4) logical reads from Query Store or `SET STATISTICS IO` for R1/R2/R3 queries. Compare with the same data.

---

## 7. Verification (end to end)

1. Backend: `python -m pytest` in `backend/` (184 tests pass today); new summary and query-count tests included.
2. Migration: `alembic upgrade head` then `alembic downgrade 022_user_checkpoints` then `upgrade head` on the dev DB;
   `alembic revision --autogenerate` shows no changes.
3. Frontend: `npx tsc --noEmit` and `npx eslint` in `frontend/`; load Discovery Hub, a pillar page, the overview and the
   studio with the browser Network panel open and count overview/summary requests; open and close the checklist
   modal, approve a proposal, confirm the badge and progress update.
4. Compare before/after numbers from the Phase 0 baseline and record them in the plan document.

## Open items for the implementer

- Confirm no report or script outside `backend/app` reads `agent_runs.batch_id` or `project_checkpoint_answers.status`
  before dropping D4 and D5.
- Decide whether `ProposedAnswersDialog` should be deleted (unused since the checklist modal replaced it); it is
  not part of this plan.
- Frontend lint currently reports 4 errors (`react-hooks/set-state-in-effect`); the new shared hook should be written
  to avoid that pattern.
