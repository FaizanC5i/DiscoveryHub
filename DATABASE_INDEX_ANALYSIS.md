# Database index analysis

Analysis of the `Discoveryhub` Azure SQL database, written 2026-11-30 against migration revision
`022_user_checkpoints`. The analysis itself changed nothing. The index recommendations marked **Implemented** below
were applied afterwards by migration `023_performance_indexes` (see the next section); the tables, row counts and usage
statistics in this document are the snapshot taken **before** that migration.

The schema itself is documented in `DATABASE_TABLES.md`.

## Implementation status

Applied to the development database by `backend/alembic/versions/023_performance_indexes.py`
(revision `023_performance_indexes`, down revision `022_user_checkpoints`). Only indexes changed: no data, columns,
application code or earlier migrations.

| ID | Recommendation | Status | Index (as created) |
|---|---|---|---|
| R1 | `context_checkpoint_mappings (agent_run_id)` | **Implemented** | `ix_context_checkpoint_mappings_agent_run_id` |
| R2 | `context_chunks (mapping_status) INCLUDE (context_content_id)` | **Implemented** | `ix_context_chunks_mapping_status` |
| R3 | `checkpoint_answer_proposals (current_answer_id, status)` | **Implemented** | `ix_checkpoint_answer_proposals_answer_status` |
| D1 | Drop `ix_context_chunks_context_content_id` | **Implemented** | prefix of two other indexes |
| D2 | Drop `ix_proposal_evidence_proposal_id` | **Implemented** | prefix of `uq_proposal_evidence_proposal_mapping` |
| D3 | Drop `ix_checkpoint_answer_evidence_answer_version_id` | **Implemented** | prefix of `uq_checkpoint_answer_evidence_version_chunk` |
| D7 | Drop `ix_checkpoint_answer_proposals_current_answer_id` | **Implemented** | prefix of the new R3 index |
| D4 | Drop `ix_agent_runs_batch_id` | Not done | Based on a code search, not on redundancy. Kept until nothing outside `backend/app` is confirmed not to use it. |
| D5 | Drop `ix_project_checkpoint_answers_status` | Not done | Same reason as D4. |
| D6 | Drop `ix_checkpoint_answer_proposals_status` | Not done | Not a prefix of any index; the call that it is unneeded is a judgement, not a proof. |
| R4, R5, R6 | Optional small indexes | Not done | Low priority; each has a trigger condition (see its section). |
| R7 | Full-text index for source search | Not done | A feature change (`CONTAINS` instead of `LIKE`) that needs query changes, which are outside an indexing-only task. |

Only the four indexes that are strict leading prefixes of another index (same filter) were removed. A prefix index
cannot serve a query the longer index does not already serve, so removing it loses no read path.

**Verification (development database)**
- System catalog: the three new indexes exist with the expected key and include columns; the four dropped ones are gone;
  non-primary-key indexes went from 61 to 60; row counts of all five affected tables are unchanged.
- Execution plans (`SET SHOWPLAN_XML`, no query executed): the R1 filter on `agent_run_id`, the R2 status filter and the
  R3 `(current_answer_id, status)` filter each use their new index.
- `alembic check` reports "No new upgrade operations detected". The seven indexes that earlier migrations created but
  `models.py` did not declare (`ix_agent_runs_agent_id`, `_batch_id`, `_trigger_source_id`, `_project_artifact_id`,
  `ix_artifact_section_proposals_agent_run`, `ix_context_checkpoint_mappings_chunk`, `ix_mapping_evidence_mapping_id`)
  are now declared, so autogenerate no longer proposes to drop them.
- Reversible: `alembic downgrade 022_user_checkpoints` restored the original 61 indexes and `upgrade head` gave 60 again.
- The engine's missing-index report, which listed the R2 index before, is empty after the migration.
- Backend test suite (184 tests) on the new index set: the first full run lost its network connection to Azure SQL
  part-way (all 26 failures and errors were `unreachable host` / `connection forcibly closed`, none were query or
  index errors). The four affected test files were rerun once the connection was back: 37 passed. The other 159 tests
  had passed in that same run, so every test passed on the new indexes, but not in one uninterrupted run.

## How this was done

- **Live catalog.** Tables, columns, keys, indexes (with include columns and filters), check constraints and row
  counts were read from the system views of the live database with `SELECT` statements only.
- **Code review.** Every SQLAlchemy statement in `backend/app` (about 190 across 18 files) was read to find the
  filters, joins, sort orders and call patterns. Line references below point at those statements.
- **Engine feedback.** `sys.dm_db_index_usage_stats` (how each index was used) and `sys.dm_db_missing_index_*`
  (what the optimizer asked for).
- **Frontend.** The hooks that call the database-heavy endpoints, to see how often they run.

### Limits of the evidence

Read these before acting on any number below.

1. **The database is small.** The largest tables are `context_checkpoint_mappings` (722 rows), `context_chunks` (721),
   `artifact_section_proposals` (461) and `refresh_tokens` (370). At this size every plan runs in well under a
   millisecond whatever the indexes are. The recommendations are about what happens as projects, uploads and agent
   runs accumulate, not about a slowdown measured today.
2. **Usage statistics are skewed.** They only cover the time since the engine last restarted, and the automated test
   suite writes to this same database. Many identical counts (for example 139 on several indexes) come from test runs
   that create and delete a project. Treat the statistics as supporting evidence, never as the only reason to add or
   drop an index.
3. **The data mix is not production-like.** 404 of the 721 chunks are `FAILED` (agent calls failed during development),
   which makes the `mapping_status` column far less selective than it would be in normal use.
4. **No plan or Query Store data.** Index choices were judged from the queries and the schema, not from captured
   execution plans or timings.
5. **Round trips dominate.** `backend/app/db/session.py` documents about 0.25 s per round trip from a developer PC to
   Azure SQL. For most endpoints the number of queries matters more than the cost of any single query, so
   section 5 (query structure) can matter more than section 1 (indexes).

## Summary

| # | Finding | Type | Priority |
|---|---|---|---|
| R1 | No index on `context_checkpoint_mappings.agent_run_id`; queried after every mapping batch and probed on every run delete | New index | **High** |
| Q1 | The User Discovery overview runs one query per pending proposal (N+1), up to 19 extra queries, and is polled every 15 s | Query structure | **High** |
| R2 | The optimizer asked for `context_chunks(mapping_status) INCLUDE (context_content_id)` (260 seeks, 37.7 % impact) | New index | Medium |
| R3 | Replace two single-column indexes on `checkpoint_answer_proposals` with one `(current_answer_id, status)` index | Consolidation | Medium |
| R7 | Source search uses `LIKE '%text%'` over `NVARCHAR(MAX)` text; no B-tree index can help | Full-text index | Medium |
| Q2 | Project mapping read loads the chunk text and evidence quote once per mapping, repeating large text | Query structure | Medium |
| R4, R5, R6 | Small gaps: run to section FK, live-source list, project list sort order | New / changed index | Low |
| D1 to D7 | Seven existing indexes are redundant or unused by any query | Drop candidates | Low risk, Low gain |

---

## 1. Complete indexing recommendations

Each recommendation lists the table, key columns, type, the feature that benefits, why, the expected gain, the
trade-offs and a priority. Storage figures are estimates: about 25 bytes per row for a two-column key plus the
clustered key.

### R1. `context_checkpoint_mappings (agent_run_id)`  . Priority: High . **Implemented (023)**

- **Type:** non-clustered, single column, non-unique, not filtered. Optionally `INCLUDE (context_chunk_id, checkpoint_id)`.
- **Benefits:**
  - `pillar_dispatch_service.py:263`: after each mapping batch the dispatcher reads "active mappings this run created"
    with `WHERE agent_run_id = ? AND is_active = 1`, joined to chunks, content, sources, checkpoints and evidence.
  - Foreign key `fk_mappings_agent_run_id` (no cascade): whenever an `agent_runs` row is deleted (the project delete
    cascades through `agent_runs`), SQL Server must find child mappings by `agent_run_id`.
- **Why:** it is the only foreign key on this table that is read by a filter and has no index leading with it. The
  other keys are covered: `project_id` by three indexes, `context_chunk_id` by migration 020. Index usage shows the
  clustered primary key of this table scanned 284 times with 161 lookups, which is what a filter with no index looks like.
- **Expected improvement:** a clustered-index scan of the whole table per batch becomes a seek on the few dozen rows
  of that batch. At today's 722 rows the saving is microseconds. The scan is linear in the table, so at about 70
  bytes a row, 70 000 mappings means reading roughly 5 MB per dispatch and per run deleted.
- **Trade-offs:** one more index on the busiest write table (every mapping insert and deactivation touches it);
  about 18 KB today. Leaving out the `INCLUDE` keeps writes cheaper; adding it saves a key lookup per row.

### R2. `context_chunks (mapping_status) INCLUDE (context_content_id)`  . Priority: Medium . **Implemented (023)**

- **Type:** non-clustered, single key column with one included column, not filtered.
- **Benefits:**
  - `user_context.py:131` (`_chunk_count`): pending and failed chunk counts for a project, run twice on every User
    Discovery overview. The overview is polled (see Q1).
  - `context_service.py:196` (`sources_still_mapping`): chunks of given sources still `PENDING` or `IN_PROGRESS`.
- **Why:** the engine's own missing-index report asks for exactly this (260 seeks, average impact 37.7 %, no scans).
  The existing `(context_content_id, mapping_status)` index cannot be searched by status alone.
- **Expected improvement:** counting non-terminal chunks goes from walking chunks per source to a seek on a handful
  of rows, because in normal use most chunks are `MAPPED` or `NO_MATCH`. In this development database `FAILED` is 56 % of
  chunks, so the failed count will not improve here; the pending count will.
- **Trade-offs:** every chunk moves through up to three status changes, each one rewriting an index entry. Chunks are
  written in modest volumes (hundreds per document), so this is cheap. About 20 KB today.
- **Do not make it a filtered index.** Queries pass the statuses as bound parameters, and SQL Server does not use a
  filtered index when the predicate is a parameter (see section 7).

### R3. `checkpoint_answer_proposals (current_answer_id, status)`, replacing two indexes  . Priority: Medium . **Implemented (023), but only `current_answer_id` was dropped; the `status` index (D6) was kept**

- **Type:** non-clustered composite, two columns. Create it, then drop `ix_checkpoint_answer_proposals_current_answer_id`
  and `ix_checkpoint_answer_proposals_status` (D6, D7). Net index count goes down by one.
- **Benefits:**
  - `answer_review.py:146` (`_pending_proposals`): all pending proposals of a project.
  - `answer_pipeline.py:246` (`_store_proposal`): the previous pending proposal of one answer, once per checkpoint per run.
  - `artifact_readiness.py:50`: checkpoints with a pending proposal.
- **Why:** these all filter `status = 'PENDING'` as a bound parameter. The filtered unique index
  `ux_checkpoint_answer_proposals_one_pending` has the right predicate but cannot be chosen for a parameterised
  query, and it shows zero seeks. `status` alone has three values and is never the only predicate.
- **Expected improvement:** modest. The table has 154 rows and the engine currently scans the clustered key (424 scans)
  rather than use any of the three indexes. The gain arrives as the table grows; the main result is a smaller,
  better-shaped index set.
- **Trade-offs:** none beyond a short index rebuild. The unique filtered index stays; it enforces "one pending proposal".

### R4. `agent_runs (project_artifact_section_id) WHERE project_artifact_section_id IS NOT NULL`  . Priority: Low

- **Type:** non-clustered, filtered on `IS NOT NULL` (safe: the predicate has no parameter).
- **Benefits:** foreign key support when `project_artifact_sections` rows are deleted (the project delete cascades to them).
  No application query filters `agent_runs` by this column.
- **Why / improvement:** avoids a scan of `agent_runs` (130 rows, growing with every BRD or PRD run) per deleted
  section during a project delete. Project deletes are rare.
- **Trade-offs:** one more index on a table that is updated on every run; skip it if project deletion stays rare.

### R5. `context_sources (project_id, created_at) INCLUDE (title) WHERE deleted_at IS NULL`  . Priority: Low

- **Type:** non-clustered, filtered, with one included column.
- **Benefits:** `artifact_studio_service.py:475` (source titles for a project) becomes a covering seek. The
  count in `artifact_readiness.py:114` and the list in `context_service.py:111` also use only live rows.
- **Why:** every read excludes soft-deleted rows, so a filtered index holds only the rows that are read.
- **Expected improvement:** small. Per project the document count is in the tens. The list query returns whole rows
  (including `blob_path`), so it will not be covered.
- **Trade-offs:** a second index with the same leading columns as `ix_context_sources_project_id_created_at`, which
  is still needed for the project cascade. Only worthwhile if sources per project grow into the hundreds.

### R6. `projects (owner_id, updated_at DESC, id DESC)`, replacing `ix_projects_owner_id_created_at`  . Priority: Low

- **Type:** non-clustered composite, descending sort keys.
- **Benefits:** `project_service.py:44`, the dashboard list: `WHERE owner_id = ? ORDER BY updated_at DESC, id DESC LIMIT n`.
- **Why:** the existing index orders by `created_at` (and the model comment says so), but the query orders by
  `updated_at`, so the engine seeks the owner and then sorts. Nothing orders projects by `created_at`.
- **Expected improvement:** removes a sort of one user's projects. Negligible at tens of projects per owner.
- **Trade-offs:** every project edit changes `updated_at`, so the index entry moves on each edit. Projects are
  edited rarely. Keep the old index instead if a "created" sort is planned.

### R7. Full-text index on `context_content (content_text)`  . Priority: Medium (when documents grow)

- **Type:** full-text index keyed on the primary key `pk_context_content`. This is a different feature from a B-tree
  index and needs a catalog and a change of the query from `LIKE` to `CONTAINS`.
- **Benefits:** `context_service.py:111`, the source search box: `title LIKE %x% OR original_filename LIKE %x% OR content_text LIKE %x%`.
- **Why:** a leading wildcard cannot use any B-tree index, so each search reads the full text of every document in
  the project. `content_text` is `NVARCHAR(MAX)` and averages about 36 KB, so a project with 100 documents is about
  3.6 MB read per search. The frontend sends a search 250 ms after the last keystroke
  (`useSourceSearch.ts`), over the remote connection.
- **Expected improvement:** a word search becomes an index look-up instead of a text scan. Today (31 documents in
  total) it is not noticeable.
- **Trade-offs:** `CONTAINS` matches words and prefixes, not arbitrary substrings, so search behaviour changes.
  Full-text maintenance has a small delay before new documents are searchable. Cheaper options that need no index:
  search titles and file names first, require three characters before searching, or raise the debounce.

### Considered and not recommended

| Candidate | Reason |
|---|---|
| Indexes on `created_by`, `approved_by`, `answered_by`, `reviewed_by` | Only help when a user is deleted. The application never deletes users. |
| Indexes on `pillar_id`, `artifact_type_id`, `agent_id`, `checkpoint_id` of reference tables | The reference tables hold 2 to 19 rows and are never deleted; every query reaches them by primary key. |
| `context_checkpoint_mappings (checkpoint_id)` | Mappings are always read together with `project_id`, which `ix_mappings_project_id_checkpoint_active` covers. |
| Index on `project_checkpoint_answers (approved_at)` | Answers are read per project (at most 19 rows); the unique `(project_id, checkpoint_id)` index already finds them. |
| `refresh_tokens (expires_at)` | Only useful for a purge job that does not exist yet (see section 5, B8). |
| Index on `artifact_sections (artifact_type_id, is_active, sort_order)` | 39 rows. The unique `(artifact_type_id, section_key)` index already seeks the type. |

---

## 2. Existing index analysis

*The table below is the snapshot taken before migration 023, so it still lists the four dropped indexes.*

The database has 30 clustered primary keys and 61 other indexes. The table below covers the 61 others. The counts
come from `sys.dm_db_index_usage_stats` and are subject to the limits above (short window, test traffic). "Updates" is
how many times the index had to be maintained by a write.

| Table | Index | Key columns (include / filter) | Seeks | Scans | Lookups | Updates | Verdict |
|---|---|---|---|---|---|---|---|
| `agent_run_checkpoints` | `uq_agent_run_checkpoints_run_checkpoint` | agent_run_id, checkpoint_id | 142 | 0 | 0 | 156 | Keep. Enforces a uniqueness rule and serves look-ups. |
| `agent_run_checkpoints` | `ix_agent_run_checkpoints_checkpoint_id` | checkpoint_id | 0 | 0 | 0 | 156 | FK to fixed reference data that is never deleted. Low value; keep unless write cost matters. |
| `agent_run_chunks` | `uq_agent_run_chunks_run_chunk` | agent_run_id, context_chunk_id | 142 | 0 | 0 | 142 | Keep. Enforces a uniqueness rule and serves look-ups. |
| `agent_run_chunks` | `ix_agent_run_chunks_context_chunk_id` | context_chunk_id | 21 | 118 | 0 | 142 | FK support. Table is empty and unused by code. |
| `agent_run_chunks` | `ix_agent_run_chunks_mapping_id` | mapping_id **where** `([mapping_id] IS NOT NULL)` | 139 | 0 | 0 | 142 | FK support. Table is empty and unused by code. |
| `agent_runs` | `ix_agent_runs_project_id_status` | project_id, status | 12 | 0 | 0 | 250 | Keep. Serves the project cascade and per-project run look-ups. |
| `agent_runs` | `ix_agent_runs_agent_id` | agent_id | 3 | 0 | 0 | 213 | FK to `agents` (never deleted). Low value. |
| `agent_runs` | `ix_agent_runs_batch_id` | batch_id | 0 | 0 | 0 | 213 | **Unused by code.** No query filters on `batch_id` (verified by search). Drop candidate (D4). |
| `agent_runs` | `ix_agent_runs_trigger_source_id` | trigger_source_id **where** `([trigger_source_id] IS NOT NULL)` | 139 | 0 | 0 | 213 | FK to `context_sources` (soft-deleted only) and the column is never written. Low value. |
| `agent_runs` | `ix_agent_runs_project_artifact_id` | project_artifact_id **where** `([project_artifact_id] IS NOT NULL)` | 181 | 0 | 0 | 213 | Keep. Hot: latest run, running check and generate payload for a BRD or PRD. |
| `agent_runs` | `ux_agent_runs_one_running_artifact` | project_artifact_id **where** `([status]='running' AND [project_artifact_id] IS NOT NULL)` | 0 | 0 | 0 | 250 | Keep. Enforces a uniqueness rule and serves look-ups. |
| `agents` | `uq_agents_agent_code` | agent_code | 79 | 0 | 0 | 9 | Keep. Enforces a uniqueness rule and serves look-ups. |
| `agents` | `ux_agents_pillar_id` | pillar_id **where** `([pillar_id] IS NOT NULL)` | 0 | 0 | 0 | 9 | Keep. Enforces a uniqueness rule and serves look-ups. |
| `artifact_section_checkpoints` | `uq_artifact_section_checkpoints` | artifact_section_id, checkpoint_id | 0 | 19 | 0 | 0 | Keep. Enforces a uniqueness rule and serves look-ups. |
| `artifact_section_checkpoints` | `ix_artifact_section_checkpoints_checkpoint_id` | checkpoint_id | – | – | – | – | FK to fixed reference data. Table is empty. Low value. |
| `artifact_section_clarifications` | `ix_artifact_section_clarifications_section_id` | project_artifact_section_id | 0 | 139 | 0 | 139 | Keep. Clarifications per section. |
| `artifact_section_proposals` | `ix_artifact_section_proposals_section_status` | project_artifact_section_id, status | 195 | 18 | 0 | 193 | Keep. Open and pending proposals per section. |
| `artifact_section_proposals` | `ix_artifact_section_proposals_agent_run` | agent_run_id | 139 | 0 | 0 | 193 | Keep. Added by migration 020; FK support when runs are deleted. |
| `artifact_sections` | `uq_artifact_sections_type_key` | artifact_type_id, section_key | – | – | – | – | Keep. Enforces a uniqueness rule and serves look-ups. |
| `artifact_type_pillars` | `uq_artifact_type_pillars` | artifact_type_id, pillar_id | 23 | 7 | 0 | 0 | Keep. Enforces a uniqueness rule and serves look-ups. |
| `artifact_types` | `uq_artifact_types_code` | code | 44 | 0 | 0 | 0 | Keep. Enforces a uniqueness rule and serves look-ups. |
| `checkpoint_answer_evidence` | `uq_checkpoint_answer_evidence_version_chunk` | answer_version_id, context_chunk_id | 0 | 0 | 0 | 153 | Keep. Enforces a uniqueness rule and serves look-ups. |
| `checkpoint_answer_evidence` | `ix_checkpoint_answer_evidence_checkpoint_answer_id` | checkpoint_answer_id | 139 | 0 | 0 | 153 | Keep. FK support (no cascade on this key). |
| `checkpoint_answer_evidence` | `ix_checkpoint_answer_evidence_answer_version_id` | answer_version_id | 0 | 139 | 0 | 153 | **Redundant.** Leading prefix of `uq_checkpoint_answer_evidence_version_chunk`. Drop candidate (D3). |
| `checkpoint_answer_evidence` | `ix_checkpoint_answer_evidence_context_chunk_id` | context_chunk_id | 21 | 118 | 0 | 153 | Keep. FK support for chunk deletes. |
| `checkpoint_answer_proposals` | `ix_checkpoint_answer_proposals_current_answer_id` | current_answer_id | 0 | 0 | 0 | 153 | Replace with R3, which has the same leading column plus `status` (D7). |
| `checkpoint_answer_proposals` | `ix_checkpoint_answer_proposals_agent_run_id` | agent_run_id | 139 | 0 | 0 | 153 | Keep. FK support when runs are deleted. |
| `checkpoint_answer_proposals` | `ix_checkpoint_answer_proposals_status` | status | 0 | 0 | 0 | 167 | **Low selectivity** (3 values) and never the only predicate. Replace with R3 (D6). |
| `checkpoint_answer_proposals` | `ix_checkpoint_answer_proposals_superseded_by_proposal_id` | superseded_by_proposal_id **where** `([superseded_by_proposal_id] IS NOT NULL)` | 139 | 0 | 0 | 153 | Keep (small, filtered). Self-reference FK support. |
| `checkpoint_answer_proposals` | `ux_checkpoint_answer_proposals_one_pending` | current_answer_id **where** `([status]='PENDING')` | 0 | 0 | 0 | 167 | Keep. Enforces a uniqueness rule and serves look-ups. |
| `checkpoint_answer_versions` | `uq_checkpoint_answer_versions_answer_version` | checkpoint_answer_id, version_number | 29 | 138 | 0 | 153 | Keep. Enforces a uniqueness rule and serves look-ups. |
| `checkpoint_answer_versions` | `ix_checkpoint_answer_versions_proposal_id` | proposal_id | 0 | 139 | 0 | 153 | Keep. FK support. |
| `checkpoint_answer_versions` | `ix_checkpoint_answer_versions_created_by` | created_by | 130 | 0 | 0 | 153 | FK to `users` (users are never deleted by the app). Low value. |
| `context_checkpoint_mappings` | `uq_mappings_active_project_chunk_checkpoint` | project_id, context_chunk_id, checkpoint_id **where** `([is_active]=(1))` | 100 | 0 | 0 | 176 | Keep. Enforces a uniqueness rule and serves look-ups. |
| `context_checkpoint_mappings` | `ix_mappings_project_id_chunk` | project_id, context_chunk_id | 6 | 0 | 0 | 174 | Keep. Its leading `project_id` serves the project cascade for inactive rows too, which the filtered indexes cannot. |
| `context_checkpoint_mappings` | `ix_mappings_project_id_checkpoint_active` | project_id, checkpoint_id **where** `([is_active]=(1))` | 146 | 0 | 0 | 176 | Keep. Serves the per-project mapping reads (`is_active = 1`). |
| `context_checkpoint_mappings` | `ix_context_checkpoint_mappings_chunk` | context_chunk_id | 30 | 118 | 0 | 174 | Keep. Added by migration 020 for chunk look-ups and the active-pairs check. |
| `context_chunks` | `uq_context_chunks_content_number` | context_content_id, chunk_number | 242 | 0 | 0 | 302 | Keep. Enforces a uniqueness rule and serves look-ups. |
| `context_chunks` | `ix_context_chunks_context_content_id` | context_content_id | 2 | 0 | 0 | 302 | **Redundant.** Leading prefix of `uq_context_chunks_content_number` and `ix_context_chunks_content_mapping_status`. Drop candidate (D1). |
| `context_chunks` | `ix_context_chunks_content_mapping_status` | context_content_id, mapping_status | 328 | 260 | 0 | 366 | Keep. Serves claiming chunks and the still-mapping check. |
| `context_content` | `uq_context_content_source_id` | context_source_id | 467 | 0 | 0 | 244 | Keep. Enforces a uniqueness rule and serves look-ups. |
| `context_sources` | `ix_context_sources_project_id_created_at` | project_id, created_at | 180 | 0 | 0 | 246 | Keep. Serves the source list, counts and titles; also the project cascade. |
| `discovery_checkpoints` | `uq_discovery_checkpoints_code` | code | 19 | 1 | 0 | 0 | Keep. Enforces a uniqueness rule and serves look-ups. |
| `discovery_pillars` | `uq_discovery_pillars_code` | code | – | – | – | – | Keep. Enforces a uniqueness rule and serves look-ups. |
| `mapping_evidence` | `ix_mapping_evidence_mapping_id` | mapping_id **incl.** evidence_quote, reason, evidence_start_char, evidence_end_char | 256 | 133 | 0 | 141 | Keep. Covering index added by migration 020 (`INCLUDE` the evidence columns). |
| `password_reset_tokens` | `uq_password_reset_tokens_token_hash` | token_hash | 0 | 0 | 0 | 130 | Keep. Enforces a uniqueness rule and serves look-ups. |
| `password_reset_tokens` | `ix_password_reset_tokens_user_id` | user_id | 130 | 0 | 0 | 130 | Keep. Retire-old-links update. |
| `project_artifact_sections` | `uq_project_artifact_sections_artifact_section` | project_artifact_id, artifact_section_id | 141 | 0 | 0 | 141 | Keep. Enforces a uniqueness rule and serves look-ups. |
| `project_artifact_versions` | `uq_project_artifact_versions` | project_artifact_id, version_number | 158 | 0 | 0 | 139 | Keep. Enforces a uniqueness rule and serves look-ups. |
| `project_artifacts` | `uq_project_artifacts_project_type` | project_id, artifact_type_id | 160 | 0 | 0 | 141 | Keep. Enforces a uniqueness rule and serves look-ups. |
| `project_checkpoint_answers` | `uq_project_checkpoint_answers_project_checkpoint` | project_id, checkpoint_id | 196 | 0 | 0 | 153 | Keep. Enforces a uniqueness rule and serves look-ups. |
| `project_checkpoint_answers` | `ix_project_checkpoint_answers_checkpoint_id` | checkpoint_id | 0 | 0 | 0 | 153 | FK to fixed reference data that is never deleted. Low value; keep unless write cost matters. |
| `project_checkpoint_answers` | `ix_project_checkpoint_answers_status` | status | 0 | 0 | 0 | 181 | **Unused by code.** No query filters on answer `status` alone. Drop candidate (D5). |
| `projects` | `ix_projects_owner_id_created_at` | owner_id, created_at | 130 | 0 | 0 | 257 | Keep, but **misaligned**: the list query orders by `updated_at`, not `created_at` (R6). |
| `proposal_evidence` | `uq_proposal_evidence_proposal_mapping` | proposal_id, mapping_id | 0 | 0 | 0 | 153 | Keep. Enforces a uniqueness rule and serves look-ups. |
| `proposal_evidence` | `ix_proposal_evidence_proposal_id` | proposal_id | 0 | 139 | 0 | 153 | **Redundant.** Leading prefix of `uq_proposal_evidence_proposal_mapping`. Drop candidate (D2). |
| `proposal_evidence` | `ix_proposal_evidence_context_chunk_id` | context_chunk_id | 21 | 118 | 0 | 153 | Keep. FK support for chunk deletes. |
| `proposal_evidence` | `ix_proposal_evidence_mapping_id` | mapping_id | 139 | 0 | 0 | 153 | Keep. FK support for mapping deletes. |
| `refresh_tokens` | `uq_refresh_tokens_token_hash` | token_hash | 4 | 0 | 0 | 267 | Keep. Enforces a uniqueness rule and serves look-ups. |
| `refresh_tokens` | `ix_refresh_tokens_user_id` | user_id | 130 | 0 | 0 | 267 | Keep. Revoke-all-sessions update. |
| `users` | `uq_users_email` | email | 135 | 0 | 0 | 261 | Keep. Enforces a uniqueness rule and serves look-ups. |

### Redundant or duplicate indexes

*Status: D1, D2, D3 and D7 were dropped by migration 023. D4, D5 and D6 were not.*

An index is redundant when its key is a leading prefix of another index on the same table with the same filter.
The engine can use the longer index for any query the shorter one would serve, so the shorter one only adds write cost.

| ID | Index | Covered by | Why it is safe to drop |
|---|---|---|---|
| D1 | `ix_context_chunks_context_content_id` | `uq_context_chunks_content_number`, `ix_context_chunks_content_mapping_status` | Two other indexes lead with `context_content_id`. The table is written for every chunk (302 maintenance operations, 2 seeks). |
| D2 | `ix_proposal_evidence_proposal_id` | `uq_proposal_evidence_proposal_mapping` | Same leading column. |
| D3 | `ix_checkpoint_answer_evidence_answer_version_id` | `uq_checkpoint_answer_evidence_version_chunk` | Same leading column. |
| D4 | `ix_agent_runs_batch_id` | (none needed) | No query filters on `batch_id`; it is only written and read back with the run. 213 updates, 0 reads. |
| D5 | `ix_project_checkpoint_answers_status` | (none needed) | No query filters answers by `status` alone. 181 updates, 0 reads. |
| D6 | `ix_checkpoint_answer_proposals_status` | R3 | Three distinct values, never the only predicate. |
| D7 | `ix_checkpoint_answer_proposals_current_answer_id` | R3 | R3 has the same leading column. |

D1 to D3 are safe by construction. D4 and D5 rest on a search of the code, so re-check for reports or scripts outside
`backend/app` before dropping. D6 and D7 go together with R3.

### Index definitions that do not match the models

`backend/app/db/models.py` does not declare `ix_agent_runs_agent_id`, `ix_agent_runs_batch_id`,
`ix_agent_runs_trigger_source_id`, `ix_agent_runs_project_artifact_id`, `ix_mapping_evidence_mapping_id`,
`ix_context_checkpoint_mappings_chunk` or `ix_artifact_section_proposals_agent_run`; they exist only in migrations.
`alembic revision --autogenerate` would propose to drop them. Declare them in the models when the next index
migration is written.

---

## 3. High-priority tables and columns

Ranked by how often the table is read on a user-facing path, how fast it grows, and how large its rows are.

| Rank | Table | Rows today | Growth driver | Hot columns | Index status |
|---|---|---|---|---|---|
| 1 | `context_checkpoint_mappings` | 722 | One row per chunk and checkpoint match, every upload | `project_id`, `is_active`, `context_chunk_id`, `checkpoint_id`, **`agent_run_id`** | Gap on `agent_run_id` (R1) |
| 2 | `context_chunks` | 721 | Many chunks per document | `context_content_id`, **`mapping_status`**, `chunk_text` (LOB) | Gap on `mapping_status` (R2); one redundant index (D1) |
| 3 | `checkpoint_answer_proposals` | 154 | One per checkpoint per agent run | `current_answer_id`, `status`, `proposed_answer` (LOB) | Reshape (R3) |
| 4 | `artifact_section_proposals` | 461 | One or more per section per BRD or PRD run | `project_artifact_section_id`, `status`, `agent_run_id` | Covered |
| 5 | `context_content` | 31 | One per document, about 36 KB each | `context_source_id`, **`content_text`** (LOB) | Search cannot use a B-tree (R7) |
| 6 | `agent_runs` | 130 | One per mapping batch, answer run, BRD or PRD run | `project_artifact_id`, `project_id`, `status`; `raw_output`, `input_payload` (LOB) | Covered for hot paths; loads large text unnecessarily (B6) |
| 7 | `refresh_tokens` | 370 | One per login and per refresh, never purged | `token_hash`, `user_id` | Covered; no retention (B8) |
| 8 | `project_checkpoint_answers` | 118 | One per project and checkpoint | `project_id`, `checkpoint_id`, `approved_at`, `current_answer` (LOB) | Covered |

---

## 4. Query to index mapping

"Access path" is the index the engine can use today. **GAP** marks a filter with no supporting index. **Scan by design**
marks a read of a whole small table or a case no index can help.

| Feature | Query (file:line) | Predicate and order | Access path | Status |
|---|---|---|---|---|
| Sign in | `auth_service.py:73` | `users.email = ?` | `uq_users_email` | OK |
| Refresh, logout | `auth_service.py:198`, `:248` | `refresh_tokens.token_hash = ?` | `uq_refresh_tokens_token_hash` | OK |
| Revoke all sessions | `auth_service.py:211`, `:331` | `user_id = ? AND revoked_at IS NULL` | `ix_refresh_tokens_user_id` | OK |
| Password reset | `auth_service.py:283`, `:316` | `user_id`; `token_hash` | `ix_password_reset_tokens_user_id`, `uq_..._token_hash` | OK |
| Project list | `project_service.py:44` | `owner_id = ? ORDER BY updated_at DESC, id DESC` | `ix_projects_owner_id_created_at` then sort | Misaligned (R6) |
| Project open, ownership checks | `project_service.py:61`, `context_service.py:360`, `common.py:23` | `id = ? AND owner_id = ?` | `pk_projects` | OK |
| Project delete | `project_service.py:148` | cascade through all child tables | `project_id` indexes; see R1, R4 | Partial |
| Source list and search | `context_service.py:111` | `project_id = ? AND deleted_at IS NULL ORDER BY created_at DESC, id DESC`; search: `LIKE '%x%'` on three columns | `ix_context_sources_project_id_created_at`; search: none possible | OK / R7 |
| Source ownership | `context_service.py:324` | `id = ? AND project_id = ? AND deleted_at IS NULL` | `pk_context_sources` | OK |
| Still-mapping check | `context_service.py:196` | `source_id IN (...)`, chunks `mapping_status IN ('PENDING','IN_PROGRESS')` | `uq_context_content_source_id`, `ix_context_chunks_content_mapping_status` | OK |
| Note edit or delete | `context_service.py:343` | mappings by `context_chunk_id IN (chunks of content)`, `is_active = 1` | `ix_context_chunks_context_content_id` (or the unique), `ix_context_checkpoint_mappings_chunk` | OK |
| Chunk list for a document | `context_chunk_service.py:154` | `context_content_id = ? ORDER BY chunk_number` | `uq_context_chunks_content_number` | OK |
| Content ownership | `context_chunk_service.py:141` | content, source, project joined by primary key, `owner_id = ?` | primary keys | OK |
| Mapping job: claim chunks | `chunk_mapping_service.py:207`, `:229` | `context_content_id = ? AND mapping_status IN (...) ORDER BY chunk_number`; `id IN (...)` | `ix_context_chunks_content_mapping_status`, `pk_context_chunks` | OK |
| Mapping job: active pairs | `chunk_mapping_service.py:316` | `context_chunk_id IN (...) AND is_active = 1` | `ix_context_checkpoint_mappings_chunk` | OK (migration 020) |
| Mapping job: save | `chunk_mapping_service.py:326` | insert mappings and evidence; update chunks by `id IN (...)` | primary key | OK |
| Mapping list API | `mapping_query_service.py:50` | `project_id = ? AND is_active = 1`, 4 joins | `ix_mappings_project_id_checkpoint_active` | OK |
| Evidence for mappings | (join in the three mapping queries) | `mapping_evidence.mapping_id = ?` | `ix_mapping_evidence_mapping_id` (covering) | OK (migration 020) |
| **Dispatch a run's mappings** | `pillar_dispatch_service.py:263` | `agent_run_id = ? AND is_active = 1`, 6 joins | **none** | **GAP (R1)** |
| User checkpoints | `user_context.py:51` | `pillar.code = 'USER' AND is_active = 1` | `uq_discovery_pillars_code`, 19-row scan | Scan by design |
| User mapping evidence | `user_context.py:61` | `project_id = ? AND is_active = 1 AND source.deleted_at IS NULL`, 6 joins, 4 sort keys | `ix_mappings_project_id_checkpoint_active` | OK; heavy output (Q2) |
| Current answers | `user_context.py:114` | `project_id = ? AND checkpoint_id IN (...)` | `uq_project_checkpoint_answers_project_checkpoint` | OK |
| Pending and failed chunk counts | `user_context.py:131` | project, sources, content, chunks `mapping_status IN (...)` | `ix_context_sources_project_id_created_at`, `uq_context_content_source_id`, `ix_context_chunks_content_mapping_status` | OK; R2 improves |
| Pending proposals | `answer_review.py:146` | `project_id = ?`, `status = 'PENDING'` | answer unique index, then clustered scan of proposals | Weak (R3) |
| **Proposal evidence** | `answer_review.py:159` | `proposal_id = ?`, 3 joins, **once per proposal** | `uq_proposal_evidence_proposal_mapping` | OK per call; **N+1 (Q1)** |
| Approve a proposal | `answer_review.py:50`, `:68`, `:96`, `common.py:29` | proposal by id, answer by id, `max(version_number)` | primary keys, `uq_checkpoint_answer_versions_answer_version` | OK |
| Store a proposal | `answer_pipeline.py:130`, `:246` | answer by `(project_id, checkpoint_id)`; pending by `(current_answer_id, 'PENDING')`; once per checkpoint | unique index; R3 | OK / N+1 (Q3) |
| Artifact lookup | `brd_service.py:168` | `project_id = ? AND artifact_type_id = ?` | `uq_project_artifacts_project_type` | OK |
| Artifact sections | `brd_service.py:203`, `:187` | `project_artifact_id = ?` joined to the template, `ORDER BY sort_order` | `uq_project_artifact_sections_artifact_section` | OK |
| Approved answers for a draft | `brd_service.py:253`, `:290`, `:692` | `project_id = ?`, `approved_at IS NOT NULL`, `pillar_id IN (...)` | unique `(project_id, checkpoint_id)` | OK |
| Latest generate payload | `brd_service.py:316` | `project_artifact_id = ? AND run_type = ? AND status = ? ORDER BY id DESC` | `ix_agent_runs_project_artifact_id` | OK |
| Open proposals per section | `brd_service.py:356`, `:913` | `project_artifact_section_id IN (...) AND status IN (...)` | `ix_artifact_section_proposals_section_status` | OK |
| Clarifications | `brd_service.py:370`, `:924` | `project_artifact_section_id IN (...) ORDER BY id` | `ix_artifact_section_clarifications_section_id` | OK |
| Run in progress | `brd_service.py:473`, `:517` | `project_artifact_id = ? AND status = 'running'` (and a start-time cut-off) | `ix_agent_runs_project_artifact_id` | OK |
| Latest run of an artifact | `brd_service.py:938` | `project_artifact_id = ? ORDER BY id DESC` | `ix_agent_runs_project_artifact_id` | OK |
| Run status | `brd_service.py:958` | `id = ? AND project_id = ?` | `pk_agent_runs` | OK; loads LOBs (B6) |
| Artifact versions | `brd_service.py:1056`, `:1106`, `:1131` | `project_artifact_id = ? AND version_number ...` | `uq_project_artifact_versions` | OK |
| Readiness | `artifact_readiness.py:28`, `:40`, `:50` | checkpoints (scan), answers by `project_id`, pending join | unique index, R3 | OK |
| Artifact catalog | `artifact_studio_service.py:105` | `project_id = ? AND status <> 'NOT_STARTED'` | `uq_project_artifacts_project_type` | OK |
| Source titles | `artifact_studio_service.py:475` | `project_id = ? AND deleted_at IS NULL ORDER BY created_at` | `ix_context_sources_project_id_created_at` | OK; R5 makes covering |

---

## 5. Potential performance bottlenecks

Items marked **N+1** run a query inside a loop. Items marked **structure** are about how the query is built, and an
index alone will not fix them.

**Q1 (N+1, High). User Discovery overview.** One request (`api/routes/answers.py:40`) runs an ownership check and six
queries in `build_overview`, then one `_proposal_view` query per pending proposal (`answer_review.py:159`). With all 19
checkpoints pending that is 26 queries; at the documented ~0.25 s per round trip that is several seconds. The proposal evidence can be fetched in one
query with `proposal_id IN (...)`, which brings the total to 8. This is the same endpoint the frontend calls from
three places:
- `usePendingProposalCount` polls the whole overview **every 15 s** on every project page, only to count pending proposals.
- `useUserDiscovery` polls it **every 3 s** while a run is in progress.
- `useDiscoveryProgress` (added with the Context library change) loads it once when the library mounts and again when
  the checklist modal closes. It is one more full overview per page load.
A small count endpoint (proposal count, chunk counts) would remove most of this traffic.

**Q2 (structure, Medium). Evidence is read in full for a count.** `user_context.py:61` returns, for every mapping row,
the chunk text, the evidence quote and the reason. A chunk mapped to several checkpoints repeats its text on each row.
`build_overview` then keeps only one chunk per checkpoint, and uses the text only for display. A narrower query for
the overview (chunk id, source title, page) and the full query only for the agent batch would cut the data transferred.

**Q3 (N+1, Medium). Answer run.** For each checkpoint in a run, `get_or_create_answer` (`answer_pipeline.py:130`),
`_store_proposal` (`:246`) and `latest_version_number` (`common.py:29`) each run a query. A run over 19 checkpoints
issues about 57 small queries. Loading answers, pending proposals and version maxima once with `IN (...)` removes them.
This runs in a background thread, so it does not block a page, but it holds a connection and lengthens the run.

**Q4 (N+1, Low). Approving several proposals.** Each approval is its own HTTP request (the unused
`ProposedAnswersDialog` looped over them for "Approve all"). Each request repeats the ownership check, the proposal and
answer look-ups and a commit. A batch endpoint would remove the repetition.

**B5 (scan, Medium). Source search.** Covered by R7. Also, `context_service.py:111` always outer-joins `context_content`
even when there is no search text; join it only when searching.

**B6 (structure, Low). Large columns loaded for status reads.** `brd_service.py:958` (`get_run`) selects a full
`AgentRun`, including `raw_output` and `input_payload` (`NVARCHAR(MAX)`, can be hundreds of KB), to return a status.
`get_brd` already uses `defer(...)` at `:939`; the same applies here. `context_chunk_service.py:171`
(`chunk_ids_for_content`) loads every chunk's text to produce a count and a list of ids; `get_note`
(`context_service.py:236`) only needs `COUNT(*)`.

**B7 (growth, Low). Unbounded lists.** `list_sources` (`context_service.py:111`) and `_mapping_rows`
(`mapping_query_service.py:50`) have no limit or paging. The project list has a limit.

**B8 (growth, Low). No retention.** Nothing deletes expired or revoked `refresh_tokens` or used
`password_reset_tokens` (370 and 4 rows). Old rows do not slow the lookups by hash, but they inflate the table and
every user's "revoke all sessions" update.

**B9 (data, informational). Failed chunks.** 404 of 721 chunks are `FAILED`. Retry is user-triggered
(`api/routes/mappings.py:44`), and each attempt re-claims the chunks and rewrites their status, which maintains the status
indexes. Worth checking why so many mapping calls fail in this database; it is not an index problem.

**What is already good.** Migration 020 added the three highest-value foreign-key indexes. `session.py` pings idle
connections only and reuses cursors to save round trips. `brd_service` caches repeated reads within a request.
Ownership checks, token look-ups and the per-document chunk queries all land on a seek.

---

## 6. Recommended implementation order

Nothing here has been applied.

1. **Q1: batch the proposal evidence query** and add a lightweight count endpoint for the polling hook. This is the
   largest user-visible gain and needs no schema change.
2. **R1: `context_checkpoint_mappings (agent_run_id)`.** One online index, no code change.
3. **R3 together with D6 and D7.** Create the composite, then drop the two indexes it replaces, in one migration.
4. **R2: `context_chunks (mapping_status) INCLUDE (context_content_id)`.** Re-check the plan after it is created.
5. **D1 to D3** (redundant indexes) in the same migration as step 3. Declare the migration-only indexes in
   `models.py` at the same time (section 2).
6. **Q2, Q3, B6**: narrow the evidence query, batch the answer-run lookups, defer large columns.
7. **D4, D5** after confirming no external reporting uses those columns.
8. **R7** (full-text) only if source search is slow on real data; try the no-index options first.
9. **R4, R5, R6** if project deletes, large source lists or project dashboards ever show up as slow. Skip otherwise.
10. **B8**: a scheduled purge of expired tokens.

Proposed migration for steps 2 to 5 (as proposed; the migration that was actually applied is `023_performance_indexes`, which creates R1 to R3 and drops D1, D2, D3 and D7 only):

```sql
-- R1
CREATE NONCLUSTERED INDEX ix_mappings_agent_run_id
    ON dbo.context_checkpoint_mappings (agent_run_id);

-- R2
CREATE NONCLUSTERED INDEX ix_context_chunks_mapping_status
    ON dbo.context_chunks (mapping_status) INCLUDE (context_content_id);

-- R3, then drop the two it replaces (D6, D7)
CREATE NONCLUSTERED INDEX ix_checkpoint_answer_proposals_answer_status
    ON dbo.checkpoint_answer_proposals (current_answer_id, status);
DROP INDEX ix_checkpoint_answer_proposals_current_answer_id ON dbo.checkpoint_answer_proposals;
DROP INDEX ix_checkpoint_answer_proposals_status ON dbo.checkpoint_answer_proposals;

-- D1, D2, D3 (redundant prefixes)
DROP INDEX ix_context_chunks_context_content_id ON dbo.context_chunks;
DROP INDEX ix_proposal_evidence_proposal_id ON dbo.proposal_evidence;
DROP INDEX ix_checkpoint_answer_evidence_answer_version_id ON dbo.checkpoint_answer_evidence;
```

Verify each step with the actual execution plan or Query Store on a database with production-sized data, not
this one. The downgrade of the migration should recreate the dropped indexes.

---

## 7. Risks and trade-offs

- **Gains are small today.** With a few hundred rows per table every plan is fast. The recommendations protect against
  growth and reduce round trips; do not expect a visible change from the indexes alone on this database.
- **Write cost.** Each index is maintained on every insert, delete and update of its columns. R1 and R2 sit on the
  tables written most often (mappings, chunks). The drops in section 2 recover some of that cost.
- **Filtered indexes and bound parameters.** The application sends values as parameters (`status = ?`). SQL Server
  uses a filtered index only when the query's predicate provably matches the index filter, which it cannot for a
  parameter. Filters on literals such as `is_active = 1` (SQLAlchemy writes `true()` as `1`) and `IS NULL` /
  `IS NOT NULL` work. That is why R2 and R3 are not filtered, and why `ux_checkpoint_answer_proposals_one_pending`
  shows no use as a lookup index although it enforces its rule.
- **Dropping indexes.** Safe for D1 to D3 by construction. D4 and D5 rely on a code search; check for anything outside
  `backend/app` (reports, scripts, ad-hoc queries) first.
- **Foreign key indexes for rare operations.** R4 and the "not recommended" list exist only to speed up deletes of
  parents that the application barely deletes. Adding them taxes every write for a benefit that almost never occurs.
- **Full-text search changes behaviour.** `CONTAINS` is word-based, not substring-based, and needs a catalog and query
  changes. Treat it as a feature change, not a tuning step.
- **Autogenerate drift.** Until the migration-only indexes are declared in `models.py`, an autogenerate run will try
  to drop them.
- **Evidence quality.** Usage counts include test traffic, and no execution plans were captured. Confirm the effect of
  each change on production-like data before keeping it.
