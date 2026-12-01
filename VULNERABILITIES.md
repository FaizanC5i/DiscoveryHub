# DiscoveryHub: Engineering Audit and Vulnerability Report

**Date:** 2026-11-30
**Branch reviewed:** `feature/prd_agent_workflow`, working tree including uncommitted changes
**Scope:** whole repository (FastAPI backend, Next.js frontend, Azure SQL schema and migrations, scripts, tests, deployment files)
**Method:** static review of the code by four parallel reviewers (backend API and security, backend services and concurrency, database layer, frontend and tests), followed by direct re-verification of the highest-impact claims. `npx tsc --noEmit`, `npx eslint` and `npm audit --omit=dev` were run in `frontend/`. **Nothing was executed against the database, no application code was changed, and no dependency was installed.** Only this file was created.

### How to read this document

- **Status.** `CONFIRMED` means the behaviour was verified by reading the code (and, where noted, by tooling). `NEEDS-INVESTIGATION` means it depends on deployment, library or database behaviour that could not be seen from the repository.
- **Entry format.** Each finding has an ID, severity, category, exact location, the problem, the real-world impact, the recommended fix and its status. "Why it is a problem" and "impact" are merged into one field to avoid repetition. Section 3 to 6 hold the full entries, grouped by severity. Sections 7 to 12 are indexes by area that point back to those IDs, so no finding is written twice.
- **Existing analysis.** `DATABASE_INDEX_ANALYSIS.md` and `DATABASE_OPTIMIZATION_IMPLEMENTATION_PLAN.md` already cover index design and the "7+N queries per overview" request volume. Those items are **not repeated** here. Where this report refers to them, it says so.
- **Secrets.** No secret values appear in this report.

---

## 1. Executive Summary

DiscoveryHub is a competently built application with a notably strong authentication and ownership model, and a good habit of documenting decisions in code. It is **not yet production-ready**, mainly because of five problems that are not about code style at all:

1. **One API route is public that should not be** (`POST /api/mom/transcripts`), and it buffers up to 250 MB per request on a single-worker server (SEC-01).
2. **Real client discovery content is committed to git** and will keep being committed (DATA-01).
3. **Background work has no crash recovery.** After a restart, mapping chunks and agent runs can stay "in progress" forever, which blocks User Discovery for that project until someone edits the database by hand (REL-01, REL-02).
4. **There is no CI, no container or deployment definition, and the backend tests write to the shared Azure SQL development database with no guard.** Auth, password reset and most routes have no HTTP-level tests (TST-01 to TST-03).
5. **A database rebuilt from the migrations would not match the working database** (DB-01), because the working database was edited outside Alembic.

There are **no CRITICAL findings**. No SQL injection, no IDOR on any project-scoped route, no token-in-JavaScript exposure and no known-vulnerable frontend dependency were found. The access-control review covered every route (table in section 11).

### Findings by severity and category

| Category | CRITICAL | HIGH | MEDIUM | LOW | INFO | Total |
|---|---:|---:|---:|---:|---:|---:|
| Security (SEC) | 0 | 1 | 5 | 9 | 1 | 16 |
| Reliability and backend logic (REL) | 0 | 1 | 7 | 10 | 0 | 18 |
| Database and migrations (DB) | 0 | 1 | 3 | 8 | 3 | 15 |
| Frontend (FE) | 0 | 0 | 6 | 5 | 1 | 12 |
| Code quality and technical debt (CQ) | 0 | 0 | 1 | 4 | 0 | 5 |
| Testing and production readiness (TST) | 0 | 3 | 1 | 3 | 0 | 7 |
| Data hygiene (DATA) | 0 | 1 | 0 | 0 | 0 | 1 |
| API contract (API) | 0 | 0 | 0 | 0 | 1 | 1 |
| **Total** | **0** | **7** | **23** | **39** | **6** | **75** |

### What to do first

1. SEC-01: require login on `POST /api/mom/transcripts` and enforce the size limit before buffering.
2. DATA-01: add `backend/logs/` to `.gitignore`, run `git rm --cached` on the tracked logs and the three root-level run artifacts, and decide whether history needs a purge.
3. SEC-02 and SEC-03: stop the example JWT secret from passing validation, and make the safe (production) cookie and logging behaviour the default.
4. TST-02 and DB-02: stop tests and the delete-everything script from running against an unknown database.
5. REL-01 and REL-02: add a startup sweep for stuck chunks and runs.

---

## 2. Project Architecture Assessment

### What the system is

A workflow tool for gathering project requirements. Users upload documents or notes, which are extracted, chunked and mapped to a fixed set of 19 discovery "checkpoints" by an external agent platform (Agent5i). A "User Discovery" agent proposes answers, the owner approves them, and approved answers feed BRD and PRD generation (25 sections each) through further agent calls. A separate Meeting Minutes assistant turns transcripts into documents.

| Layer | Technology | Notes |
|---|---|---|
| Frontend | Next.js (app router), React, TypeScript strict, Tailwind tokens | Feature folders under `frontend/features/*`; server components for auth; `proxy.ts` refreshes sessions |
| Backend | FastAPI, SQLAlchemy 2, Alembic, gunicorn with one uvicorn worker | Routes in `api/routes`, logic in `services/`, schemas in `schemas/` |
| Database | Azure SQL (SQL Server) through ODBC 18 | 29 tables, 23 migrations, a custom cursor-reuse pool wrapper |
| Storage | Azure Blob Storage | Uploaded files under random UUID keys |
| External | Agent5i webhook (helper, user, BRD, PRD, MoM agents) | Called with `urllib`; the user, BRD and PRD agents share one webhook |
| Auth | Argon2id passwords, 15-minute JWT access cookie, 30-day opaque refresh cookie (hashed in DB) | HttpOnly cookies, rotation with reuse detection |

### What is good

- **Authentication design.** Argon2id, pinned JWT algorithm with `exp`/`sub`/`type` required, 384-bit opaque refresh and reset tokens stored only as SHA-256 hashes, rotation with reuse detection and a grace window, and a database re-check of the user on every request so a disabled account loses access immediately.
- **Ownership.** Every project-scoped route checks ownership and returns 404 for both missing and foreign records. Child ids are always joined back to the project in the URL.
- **No raw SQL string building** in `backend/app`. Search uses `contains(..., autoescape=True)`.
- **Database invariants are expressed in the schema:** 37 named CHECK constraints, filtered unique indexes ("one running run per artifact", "one pending proposal per answer", "one active mapping per chunk and checkpoint"), and deliberate cascade choices that respect SQL Server's single-cascade-path rule.
- **Transaction discipline around slow calls.** Sessions are committed before multi-minute agent calls and results are written in one commit, so a run is all-or-nothing. Chunk claiming is one atomic `UPDATE ... RETURNING`.
- **The agent output is distrusted.** Mapping validation recomputes offsets itself and drops bad items instead of failing the batch.
- **Frontend hygiene.** Tokens never touch JavaScript, no `dangerouslySetInnerHTML`, no `any`, no `console.*`, `tsc` is clean, `npm audit` reports zero vulnerabilities, and the Markdown preview emits only React text nodes.

### What is weak

- **Operational maturity lags behind code maturity.** There is no CI, no Dockerfile, no migration step in the start script, a `/health` that never touches the database, no error tracking, and a README that stops at migration 003.
- **Crash recovery is missing.** The design relies on in-process `BackgroundTasks`, `threading.Lock` and an in-memory rate limiter. That is a legitimate choice for one worker, but nothing recovers state after a restart, and the single-worker assumption is only implicit (it lives in `startup.sh`).
- **State drift between code, migrations and the live database.** The working database was edited by hand, the last two migrations are untracked, and fresh builds diverge.
- **Placeholder code reaches users.** Mock data from earlier prototypes still feeds the Discovery Hub, the Artifact Studio default title, and pillar upload stubs.
- **One god module.** `brd_service.py` (1,301 lines) mixes seven responsibilities and is reached into by `prd_runs.py` and `artifact_studio_service.py` through about 15 private functions.

### Complexity assessment

The architecture is **not over-engineered**. The layering is conventional, and the only unusual component, `db/cursor_pool.py`, exists for a measured reason (round trips to Azure SQL cost about 0.25 s each from a developer machine). The risks come from missing operational pieces and leftover prototype code, not from unnecessary abstractions. None of the recommendations below require new infrastructure; a queue, a cache layer or microservices are not justified by anything in the code.

---

## 3. Critical Findings

**None.**

No finding met the bar of a confirmed severe breach, data-loss or total-outage path that requires no unusual conditions. The closest are SEC-01 (anonymous resource exhaustion), DATA-01 (client data in repository history), REL-01 (stuck state needing manual SQL) and DB-02 (an unguarded destructive script). They are classified HIGH or MEDIUM below because each needs a specific trigger (an attacker who finds the route, a leaked repository, a restart during a run, or a deliberate script run).

---

## 4. High-Severity Findings

### SEC-01: `POST /api/mom/transcripts` has no authentication and buffers whole files in memory
`HIGH` · Security / DoS · **CONFIRMED**

- **Location:** `backend/app/api/routes/mom.py:73-96` (route), `:84` (`raw = await upload.read()`); `backend/app/services/mom_transcript.py:17` (`MAX_FILE_BYTES`), `:27` (size check), `:89` (HTML regex); `backend/app/api/routes/mom.py:31` (`MAX_FILES = 10`).
- **Problem:** `async def read_transcripts(files: list[UploadFile])` has no `user: CurrentUser` parameter. Every other route in the file (`:100`, `:108`, `:133`, `:160`) has one, and the module docstring says every route requires a signed-in user. The 25 MB limit is checked only after the whole file has been read into memory. The handler is `async` but runs `pdfplumber`, `python-docx` and an HTML regex synchronously, which blocks the event loop.
- **Impact:** Anyone who can reach the API can send 10 files of 25 MB each (about 250 MB held in RAM) and force CPU-heavy parsing. `startup.sh:15-16` runs a single gunicorn worker, so a few requests can stall or exhaust the whole API. It is also an anonymous parser attack surface. The `_strip_html` regex `(?is)<(script|style).*?>.*?</\1>` may be quadratic on a large file of unclosed tags (NEEDS-INVESTIGATION).
- **Recommended fix:** add `user: CurrentUser`; make the handler a plain `def` (so it runs in the threadpool) or wrap parsing in `run_in_threadpool`; read in chunks and reject over-limit files before buffering; allow-list extensions; cap total bytes per request.
- **Implementation:** this is a one-parameter change plus a small streaming read helper that is also reusable for the source upload route.

### DATA-01: Real client discovery content is committed to git, and the agent logs are never rotated
`HIGH` · Data hygiene / sensitive data · **CONFIRMED**

- **Location:** `backend/app/services/agent_client.py:73-120` (`_save_brd_input`, `_save_brd_reply`); `.gitignore:21-24`; `backend/.gitignore` (ignores `agent_outbox/` but not `logs/`). Tracked files: `backend/logs/brd_agent_inputs/*.md` (5), `backend/logs/brd_agent_replies/*.json` (3), plus repo-root `brd_last_run_input.md`, `brd_last_run_response.json`, `brd_system_prompt_updated.md`. Four more untracked BRD logs from 2026-11-25 are in the working tree.
- **Problem:** every BRD call writes the full prompt, including approved client answers, and the full reply to disk. The root `.gitignore` ignores only the `prd_agent_*` log folders, and its own comment says they "contain client text". A tracked input file starts with `ORIGINAL_SOURCE_DOCUMENT ... APPROVED DISCOVERY ANSWERS` for a real-looking document title. Nothing prunes the folders.
- **Impact:** confidential client content is in repository history and is committed again on the next `git add -A`. Anyone with read access to the repository (or a fork) sees it. The folders also grow without bound on the server disk.
- **Recommended fix:** add `backend/logs/` to `.gitignore`; `git rm --cached` the tracked files and the three root-level artifacts; gate `_save_*` behind a debug setting that is off in production; add a retention limit. Decide separately whether a history purge is needed (requires coordinating with everyone who has cloned the repository).

### REL-01: Mapping chunks stay `IN_PROGRESS` forever after a crash, which blocks User Discovery for the project
`HIGH` · Reliability / failure recovery · **CONFIRMED**

- **Location:** `backend/app/services/chunk_mapping_service.py:220-235` (`_claim_chunks`), `:102-118` (pre-agent work outside any `try`), `:203-214` (`retry_chunk_ids` returns only `PENDING` and `FAILED`), `:55` (`CLAIMABLE_STATUSES`); `backend/app/services/answers/user_context.py:34,122` (`PENDING_MAPPING_STATUSES = ("PENDING", "IN_PROGRESS")`); `backend/app/services/answers/answer_pipeline.py:85-91` (409 `MAPPING_IN_PROGRESS`); `backend/startup.sh:15`; `backend/app/main.py` (no lifespan hook).
- **Problem:** `_claim_chunks` flips chunks to `IN_PROGRESS` and commits. Mapping runs as a FastAPI `BackgroundTask`, which is lost whenever the process stops (deploy, restart, `--reload`). `IN_PROGRESS` is not claimable, there is no `claimed_at` column to age it out, and nothing resets it. The same happens if `_load_chunks`, `build_mapping_request`, `_helper_agent_id` or the commit raises, because those calls sit before the `try` in `map_batch`. If `_record_failure` itself raises (database down), the exception escapes despite the docstring "Never raises" and aborts the remaining batches. The mapping `agent_runs` row also stays `running`.
- **Impact:** after any restart during mapping, those chunks count as "still mapping" for ever. `pending_mapping_count > 0` makes every User Discovery run, owner input and auto-start return 409 or silently skip for the whole project. The only recovery today is manual SQL. The single worker restarts on every deploy.
- **Recommended fix:** move the pre-agent block inside the `try`; add a `claimed_at` column (or reuse `updated_at`) and treat `IN_PROGRESS` older than N minutes as claimable; run one startup `UPDATE` that sets stale `IN_PROGRESS` chunks to `FAILED` and stale `running` `agent_runs` to `failed`; wrap the per-batch call in `run_mapping_job` in `try/except`. See also REL-02 and REL-05, which can share the same startup sweep.

### DB-01: A database built from the migrations does not match the working database (migration 022)
`HIGH` for any new environment (CI, staging, production, disaster recovery) · Database / migration quality · **CONFIRMED by static reading; not executed**

- **Location:** `backend/alembic/versions/022_user_checkpoints.py:6-15` (docstring) and `:325-346` (`_REFERENCES`, delete only when unreferenced); `backend/alembic/versions/012_create_brd_artifact_tables.py:325-339` (seed of `artifact_section_checkpoints`); `backend/alembic/versions/014_artifact_type_pillars.py` (docstring); `backend/app/services/answers/user_context.py:49-55`.
- **Problem:** 022 says it makes a migrated database end up the same as the hand-edited working one. It deletes an old seeded checkpoint only if nothing references it, and one of the checked references is `artifact_section_checkpoints`. Migration 012 seeds rows in that table that point at the old `USER`/`DATA`/`TECH` checkpoints, while the working database has zero rows there (014 documents the manual edit). On a fresh build those old checkpoints survive and stay `is_active = 1`.
- **Impact:** `active_user_checkpoints` selects `pillar.code = 'USER' AND is_active`, so a fresh database would return 24 User checkpoints instead of 19. Readiness counts, mapping fan-out and BRD wiring would all be wrong. This would be discovered only when someone rebuilds an environment.
- **Recommended fix:** in 022, also delete the seeded `artifact_section_checkpoints` rows (the working database has none) before deleting the old checkpoints, or set `is_active = 0` on them. Add a CI job that runs `alembic upgrade head` on an empty database and asserts exactly 19 active User checkpoints. Verify the finding first by running that upgrade on a scratch database.

### TST-01: No CI, no Dockerfile, no deployment configuration
`HIGH` · Production readiness · **CONFIRMED**

- **Location:** repository root: no `.github/`, no workflow, no Dockerfile or compose file, no Procfile. The only deploy artifact is `backend/startup.sh`. `frontend/package.json` has no `test` script.
- **Problem:** nothing runs the 184 backend tests, the type check, the linter or a build on any branch. The frontend linter already fails (FE-07), so a lint job would be red on day one.
- **Impact:** regressions, such as the auth or ownership checks, reach production unnoticed. There is no reproducible build, and the environment is defined only by a script that installs a driver from the internet at start-up (TST-05).
- **Recommended fix:** a minimal pipeline with three jobs: frontend (`npm ci`, `npx tsc --noEmit`, lint, build); backend (`pytest` against an isolated database, see TST-02); and a migration job (`alembic upgrade head` on an empty database, see DB-01). A Dockerfile with the ODBC driver baked in is the better deployment unit.

### TST-02: Backend tests and scripts run against the real shared Azure SQL development database with no guard
`HIGH` · Test isolation / data safety · **CONFIRMED**

- **Location:** `backend/tests/conftest.py:8,24-48,51-57`; `backend/tests/test_projects.py` docstring ("These run against the real database named in backend/.env"); `backend/scripts/verify_db.py`.
- **Problem:** tests create real users and projects in whatever database `backend/.env` names and delete them in teardown. There is no database-name check, no `ENVIRONMENT=test` guard and no test database. A crashed run leaves rows behind. `DATABASE_INDEX_ANALYSIS.md` records that a test run lost its connection part-way and that test traffic is mixed into the usage statistics.
- **Impact:** if `.env` ever points at production, `pytest` writes and deletes there. Interrupted runs leave test users and projects in the shared development database.
- **Recommended fix:** an autouse session fixture that aborts unless `DB_NAME` matches a test pattern (or `ENVIRONMENT=test`); use a separate test database for CI. Blob storage and agent calls are already faked, which is good.

### TST-03: Authentication, password reset, upload limits, MoM and several route groups have no HTTP-level tests
`HIGH` (auth) / `MEDIUM` (the rest) · Test coverage · **CONFIRMED by search**

- **Location:** `backend/tests/` (19 files, 3,234 lines). Covered well: projects CRUD, source upload and delete, chunking, mapping, agent I/O contracts, answer flow, checkpoint schema, project delete.
- **Problem:** no test calls `/api/auth/*` (signup, login, logout, refresh, forgot and reset password). Refresh rotation and reuse detection (`auth_service.py:181-217`), rate limits, reset-token expiry and single use, and cookie flags are untested. Cross-user 404 tests exist for projects, sources, chunks, mappings and delete, but **not** for notes routes, user-discovery routes (overview, runs, regenerate, input, approve), artifact-studio routes (generate, sections, versions, export) or `/api/mom/attach` (attaching to another user's project ids). Nothing tests the 20 MB upload limit, the MoM 25 MB or 10-file limits, wrong file types, or `/api/mom/*` at all. There are no frontend tests.
- **Impact:** the code that most needs to stay correct (sessions and ownership) is the code with no safety net, and SEC-01 shows how a missed `CurrentUser` goes unnoticed.
- **Recommended fix, in order:** (1) auth lifecycle tests; (2) one parametrised test that walks every route in `app.routes` and asserts that an unauthenticated call gets 401 and a foreign project id gets 404 (this would have caught SEC-01); (3) upload-limit tests; (4) a small number of frontend component tests once CI exists.

---

## 5. Medium-Severity Findings

### Security

#### SEC-02: `.env.example` ships a JWT secret that the start-up check accepts
`MEDIUM` · Secrets / insecure default · **CONFIRMED**
- **Location:** `backend/.env.example:14`; `backend/app/core/config.py:28,137-146`.
- **Problem:** the example value is a 54-character placeholder starting `replace-with-`. The validator rejects only values under 32 characters or in `{"change-me","changeme","secret","replace-me"}`, so the example passes.
- **Impact:** copying `.env.example` to `.env` unchanged runs the app with a publicly known HS256 key. An attacker can forge an access token for any user id, because `get_current_user` needs only a valid signature plus an existing active user.
- **Fix:** leave the value empty in the example so start-up fails, and extend the validator to reject any value that starts with `replace-with`.

#### SEC-03: Production-unsafe defaults when `ENVIRONMENT` is not set
`MEDIUM` · Configuration · **CONFIRMED**
- **Location:** `backend/app/core/config.py:42,65,150-155`; `backend/app/services/email_service.py:35-40`; `backend/.env.example:4,19`; `backend/startup.sh`.
- **Problem:** `environment` defaults to `"development"`, and neither `startup.sh` nor the README sets it. When it is not `production`, `secure_cookies` is false and, if SMTP is unset, `send_password_reset_email` logs the full reset link and recipient.
- **Impact:** a forgotten variable means session cookies are sent without `Secure`, and anyone who can read the application log can take over any account that requests a reset.
- **Fix:** make `production` the default and require an explicit `ENVIRONMENT=development` locally, or fail start-up when `COOKIE_SECURE` and SMTP are unset outside development.

#### SEC-04: Upload processing has no decompression or page limits, and no request-body cap
`MEDIUM` · File handling / DoS · **CONFIRMED** (body-spooling part NEEDS-INVESTIGATION)
- **Location:** `backend/app/core/file_types.py:74-82`; `backend/app/services/extraction/extractors.py:38-90` (`:44` table loop outside the `try`, `:79` `extract_tables()` on every page); `backend/app/api/routes/context.py:61`.
- **Problem:** `_is_docx` checks only the ZIP signature and that `word/document.xml` exists. `UPLOAD_MAX_MB` caps the compressed size, so a 20 MB ZIP bomb passes and `Document(io.BytesIO(data))` then inflates it in memory. PDF parsing has no page or time cap. A malformed DOCX table raises outside the `try` and gives a 500. Nothing caps the request body; FastAPI parses multipart before it resolves `CurrentUser`.
- **Impact:** one authenticated user (or, for the MoM route, anyone) can pin the single worker or exhaust memory.
- **Fix:** sum `ZipFile.infolist()` uncompressed sizes and reject above a cap; cap PDF page count; move the table loop inside the `try`; enforce `Content-Length` at the proxy or in middleware.

#### SEC-05: Rate limiting is weak and probably bypassable
`MEDIUM` · Rate limiting · **NEEDS-INVESTIGATION**
- **Location:** `backend/app/core/rate_limit.py:9-17`; `backend/startup.sh:15-16`; `backend/app/api/routes/auth.py`.
- **Problem:** the limiter is in-memory and keyed with `get_remote_address`, while the server runs with `--forwarded-allow-ips "*"`. If the proxy does not overwrite `X-Forwarded-For`, a client can choose its own key (this depends on the pinned uvicorn version and the proxy in front, and was not verified). Limits exist only on login (5/min) and forgot-password (3/min). `/signup`, `/refresh` and `/reset-password` have none, and the expensive paid endpoints (BRD/PRD generate and regenerate, `/api/mom/minutes`, `/api/mom/detailed-summary`, user-discovery `/runs`) have no per-user throttle.
- **Impact:** password guessing, and any visitor can register (no email verification) and consume the paid Agent5i quota.
- **Fix:** trust forwarded addresses only from the real proxy and key on the last trusted hop; add limits to signup and the agent-calling endpoints, keyed per user; keep the in-memory limiter only while the worker count stays at one.

#### SEC-06: Unbounded input fields on several request schemas
`MEDIUM` · Input validation · **CONFIRMED**
- **Location:** `backend/app/api/routes/mom.py:34-47,121-126` (`transcript: str`, `previous_mom: Any`, `output: Any`); `backend/app/api/routes/answers.py:22-23` (`ApproveBody.override_text`), `:87-88` (`OwnerInputBody.text`, stored in an `NVARCHAR(MAX)` column at `models.py:539`); `backend/app/services/context_service.py` `create_note` (no own length check; `/api/mom/attach` passes generated Markdown straight in).
- **Problem:** no `max_length`, and `Any` for structured fields. The transcript and owner input are forwarded to the paid agent.
- **Impact:** a signed-in user can submit very large payloads, causing memory pressure, database bloat and agent cost. Deeply nested `output` also reaches recursive builders in `mom_documents.build_blocks` (probably a 500; NEEDS-INVESTIGATION).
- **Fix:** add `Field(max_length=...)` to these fields, a typed schema for `output`, and a global body-size cap.

### Reliability and backend logic

#### REL-02: A server stop mid-run locks BRD/PRD generation for 60 minutes, and the UI shows "Generating" the whole time
`MEDIUM` · Failure recovery · **CONFIRMED**
- **Location:** `backend/app/services/brd_service.py:87` (`STALE_RUN_MINUTES = 60`), `:470-480` (`_ensure_no_running_run`), `:514-524` (`_close_stale_runs`); `backend/app/services/artifact_studio_service.py:152,168`.
- **Problem:** a run killed by a restart stays `running`. The unique index `ux_agent_runs_one_running_artifact` and `_ensure_no_running_run` then return 409 `BRD_RUN_IN_PROGRESS` for up to an hour, and the editor keeps polling a "Generating" state that will never finish. Stale cleanup runs only when someone starts a new run, and only after the full hour.
- **Impact:** after any deploy during generation, the BRD or PRD is unusable for an hour and the UI looks hung.
- **Fix:** the shared startup sweep from REL-01; or have `get_brd` and `_run_dict` report a run older than the cutoff as `failed`; or lower the cutoff to the real worst-case runtime (see REL-13).

#### REL-03: The Meeting Minutes agent call runs inside the HTTP request with up to about 15 minutes of retries
`MEDIUM` · External calls / blocking · **CONFIRMED** (proxy timeout NEEDS-INVESTIGATION)
- **Location:** `backend/app/api/routes/mom.py:51-60` (`_call_agent`, used by `generate_minutes` and `generate_detailed`); `backend/app/services/agent_client.py:169-186` (`call_with_retry`: 3 attempts, 2 s and 4 s waits); `backend/app/core/config.py:105` (`mom_timeout_seconds = 300`).
- **Problem:** a slow agent holds a worker thread for 3 × 300 s plus waits, while the browser waits. Front ends typically cut requests at 60 to 230 s. Retrying a timeout is not idempotent, since the first call may still be running upstream, so the platform may be billed again.
- **Impact:** users see a gateway error while the thread keeps running; threads are consumed (see REL-14).
- **Fix:** run MoM as a background `agent_runs` job like BRD, or retry only 5xx and connection errors with a shorter timeout for request-bound calls.

#### REL-04: Object state from before a long agent call is reused afterwards (`expire_on_commit=False`), so a section status can be overwritten
`MEDIUM` · Race condition · **CONFIRMED by reading; timing not reproduced**
- **Location:** `backend/app/db/session.py:~64` (`expire_on_commit=False`); `backend/app/services/brd_service.py:609-655` (`_run_generate`), `:733-769` (`_run_regenerate`), `:772-793` (`_run_clarify`), `:840` (`section.status = "APPROVED" if section.current_content else "NEEDS_CLARIFICATION"`); `backend/app/services/prd_runs.py:107-191,219-245`.
- **Problem:** each runner loads `section` objects, commits "to release the connection", then waits minutes for the agent. Because attributes are not expired, `_save_proposal` reads the pre-call `current_content`. `edit_section`, `approve_proposal` and `reject_proposal` do not check for a running run, so if the user edits or approves meanwhile, a later "insufficient" result can set `NEEDS_CLARIFICATION` on a section that now has approved content.
- **Impact:** content is not lost (only `status` and `updated_at` are written), but the status shown is wrong.
- **Fix:** `db.refresh(section)` (or re-select) after the agent call and before `_save_proposal`; alternatively reject edit and approve while a run is `running`.

#### REL-05: "One run per project" for User Discovery is an in-process `threading.Lock`
`MEDIUM` (LOW while there is exactly one worker) · Concurrency · **CONFIRMED** (worker count NEEDS-INVESTIGATION)
- **Location:** `backend/app/services/answers/answer_pipeline.py:58-68,80-84,115-127,177-185`; `backend/app/services/chunk_mapping_service.py:180-185`; `backend/startup.sh:15`.
- **Problem:** the check only sees its own process. With more than one worker or instance, two simultaneous runs both pass `request_run` and both write proposals. BRD and PRD are protected by a database unique index; this path is not. Within one process, `request_run` checks and `run_in_background` acquires later, so the loser is silently dropped.
- **Impact:** scaling out silently allows double runs and double agent cost. The constraint "run exactly one worker" is written nowhere except as a flag in a shell script.
- **Fix:** insert the `pillar_answer` `agent_runs` row before starting and add a filtered unique index `(project_id, run_type) WHERE status = 'running'` for `pillar_answer` and `checkpoint_mapping`, as BRD and PRD already do. Document the single-worker requirement until then.

#### REL-06: N+1 reads in BRD and PRD generation
`MEDIUM` · Database round trips · **CONFIRMED** (not in the existing optimization plan)
- **Location:** `backend/app/services/brd_service.py:365-375` (`_clarification_pairs`, one query per section), called from `:345` (`_all_clarifications_text`) and `backend/app/services/prd_runs.py:69` (`_existing`); `brd_service.py:814-820` (`_save_proposal` selects open proposals per section) inside the loops at `:646-652` and `prd_runs.py:181-185`.
- **Problem:** a PRD generate runs about 25 clarification queries to build the request, then about 25 supersede queries plus 25 inserts and flushes. With a roughly 0.25 s round trip to Azure SQL this adds seconds to every run.
- **Fix:** one `IN (...)` query for clarifications and one for open proposals, grouped in Python. `get_brd` (`:910-928`) already shows the batched pattern.

#### REL-07: The pillar-dispatch outbox is on by default and writes client chunk text to disk after every mapping batch, for agents that do not exist
`MEDIUM` · Dead feature / sensitive data · **CONFIRMED** (whether `.env` overrides it NEEDS-INVESTIGATION)
- **Location:** `backend/app/core/config.py:111` (`pillar_dispatch_outbox: str = "agent_outbox"`); `backend/app/services/chunk_mapping_service.py:190-200` (`_dispatch_to_pillar_agents`); `backend/app/services/pillar_dispatch_service.py:17-19,209-225`; `backend/app/services/answers/user_context.py:103`.
- **Problem:** the module states "the pillar agents do not exist yet", and the User Discovery agent is now driven by `answer_pipeline` and `user_context`. Nothing reads the outbox files. Each batch still runs three extra queries (one a wide join) and writes full chunk text, evidence and existing answers to `backend/agent_outbox/`, which is git-ignored but grows without limit.
- **Fix:** default `pillar_dispatch_outbox` to empty (dispatch is already skipped when empty), then delete the module once nothing needs it.

#### REL-08: Connection pool, timeouts and transient-fault handling are left at defaults
`MEDIUM` · Session management · **CONFIRMED** (impact depends on traffic)
- **Location:** `backend/app/db/session.py:37-40`; `backend/app/core/config.py:158-173`.
- **Problem:** `create_engine(..., pool_recycle=1800)` leaves `pool_size=5`, `max_overflow=10`, `pool_timeout=30`. The ODBC string has `Connection Timeout=30` but no `ConnectRetryCount` or `ConnectRetryInterval`, and there is no statement timeout. There is no handler for `DBAPIError` or `IntegrityError` in `main.py` or `api/`, so database faults surface as a plain 500.
- **Impact:** with sync routes and background tasks sharing the threadpool, more than about 15 concurrent database-holding requests queue for up to 30 s and then fail. Azure SQL transient faults (failover, error 40613, resume from pause) fail the user's request. `DATABASE_INDEX_ANALYSIS.md` records that its own test run lost the connection for 26 tests, which is exactly this failure mode.
- **Fix:** set the pool values explicitly; add `ConnectRetryCount=3;ConnectRetryInterval=10`; map `DBAPIError` to 503 and `IntegrityError` to 409 in a global handler.

### Database

#### DB-02: `scripts/delete_all_projects.py` deletes every project and blob with no confirmation or environment guard
`MEDIUM` (raise to HIGH if the same `.env` is ever used against production) · Destructive script · **CONFIRMED**
- **Location:** `backend/scripts/delete_all_projects.py:13-25`.
- **Problem:** the deletion runs at module level, so even importing the file triggers it. There is no prompt, no dry run and no `settings.environment` check, although `is_production` exists (`config.py:147`). It deletes the projects of every user and, through `delete_project`, their Azure blobs.
- **Impact:** one mistaken run, or a mis-pointed `.env`, removes every user's projects and files; blob deletion cannot be undone.
- **Fix:** wrap in `main()` behind `if __name__ == "__main__"`; refuse when `is_production`; print the database server and name and the project count; require typing the database name; add `--dry-run`.

#### DB-03: Migrations 022 and 023 are untracked, but the development database is already stamped at 023
`MEDIUM` · Migration process · **CONFIRMED**
- **Location:** `git status` shows `?? backend/alembic/versions/022_user_checkpoints.py` and `?? 023_performance_indexes.py`; `DATABASE_TABLES.md` records the live revision as `023_performance_indexes`; `backend/app/db/models.py` is modified to match.
- **Impact:** anyone on a checkout without those two files runs Alembic against a database whose `alembic_version` points at a revision they do not have ("Can't locate revision"), and code and schema are out of step until the files are committed.
- **Fix:** commit both migrations together with `models.py`. Also note that `alembic_version.version_num` is `VARCHAR(32)` and revision `003_create_password_reset_tokens` is already exactly 32 characters, so future revision ids must stay within 32.

#### DB-04: "Soft delete" removes the blob but keeps the full extracted text, and is inconsistent with the rest of the schema
`MEDIUM` · Data retention / soft delete · **CONFIRMED**
- **Location:** `backend/app/services/context_service.py:170-189,279`; `backend/app/db/models.py:194`.
- **Problem:** deleting a source sets `deleted_at` and deactivates mappings, but `context_content.content_text` (about 36 KB on average), `context_chunks.chunk_text`, evidence quotes and `blob_path` all remain. Every read must remember `deleted_at IS NULL` (9 call sites); `mapping_query_service._mapping_rows` does not, and relies on mappings having been deactivated. Other tables use `is_active`, `SUPERSEDED` status or a real delete; only `context_sources` has `deleted_at`.
- **Impact:** a user "deleting" a confidential document does not remove its text from the database, and the text can still be sent as evidence for approved answers. A future query that forgets the filter will resurrect deleted documents.
- **Fix:** decide a policy. Either purge `content_text` and chunks after a retention period (keeping the source row as a tombstone) or hard-delete. Put "live sources" behind one helper or view.

### Frontend

#### FE-01: A hard-coded sample project name ("Unilever Consumer Insights Hub") becomes the default draft title for every real project and is sent to the BRD/PRD agent
`MEDIUM` · Placeholder data in a production path · **CONFIRMED**
- **Location:** `frontend/features/discovery/data/placeholder-data.ts:9` (`placeholderProject = { name: "Unilever Consumer Insights Hub" }`); `frontend/features/discovery/services/discovery.service.ts:60` (`project: { id: projectId, name: placeholderProject.name }`); `frontend/features/artifact-studio/components/ArtifactStudioView.tsx:84` (`projectName={overview.project.name}`); `frontend/features/artifact-studio/components/DraftConfigForm.tsx:15` (`useState(\`${projectName}: ${artifact.name}\`)`); posted via `artifact-studio.service.ts:36-41`.
- **Problem:** every project's default document title in Artifact Studio is "Unilever Consumer Insights Hub: BRD". It is posted to `/artifacts/{code}/generate` and becomes the "Document title" in the agent input.
- **Impact:** a wrong, real-looking client name appears in generated documents unless the user notices and retypes it. The field is editable, which limits the severity.
- **Fix:** `ArtifactStudioView` sits under the project layout, so pass the real `project.name` from the server page and drop its dependency on `useDiscoveryOverview` (which also removes one `getUserDiscovery` request).

#### FE-02: Discovery Hub and pillar pages show fabricated data, and pillar "upload" functions fake success without saving anything
`MEDIUM` · Placeholder data / misleading UI · **CONFIRMED** (reachability of the fake upload NEEDS-INVESTIGATION)
- **Location:** `frontend/features/discovery/services/discovery.service.ts:61-67` (returns `placeholderUser` "Alex Kim", `placeholderSources`, `placeholderPillars` for DATA and TECH); `frontend/features/discovery/data/placeholder-data.ts:13-58`; `frontend/features/pillar-discovery/services/pillar-discovery.service.ts:16-23` (static `placeholderUserDiscovery`, 290 lines of data in `data/placeholder-data.ts`), `:30-75` (`uploadPhaseArtifact`, `uploadPillarSources` marked `// PLACEHOLDER`, no API call, fabricated `new-${Date.now()}` ids and a "Processing" status); `frontend/features/discovery/components/PillarCard.tsx:113-114` (links to every pillar).
- **Problem:** only the USER pillar is live. DATA and TECH cards show invented progress ("Data Discovery verified 1/5") and invented gaps, and clicking them leads to an error ("This discovery area is not available yet"). The fake upload functions report success without persisting. `discovery-stats.ts:9` (`COUNTED_PILLARS = ["USER"]`) keeps the headline percentage honest, which is a good mitigation.
- **Impact:** users see made-up readiness and gaps, and could believe a document was uploaded when it was not.
- **Fix:** show DATA and TECH as "Coming soon" and disable the links; delete the fake upload functions or make them throw; replace `placeholderProject` and `placeholderUser` with real project and user data.

#### FE-03: Polling hooks overlap, never abort, ignore hidden tabs, and some have no upper bound
`MEDIUM` · Hooks / performance · **CONFIRMED** (0 uses of `visibilityState` or `AbortController` anywhere)
- **Location:** `frontend/features/user-discovery/hooks/useUserDiscovery.ts:48-53` (`setInterval(async () => { await load() ... }, 3000)`, capped at 200 ticks); `frontend/features/user-discovery/hooks/usePendingProposalCount.ts:25-26` (15 s forever, mounted from `ContextLibrary.tsx:40` on every project page); `frontend/features/context/hooks/useLiveSources.ts:28-33` (3 s while any source is processing or `mapping_pending`, no cap, errors swallowed); `frontend/features/artifact-studio/components/DraftEditorView.tsx:57-61` (10 s while "Generating", no cap; a failed re-fetch replaces the whole editor with `PageError` at `:49`).
- **Problem:** an async callback inside `setInterval` allows overlapping requests and out-of-order `setState`; cleanup clears the timer but not an in-flight load; background tabs keep polling.
- **Impact:** avoidable load on the shared Azure SQL backend and risk of stale UI. This adds to the request-volume problem the existing plan already describes for the overview endpoint.
- **Fix:** a recursive `setTimeout` that waits for the previous request; skip when `document.hidden`; a maximum duration for `useLiveSources` and `DraftEditorView`; `AbortController` for in-flight loads. The existing plan's shared hook (F1) and visible-polling helper (F7) cover the first two points.

#### FE-04: Some calls bypass the 401 refresh-and-retry in the API client
`MEDIUM` · API client · **CONFIRMED**
- **Location:** `frontend/features/mom-assistant/services/momService.ts:18-35` (XHR upload), `:59-66` (download); `frontend/features/artifact-studio/services/artifact-studio.service.ts:149` (export); refresh logic is in `frontend/lib/api/client.ts:70-109`.
- **Problem:** these use `fetch` or XHR directly with `credentials: include`. The access cookie lives 15 minutes, which a long agent run can easily exceed. The calls then fail with 401 and show "UNAUTHENTICATED" instead of refreshing silently. `momService.ts:27` calls `JSON.parse(xhr.responseText)` inside `onload`; if it throws, the promise never settles and the UI spins. Errors are also inconsistent (`Error` from XHR, `ApiError` from fetch).
- **Fix:** expose a `fetchWithRefresh(path, init)` helper from `client.ts` for blob downloads; for the XHR upload, wrap `JSON.parse` in `try/catch` and retry once after `refreshSession()` on 401.

#### FE-05: `/mom-assistant` is not covered by the refresh proxy, so an expired access token forces a re-login
`MEDIUM` · Route protection / UX · **CONFIRMED by reading** (runtime effect NEEDS-INVESTIGATION)
- **Location:** `frontend/proxy.ts:125` (`matcher: ["/dashboard", "/dashboard/:path*", "/projects/:path*"]`); `frontend/app/(app)/(main)/mom-assistant/page.tsx`; `frontend/features/auth/services/currentUser.ts:47-49`; `frontend/lib/constants.ts` (`ROUTES.exports` has no page).
- **Problem:** the browser drops the access cookie after 15 minutes. A hard load of `/mom-assistant` then reaches `getCurrentUser()` with no cookie, gets `UNAUTHENTICATED` and redirects to `/login`, even though a valid 30-day refresh cookie exists.
- **Impact:** not a security hole (the layout check still protects the page); users on that page are logged out every 15 minutes of inactivity.
- **Fix:** add `/mom-assistant` to the matcher, or use a negative-lookahead matcher that covers the whole `(app)` group so new routes are protected by default.

#### FE-06: API base URL defaults to localhost, the `/api` rewrite is unused, and the production topology is undocumented
`MEDIUM` · Configuration / deployment · **NEEDS-INVESTIGATION** (deployment topology)
- **Location:** `frontend/lib/api/client.ts:25-28`; `frontend/next.config.ts:5-11`; `backend/app/core/cookies.py` (no `Domain`); `frontend/.env.local.example` (no `BACKEND_URL`).
- **Problem:** `NEXT_PUBLIC_API_URL` is baked in at build time, so a production build without it silently calls `http://localhost:8000`. `next.config.ts` rewrites `/api/:path*` to `BACKEND_URL`, but the browser client never uses it unless the variable is set to empty. Backend cookies are host-only, so the Next.js server (`proxy.ts`, `currentUser.ts`) sees them only if frontend and backend share a hostname. This works locally because cookies ignore ports; on two hostnames, server-side auth would loop to `/login`.
- **Fix:** document the production setup. Either build with `NEXT_PUBLIC_API_URL=` empty so everything goes through the rewrite (same origin), or set a shared cookie `Domain`. Add `BACKEND_URL` to the example env file.

### Code quality and production readiness

#### CQ-02: `brd_service.py` is a 1,301-line module with seven responsibilities, and other modules reach into its private functions
`MEDIUM` · Maintainability / god module · **CONFIRMED**
- **Location:** `backend/app/services/brd_service.py` (whole file); `backend/app/services/prd_runs.py` and `artifact_studio_service.py` (about 15 private functions used with `# noqa: SLF001`); function-local import at `brd_service.py:575`; the global cache event listener at `:105-120`.
- **Problem:** it mixes: artifact and section bootstrap (`_get_or_create_brd`, `_section_rows`); answer reading and readiness (`approved_answers`, `_answer_stats`, `_is_outdated`); run lifecycle and concurrency (`_new_run`, `_ensure_no_running_run`, `_close_stale_runs`, `refresh_brd`, `run_brd_job`, `_record_failure`); BRD-specific runners (`_run_generate`, `_run_regenerate`, `_run_clarify`, `_prefetch_questions`); proposal persistence (`_save_proposal`, `_succeed`, `_mark_draft`); user actions and versioning (`edit_section`, `approve_proposal`, `save_new_version`); and view serialisation (`get_brd`, `_section_dict`, `_run_dict`). It also holds HTTP concerns (`HTTPException`, `api_error`). `brd_service` imports `prd_agent_io` only for an exception type and `prd_runs` imports `brd_service` back, which forces the local import.
- **Impact:** every change risks the PRD path, the private-function coupling blocks refactors, and the file is the most likely place for the next regression.
- **Fix (no behaviour change):** (1) `artifact_runs.py` for run lifecycle (`_new_run`, stale handling, `run_brd_job`, `_record_failure`, `_succeed`); (2) `artifact_store.py` for bootstrap, `_save_proposal`, `_mark_draft`, `_approve_content` and answer-reading queries; (3) `brd_runs.py` for the BRD runners, mirroring `prd_runs.py`; (4) keep user actions and views in `brd_service.py`; make the helpers `prd_runs` uses public so the `noqa` lines disappear. Do this after REL-02 and REL-04, not before.

#### TST-04: Logging, monitoring and health checking are minimal
`MEDIUM` · Operability · **CONFIRMED**
- **Location:** `backend/app/main.py:28-31` (`logging.basicConfig(level=INFO)`), `:91-93` (`/health`); `backend/app/core/rate_limit.py:9-17`.
- **Problem:** no structured logging, no request id, no error tracking and no metrics. `/health` returns `{"status": "ok"}` without touching the database, so it cannot detect an outage or an exhausted pool. Agent request and reply bodies are written to files in the application directory (DATA-01), which are lost on a platform restart or redeploy.
- **Fix:** a `/health` that runs `SELECT 1`; a request-id middleware; ship logs through the platform's log service and add an error tracker.

---

## 6. Low-Severity and Informational Findings

Entries are compact; every one has a location, problem, impact, fix and status.

### Security

| ID | Sev | Location | Problem and impact | Fix | Status |
|---|---|---|---|---|---|
| SEC-07 | LOW | `backend/app/services/email_service.py:52` | `smtp.starttls()` without an SSL context may not verify the server certificate, so a man-in-the-middle on the SMTP path could read credentials and reset links. | `smtp.starttls(context=ssl.create_default_context())` | NEEDS-INVESTIGATION (stdlib behaviour) |
| SEC-08 | LOW | `backend/app/services/auth_service.py:119-130` (404 `ACCOUNT_NOT_FOUND`), `:90,103` (409 `EMAIL_TAKEN`), `:268` | Login and signup reveal whether an email has an account, and the not-found branch skips Argon2, so it is also timing-distinguishable. A documented product decision (the UI offers sign-up); forgot-password is correct. | Accept and rate-limit signup (SEC-05), or return one generic login message. | CONFIRMED |
| SEC-09 | LOW | `backend/app/services/auth_service.py:197-229,301-336`; `backend/app/dependencies/auth.py:22-41` | A password reset revokes refresh tokens, but access JWTs already issued stay valid up to 15 minutes. Refresh rotation is not atomic, so two truly concurrent refreshes with one token could both succeed. | Accept, or add `token_version` to the JWT; make rotation a conditional `UPDATE`. | CONFIRMED |
| SEC-10 | LOW | `backend/app/schemas/auth.py:27-37` | Password policy is 8+ characters with a letter and a digit, no breached-password check, and signup is open with no email verification. | Raise the minimum, add email verification when the product allows. | CONFIRMED |
| SEC-11 | LOW | `backend/app/api/routes/mom.py:56-62`; `backend/app/services/mom_response.py:29-31`; `backend/app/main.py:35` | Agent errors are passed through as `str(exc)`; `MomResponseError` echoes the first 300 characters of the raw agent reply (may contain the user's own transcript or agent internals) to the requester. `/docs` and `/openapi.json` are exposed. | Log the snippet server-side and return a fixed message; disable docs in production. | CONFIRMED |
| SEC-12 | LOW | `backend/app/main.py`; `frontend/next.config.ts` (no `headers()`) | No `X-Content-Type-Options`, `Cache-Control: no-store` on auth responses, HSTS, CSP or `frame-ancestors` on either side. Auth cookies are HttpOnly and responses are JSON, so exploitability is low; clickjacking and defence in depth remain open. | Add a small header middleware and a `headers()` block. | CONFIRMED |
| SEC-13 | LOW | `backend/app/core/cookies.py:27-40`; `backend/app/core/config.py:65` | CSRF defence relies solely on `SameSite=Lax`. If production uses different registrable domains and someone sets `COOKIE_SAMESITE=none`, body-less POSTs, `DELETE` and multipart uploads become CSRF-able (logout already is, since it is unauthenticated). | Document the requirement; add an `Origin` check middleware before using `SameSite=None`. | NEEDS-INVESTIGATION |
| SEC-14 | LOW | `backend/requirements.txt:32-34`; `backend/requirements-dev.txt:3` | `httpx2` is unpinned and not imported anywhere in `backend/`; `pytest==9.2.0` is a production dependency and conflicts with the dev pin `pytest==9.0.3`; `pdfplumber==0.11.7` pulls an older `pdfminer.six` that may be affected by a published advisory (needs a writable path on the server); there is no lock file. The reviewer could not verify the newer framework versions against advisories. | Remove or pin `httpx2`; move `pytest` to dev; bump `pdfplumber`; run `pip-audit` in CI and add a lock file. | NEEDS-INVESTIGATION (advisories) |
| SEC-15 | LOW | `frontend/features/auth/services/currentUser.ts:30-32`; `authService.ts:119` | `NEXT_PUBLIC_USE_MOCK_AUTH=true` makes `getCurrentUser` return a mock user with no backend check; the proxy checks only cookie presence. Safe while the flag is false (it is in the example file). | Fail the build when `NODE_ENV=production` and the flag is true, or remove mock auth from production bundles. | CONFIRMED |
| SEC-16 | INFO | `backend/app/services/agent_client.py:228-229` | The Agent5i URL comes only from configuration, so there is no user-controlled SSRF; but `urlopen` accepts any scheme, https is not enforced and the response read is unbounded. | Enforce `https` and cap the read size. | CONFIRMED |

### Reliability and backend logic

| ID | Sev | Location | Problem and impact | Fix | Status |
|---|---|---|---|---|---|
| REL-09 | LOW | `backend/app/services/brd_service.py:1054-1070,177-196`; `backend/app/services/answers/answer_review.py:57-89,106`; `common.py:28-32` | Check-then-insert without `IntegrityError` handling (`save_new_version`, `approve_proposal`, `_get_or_create_brd`). A double-click returns a 500; data stays correct. | Catch `IntegrityError`, roll back, return 409 (as `_new_run` already does); `UPDATE ... SET current_version = current_version + 1`. | CONFIRMED (reproduction not tried) |
| REL-10 | LOW | `backend/app/services/answers/user_agent.py:72-104`; `answer_pipeline.py:184`; compare `agent_client.py:206-249` | The User Discovery agent call has no retry and its own copy of the HTTP client, so one 5xx or timeout fails the run; `AgentCallError(f"... {exc}")` puts raw exception text into `agent_runs.error_message`, which the UI shows. | Route it through `agent_client._post_text` wrapped in `call_with_retry`. | CONFIRMED |
| REL-11 | LOW | `backend/app/services/brd_service.py:552` vs `:617` | The automatic refresh sends trigger `"auto"`, but the code checks `== TRIGGER_REFRESH`, so an auto-refresh runs the first-generation branch (no current BRD text, no new-answers-first, extra question prefetch). The flag defaults to off. | Use `TRIGGER_REFRESH` or document the difference. | CONFIRMED (intent NEEDS-INVESTIGATION) |
| REL-12 | LOW | `backend/app/services/brd_service.py:651` vs `backend/app/services/prd_runs.py:185` | BRD generate supersedes an existing pending draft when the agent returns only questions; PRD keeps it. | Share one rule between the two. | CONFIRMED |
| REL-13 | LOW | `brd_service.py:87,89`; `prd_runs.py:42,169`; `agent_client.py:29-30`; `config.py:119,131-133` | Worst case is far above the 60-minute stale cutoff (3 attempts × 300 s per call, 2 parse attempts per section, 3 escalating prefixes, 9 PRD batches 3 at a time). A live run could be marked `failed` while its thread later sets `succeeded`. `PARSE_ATTEMPTS` is defined twice. | Derive the cutoff from the settings or add a total-run deadline. | NEEDS-INVESTIGATION (theoretical) |
| REL-14 | LOW | `routes/artifact_studio.py`, `brd.py`, `answers.py`, `context.py` (`BackgroundTasks.add_task`); `prd_runs.py:169` | Sync background jobs run in Starlette's default threadpool (about 40 threads) together with request handlers; a few multi-minute agent runs plus MoM calls (REL-03) delay all sync endpoints. | A dedicated executor for agent jobs, or a queue later. | NEEDS-INVESTIGATION |
| REL-15 | LOW | `backend/app/services/chunk_mapping_service.py:105,284-288`; `mapping_validation_service.py:205-212` | Each batch of 20 chunks reloads the full `content_text` (`NVARCHAR(MAX)`) of every involved document for an offset self-check that compares a slice of the chunk with its own source. | `SUBSTRING` the needed slice, or drop the full-text load. | CONFIRMED |
| REL-16 | LOW | `backend/app/services/mapping_validation_service.py:136-139` | `chunk_id not in chunk_by_id` raises `TypeError` for an unhashable agent value, so the whole batch is marked `FAILED` although the file says bad items are dropped individually. | Check `isinstance(chunk_id, int)` first. | CONFIRMED |
| REL-17 | LOW | `backend/app/services/agent_client.py:228-229`; `agent_reply.py:54-62,100-111`; `mom_response.py` (`ast.literal_eval`) | Agent responses have no size cap; `raw_decode` at every `{` is roughly quadratic; `ast.literal_eval` catches only `ValueError` and `SyntaxError`, so a deeply nested string raises `RecursionError` or `MemoryError` as a 500. | Cap the read; catch `RecursionError` and `MemoryError`. | NEEDS-INVESTIGATION |
| REL-18 | LOW | `backend/app/services/chunk_mapping_service.py` (no `deleted_at` check); `mapping_query_service.py` `_mapping_rows` | A source deleted while its chunks are `IN_PROGRESS` has its mappings deactivated first; `_save_success` can then insert new active mappings for chunks of a deleted source, and `_mapping_rows` does not filter `deleted_at`. | Re-check `deleted_at` before saving; filter in `_mapping_rows`. | NEEDS-INVESTIGATION (timing window) |

### Database and migrations

| ID | Sev | Location | Problem and impact | Fix | Status |
|---|---|---|---|---|---|
| DB-05 | LOW | `008_mapping_agents_and_evidence.py:122,124`; `019_prd_artifact.py:191-193`; `022_user_checkpoints.py` (end, `pass`); `011` (does not restore NOT NULL); `013_checkpoint_answer_rules.py:57-62` | Several downgrades are broken or incomplete: 008 drops columns that still have default constraints (SQL Server rejects that, unlike 009 and 013 which look the constraint up); 019 deletes `agent_runs` before `project_artifacts`, so it fails if PRD runs exist; 022 is a documented no-op; 013's upgrade raises if the answer tables hold data. Only the 023 downgrade was exercised. | Add `mssql_drop_default=True` or a lookup to 008; reorder 019; state clearly which migrations are one-way. | CONFIRMED by reading (not executed) |
| DB-06 | LOW | `backend/app/db/models.py:491-493` (`ck_mapping_evidence_length`); migration 008 | `evidence_end_char - evidence_start_char = LEN(evidence_quote)` compares Python code-point offsets with SQL `LEN`, which counts UTF-16 units unless the collation is `_SC`. A quote containing an emoji or other non-BMP character would fail the INSERT; the whole batch fails and retries fail the same way. | Compare with `DATALENGTH(evidence_quote)/2` or drop the check and rely on application validation. | NEEDS-INVESTIGATION (test an INSERT on the real collation) |
| DB-07 | LOW | `models.py:453` (`context_checkpoint_mappings.project_id`), `:665-670` (`proposal_evidence`), `:732` (`checkpoint_answer_evidence`), `:592-596` | Derived columns are stored with no consistency constraint: a chunk from one project can be mapped under another project's row; `proposal_evidence.context_chunk_id` and `.mapping_id` can disagree; `project_checkpoint_answers.current_answer`, `status` and `approved_*` mirror the latest version. Tenant isolation for mappings is a code convention, not a database guarantee. | Composite foreign keys where cheap, or drop the redundant column. | CONFIRMED (design observation) |
| DB-08 | LOW | `backend/alembic/env.py:43`; `models.py:143` | `compare_server_default` is off and there is no `MetaData(naming_convention=...)`. Five CHECK constraints (`ck_agent_runs_status`, `ck_agent_runs_run_type`, `ck_agent_runs_attempt_count`, `ck_agent_runs_input_payload_json`, `ck_project_checkpoint_answers_status`) and `df_context_sources_source_type` exist only in migrations, and Alembic does not autogenerate CHECKs, so drift there is invisible. The model comment at `:143` says owner lists are sorted by creation time; they are sorted by `updated_at` (`project_service.py:48`). | Enable `compare_server_default`, add a naming convention, mirror the CHECKs in `__table_args__`. | CONFIRMED |
| DB-09 | LOW | `models.py:297,300`; migration 021 `_load`; `artifact_section_proposals` | `discovery_checkpoints.priority` has no CHECK; `config_json` has no `ISJSON` check (021 swallows invalid JSON); `artifact_sections.prompt` is plain text for BRD but a JSON string for PRD; `FILE_UPLOAD` sources may have NULL `blob_path`; there is no "one PENDING per section" unique index on `artifact_section_proposals` (the checkpoint proposals table has one); `ck_agent_runs_run_type` needs a migration per new run type. | Add the missing CHECKs and the filtered unique index where the service already enforces the rule. | CONFIRMED as observations |
| DB-10 | LOW | `models.py:64-69,97-98,122-125`; `answer_review.py:181`; `common.py:43`; `agent_client.py`; `mom_documents.py:34` | Mixed `DATETIME` (3.33 ms precision) on `users`, `refresh_tokens`, `password_reset_tokens` vs `DATETIME2` elsewhere; some timestamps serialised without a UTC marker (a browser reads them as local time; the frontend does not render `approved_at` yet, so this is latent); a mix of database-clock and application-clock values; local `datetime.now()` in log names and a display stamp. | One UTC serialiser; move the three auth tables to `DATETIME2`. | CONFIRMED |
| DB-11 | LOW | `models.py:486-489` (`ix_mapping_evidence_mapping_id`) | The index INCLUDEs `evidence_quote` and `reason` (`NVARCHAR(MAX)`), so every quote and reason is stored twice and each mapping insert pays for it. The existing analysis marks it "keep". | Compare index and table size with `sys.dm_db_partition_stats`; probably fine at 722 rows. | NEEDS-INVESTIGATION |
| DB-12 | LOW | `backend/app/db/cursor_pool.py`; `session.py:61-64` | Every query goes through a driver-level cursor-reuse wrapper (`__getattr__`/`__setattr__` pass-through, per-cursor state such as `fast_executemany` on reused cursors), and no test references it. A driver or SQLAlchemy upgrade could break it silently. | Unit tests with a fake DBAPI connection for reuse, failed-cursor discard and close. | CONFIRMED (no tests) |
| DB-13 | INFO | repository (no backup or recovery text); `startup.sh`; `backend/README.md:35,88` | No mention of backup, point-in-time restore or retention. Project delete is a hard delete and blobs are deleted best-effort, so after a point-in-time restore rows could point at deleted blobs. `startup.sh` does not run migrations and the README still says "001..003", so it is unclear how migrations reach production; nothing guards `alembic downgrade` against production. | Check the Azure SQL backup tier and blob soft-delete in the portal; document the migration step. | NEEDS-INVESTIGATION (cloud settings) |
| DB-14 | INFO | `DATABASE_OPTIMIZATION_IMPLEMENTATION_PLAN.md` (header, sections 1 and 2); `DATABASE_INDEX_ANALYSIS.md` section 6 and "not recommended" | The plan says "proposal only, nothing implemented" and "+3 created, -7 dropped", but migration 023 exists and drops 4 indexes (D1, D2, D3, D7; D4, D5, D6 were kept). The analysis says "nothing here has been applied", contradicting its own status table, and says the application never deletes users although `conftest.py:43-48` does. `models.py:224` says chunk rows are "never updated" but mapping updates their status columns. | Update the status lines. | CONFIRMED |
| DB-15 | INFO | `agent_run_chunks` (2 rows, no writer); `agent_runs.trigger_source_id` (never written); `artifact_section_checkpoints` (0 rows); `agent_runs.batch_id` | Dead schema that still costs migrations and reading time. | Drop or document when convenient. | CONFIRMED |

### Frontend

| ID | Sev | Location | Problem and impact | Fix | Status |
|---|---|---|---|---|---|
| FE-07 | LOW | `features/discovery/hooks/useDiscoveryProgress.ts:30`; `features/projects/components/ProjectFormModal.tsx:46`; `features/user-discovery/components/CheckpointReviewPanel.tsx:36-37`; `features/user-discovery/hooks/useUserDiscovery.ts:40`; unused imports in `app/(app)/layout.tsx:2`, `ContextLibrary.tsx:6`, `projectOverviewService.ts:5`, `serverProjectService.ts:4,5,8`; `<img>` at `DraftEditorView.tsx:167` | `npm run lint` exits non-zero: 4 errors (`react-hooks/set-state-in-effect`) and 8 warnings. Lint cannot gate anything until cleared. `CheckpointReviewPanel` re-seeds editable text in an effect, although `key={selected.checkpoint.id}` is already used. | Derive state from props or key on the proposal id; remove unused imports. | CONFIRMED (ran ESLint) |
| FE-08 | LOW | `features/user-discovery/components/ProposedAnswersDialog.tsx` (141 lines, no importer); `features/auth/components/LoginForm.tsx`, `SignUpForm.tsx`, `SocialAuthButton.tsx` (no importers; `/login` and `/signup` render `AuthLanding`); `features/project-overview/services/projectOverviewService.ts:5-6` (`getProjectOverview`, no callers) with `data/mockProjectOverview.ts` (sample text); `features/artifact-studio/data/placeholder-data.ts` (not imported); `features/project-overview/components/DiscoveryReadinessCard.tsx` (no importer); unused `public/*.svg` starter files | Dead code and mock data shipped to the bundle graph. The login and sign-up validation logic exists twice (`LoginForm` and `LandingSignInPanel`), a drift risk. **Verification note:** `FeaturedDiscoverySection` (imported by `ProjectOverview.tsx`), `AuthBrandPanel` and `WorkflowDiagram` (imported by `AuthShell`) are live; check each remaining project-overview card by name before deleting. | Delete after a per-file `grep`. | CONFIRMED (list verified item by item) |
| FE-09 | LOW | `components/ui/YetToBeDone.tsx` and `features/project-overview/components/YetToBeDone.tsx` (duplicate); `messageOf` in `MomAssistantView.tsx:54` and `useUserDiscovery.ts:16`; `formatBytes` (`MomAssistantView.tsx:58`) vs `formatFileSize` (`features/context/utils/fileValidation.ts:25`); `features/artifact-studio` imports `features/discovery` 19 times and `MarkdownPreview` from `mom-assistant`; two `Source` interfaces (`discovery.types.ts:26`, `context/types/source.ts:6`); raw `(--color-...)` arbitrary classes in about 20 files vs named token classes elsewhere | Duplication and cross-feature coupling; `PageStatus`, `class-names` and `MarkdownPreview` belong in `components/`. Two styling conventions conflict with the project's own design-system document. | Move shared pieces to `components/` and `lib/`; one convention for tokens. | CONFIRMED |
| FE-10 | LOW | `features/mom-assistant/components/MomAssistantView.tsx` (434 lines, 12 `useState`); `UserDiscoveryChecklist.tsx` (242); `DraftSectionContent.tsx` (234); `DraftEditorView.tsx` (224); `features/auth/styles/auth-landing.css` (1,578 lines) | Large components mixing several concerns. Readable, but hard to test. | Extract a `useMomGeneration` hook; split the largest when next touched. | CONFIRMED |
| FE-11 | LOW | `features/user-discovery/components/CheckpointReviewPanel.tsx:64-77` | Hand-built `role="dialog" aria-modal="true"` side panel focuses on open and handles Escape, but has no focus trap, no `inert` background and no focus restore. The shared `Modal` (native `<dialog>`) and form labelling are fine. | Use the shared `Modal` or add `inert` to the background. | CONFIRMED (no screen-reader test) |
| FE-12 | INFO | `app/styles/tokens.css:53` (the "Degular" font is never loaded; the app falls back to Segoe UI); `DraftEditorView.tsx:128`, `momService.ts:108` (`URL.revokeObjectURL` immediately after `click()`); `discovery/[pillar]/page.tsx` (`<Suspense fallback={null}>` gives a blank screen, static `<title>`); no `global-error.tsx` or `not-found.tsx`; `frontend/README.md` is unmodified create-next-app text; the MoM UI does not enforce the backend's 10-file limit (`mom.py:31`) | Small polish items. | Fix opportunistically. | CONFIRMED |

### Code quality, testing and API contract

| ID | Sev | Location | Problem and impact | Fix | Status |
|---|---|---|---|---|---|
| CQ-01 | LOW | `brd_service._call_and_parse` (`:590-606`) vs `prd_runs._call` (`:89-99`); refresh/as-of payload `brd_service.py:616-637` vs `prd_runs.py:110-136`; save-and-succeed tails `brd_service.py:765-769,789-793` vs `prd_runs.py:238-245,265-270`; `MAX_QUESTIONS` in `brd_agent_io.py:25` and `prd_agent_io.py:33`; `build_source_text` (`brd_agent_io.py:58-62`) vs the inner `blocks()` (`:76-80`); `_save_brd_input`/`_save_brd_reply` (`agent_client.py:77-120`) vs `_save_log` (`:147-154`); owner checks in `answers/common.py:22`, `context_service.py:359`, `brd_service.py:123`, `mapping_query_service.py:35`, `project_service`; `_proposal_view` (`brd_service.py:1275-1285`) vs `_section_dict` (`:1255-1266`); `user_context.pillar_agents` (`:103`) vs `pillar_dispatch_service._pillar_agents` (`:313`) | Duplicated logic that has already diverged (REL-12). | Consolidate after CQ-02; the owner check can be one dependency. | CONFIRMED |
| CQ-03 | LOW | `user_context.pillar_agents` (never called); `brd_service.BRD_AGENT_CODE` (`:77`, unused); duplicate import line `answer_pipeline.py:47`; legacy `routes/brd.py` plus `list_versions`/`get_version` (`brd_service.py:1095-1143`) overlapping the artifact-studio code | Dead or superseded backend code. | Delete after a `grep`. | CONFIRMED |
| CQ-04 | LOW | `brd_service.py:87,574,586`; `prd_runs.py:42`; `agent_client.py` (`RETRY_WAITS_SECONDS`); `MAX_REFRESH_CHAIN`; `PREFETCH_WORKERS` (BRD hardcodes 4, PRD uses settings); `MAX_FILES = 10`; status strings (`"running"`, `"PENDING"`, `"APPROVED"`) repeated across modules; `chunk_mapping_service.py:109` relies on the model's `server_default="checkpoint_mapping"` for `run_type` while `scripts/dispatch_mapping_runs.py:50` filters on that string; `run_brd_job` compares `code == "PRD"` | Magic values scattered across files. | Settings for tunables, shared constants or enums for statuses. | CONFIRMED |
| CQ-05 | LOW | `context_service.py:11` ("OCR for PDF and images"; `extractors.py` rejects scanned PDFs); `file_types.py:51` ("PNG, or JPG", only PDF/DOCX/TXT/MD allowed) and the `extractor` comment still saying "ocr"; `chunk_mapping_service.py` ("Never raises", see REL-01); `pillar_dispatch_service.py` ("agents do not exist yet"); `backend/.env.example:44` sets `BRD_AUTO_REFRESH=true` while the code default is `False` (`config.py:123`) | Stale comments and an example file that silently turns on an agent call per approved answer. | Correct the comments; set the example to `false`. | CONFIRMED |
| TST-05 | LOW | `backend/startup.sh:4-16` | The script installs `msodbcsql18` from packages.microsoft.com on every cold start if missing, so start-up depends on external network access and is slow; one worker (`-w 1`); `--forwarded-allow-ips "*"`; no migration step. | Bake the driver into a container image; document the single-worker requirement; run migrations as an explicit deploy step. | CONFIRMED (not run) |
| TST-06 | LOW | `backend/README.md:35,45-57,88`; `README.md`; `frontend/README.md` | The backend README stops at migrations 001 to 003 and lists only `/api/auth/*` (the repo has 23 migrations and ten route groups); the root README has no environment-variable list or deployment notes; the frontend README is boilerplate; the tests' dependency on the real database is undocumented. | Rewrite the READMEs from the current code. | CONFIRMED |
| TST-07 | LOW | `backend/tests/test_projects.py:24-60` vs `conftest.py` | Re-implements `SignedInUser` and `make_user` that `conftest.py` already provides. A stale `tests/__pycache__/test_user_discovery.cpython-314-pytest-9.0.3.pyc` shows a deleted test file (untracked, harmless). | Use the shared fixtures. | CONFIRMED |
| API-01 | INFO | `backend/app/schemas/*` and FastAPI default validation; `POST /sources`; chunk-creation routes; `mapping_query_service.list_content_mappings` (`:24`, `load_owned_content`) | Validation errors return FastAPI's `{"detail":[...]}` while every other error is `{"detail":{"code","message"}}`, so clients must handle both. `POST /sources` returns 201 even if extraction failed, and chunk creation returns 200 or 201 (both documented in code). `list_content_mappings` does not filter soft-deleted sources while the chunk list does. | Register a validation-error handler that emits the common shape. | CONFIRMED |

---

## 7. Frontend Issues

Full entries are in sections 5 and 6. The frontend is in better condition than the backend operationally (strict TypeScript, zero `any`, zero `console.*`, clean `tsc`, zero audited vulnerabilities), and its problems are mostly leftovers and consistency.

| Theme | IDs |
|---|---|
| Placeholder and mock data reaching users | FE-01, FE-02, FE-08 |
| Polling and request volume | FE-03 (plus F1, F2, F3, F7 in the existing plan) |
| API client and session handling | FE-04, FE-05, FE-06, SEC-15 |
| Tooling | FE-07 |
| Duplication and coupling | FE-09, FE-10 |
| Accessibility | FE-11 |
| Polish | FE-12, SEC-12 (headers) |

Cleanly handled and not worth changing: HttpOnly cookies with no client-side token access; one shared in-flight refresh promise (`lib/api/client.ts:97-109`) with a backend grace window for cross-tab races; `proxy.ts` that treats cookie presence as optimistic and lets the server layouts re-verify; a Markdown preview with no HTML sink; non-polling hooks that use cancellation flags.

## 8. Backend Issues

| Theme | IDs |
|---|---|
| Crash recovery and stuck state | REL-01, REL-02, REL-13, REL-18 |
| Concurrency and races | REL-04, REL-05, REL-09, REL-14 |
| External agent calls | REL-03, REL-10, REL-16, REL-17, SEC-16 |
| Wasted work and dead features | REL-06, REL-07, REL-15 |
| Logic divergence | REL-11, REL-12 |
| Session and pool | REL-08 |
| Structure | CQ-01, CQ-02, CQ-03, CQ-04, CQ-05 |
| API contract | API-01 |

## 9. Database Issues

| Theme | IDs |
|---|---|
| Migration integrity and process | DB-01, DB-03, DB-05, DB-08, DB-13 |
| Destructive operations | DB-02, TST-02 |
| Data retention and integrity | DB-04, DB-06, DB-07, DB-09 |
| Timestamps | DB-10 |
| Index and storage design (beyond the existing analysis) | DB-11 |
| Untested infrastructure | DB-12 |
| Documentation and dead schema | DB-14, DB-15 |
| Pool and faults | REL-08 |

The revision chain was checked: it is linear with one head, every `down_revision` matches, and no migration imports application code. A name-by-name comparison found every named object in `models.py` present in the migrations.

## 10. Performance Issues

Only measured or code-verified items are listed. No timing improvement is claimed.

| Item | Evidence | IDs |
|---|---|---|
| Full-overview requests (3 to 4 per page load, polled every 3 s and 15 s) and 7+N queries each | Existing plan | **Already covered** by `DATABASE_OPTIMIZATION_IMPLEMENTATION_PLAN.md` (B1, B2, F1, F2, F3). Not repeated. |
| N+1 in BRD and PRD generation (about 25 + 25 + 25 statements per run) | `brd_service.py:365-375,814-820` | REL-06 |
| Full document text reloaded for every batch of 20 chunks | `chunk_mapping_service.py:105,284-288` | REL-15 |
| Outbox writes and three extra queries after every batch for agents that do not exist | `chunk_mapping_service.py:190-200` | REL-07 |
| Polling with no abort, no hidden-tab pause and no cap | hooks listed in FE-03 | FE-03 |
| Pool defaults with a single worker and a shared threadpool | `session.py:37-40` | REL-08, REL-14 |
| Unbounded upload parsing and unbounded request fields | `extractors.py`, schemas | SEC-04, SEC-06 |
| Large index INCLUDE of two `NVARCHAR(MAX)` columns | `models.py:486-489` | DB-11 |

What was **not** found to be a problem: the cursor-reuse pool and the one-round-trip-per-query work are deliberate and measured, and the database is small (largest table 722 rows), so indexes are not today's bottleneck. Caching and extra infrastructure are **not recommended**; the cheaper wins are fewer requests and fewer queries.

## 11. Security Issues

| Theme | IDs |
|---|---|
| Missing authentication on a route | SEC-01 |
| Sensitive data in the repository and on disk | DATA-01, REL-07 |
| Secrets and defaults | SEC-02, SEC-03, SEC-15 |
| File handling and input limits | SEC-04, SEC-06 |
| Rate limiting and abuse | SEC-05 |
| Account model | SEC-08, SEC-09, SEC-10 |
| Transport and headers | SEC-07, SEC-12, SEC-13 |
| Information disclosure | SEC-11 |
| Dependencies | SEC-14 |

### Route-by-route authorization table

"Owner" means the project or content is checked against `Project.owner_id == user.id` and a foreign id gives 404.

| Route | Authentication | Ownership check | Verdict |
|---|---|---|---|
| `POST /api/auth/signup` | public | n/a | open registration, no rate limit (SEC-05, SEC-10) |
| `POST /api/auth/login` | public, 5/min/IP | n/a | limit may be bypassable (SEC-05) |
| `POST /api/auth/logout` | refresh cookie | revokes own token | OK |
| `POST /api/auth/refresh` | refresh cookie | token row | OK (rotation and reuse detection) |
| `POST /api/auth/forgot-password` | public, 3/min/IP | n/a | OK |
| `POST /api/auth/reset-password` | one-time token | token row | OK (384-bit token, no rate limit) |
| `GET /api/auth/me` | CurrentUser | self | OK |
| `POST`, `GET /api/projects` | CurrentUser | owner (filters by `owner_id`) | OK |
| `GET`, `PATCH`, `DELETE /api/projects/{id}` | CurrentUser | owner | OK |
| `POST`, `GET /api/projects/{id}/sources` | CurrentUser | `_require_project` | OK |
| `POST .../sources/{sid}/reprocess`, `DELETE .../sources/{sid}` | CurrentUser | project plus `source.project_id` match | OK |
| `POST`, `GET /api/projects/{id}/notes`; `GET`/`PATCH .../notes/{sid}` | CurrentUser | project plus source in project | OK |
| `POST`, `GET /api/context-content/{cid}/chunks` | CurrentUser | `load_owned_content` (join to project owner) | OK |
| `GET /api/context-content/{cid}/mappings` | CurrentUser | `load_owned_content` | OK (soft-deleted not filtered, API-01) |
| `GET /api/projects/{id}/mappings` | CurrentUser | owner | OK |
| `POST /api/context-content/{cid}/chunks/map` | CurrentUser | `load_owned_content` | OK |
| `/api/projects/{id}/brd/*` (11 routes) | CurrentUser | `_owned_project`; proposals joined to project; runs filtered by `project_id` | OK |
| `/api/projects/{id}/artifact-studio`, `/artifacts/*` (9 routes, incl. export) | CurrentUser | `brd_service._owned_project` | OK |
| `/api/projects/{id}/user-discovery/*` (5 routes) | CurrentUser | `require_owner`; proposal joined to `project_id` | OK |
| **`POST /api/mom/transcripts`** | **none** | n/a | **FAIL (SEC-01)** |
| `POST /api/mom/minutes`, `/detailed-summary`, `/download` | CurrentUser | stateless | OK for authorization; unbounded input (SEC-06) |
| `POST /api/mom/attach` | CurrentUser | `create_note` calls `_require_project` per id; foreign ids come back as `"ok": false` with the 404 message | OK |
| `GET /`, `GET /health` | public | n/a | fine (TST-04 for `/health`) |

No IDOR was found on any project-scoped route. Child ids are always joined back to the project in the URL.

## 12. Code Quality and Technical Debt

| Theme | IDs |
|---|---|
| God module and private-function coupling | CQ-02 |
| Duplicated logic that has begun to diverge | CQ-01, REL-11, REL-12 |
| Dead code and dead schema | CQ-03, FE-08, DB-15, REL-07 |
| Magic values | CQ-04 |
| Stale comments and docs | CQ-05, DB-14, TST-06, FE-12 |
| Documentation drift between code, migrations and database | DB-01, DB-03, DB-08 |

A pattern worth naming: several modules carry comments describing a state that no longer exists ("agents do not exist yet", "OCR", "Never raises", "never updated"). The explanatory style of the code is a strength, so stale comments are more misleading here than in a sparsely commented codebase.

---

## 13. Testing and Production Readiness

### What exists

19 backend test files (3,234 lines): projects CRUD, source upload and delete, chunking, mapping and validation, agent I/O contracts, answer flow, checkpoint schema, project delete. External systems (blob storage, Agent5i) are faked, mapping background tasks are monkeypatched off, and each test uses unique users. Cross-user 404 checks exist for projects, sources, chunks, mappings, delete and (at service level) answers. `tsc` is clean and the frontend audit reports no vulnerabilities.

### What is missing before production

| Area | Gap | IDs |
|---|---|---|
| Automation | No CI, no build, no lint gate, no container, no migration job | TST-01 |
| Test safety | Tests write to the shared Azure SQL dev database with no guard | TST-02 |
| Coverage | No auth tests, no route-wide 401/404 matrix, no upload-limit tests, no MoM tests, no frontend tests, no cursor-pool tests | TST-03, DB-12 |
| Observability | No structured logs, request ids, error tracker or DB-aware health check | TST-04 |
| Deployment | Driver installed at start-up, one worker, no migration step, secure defaults off unless `ENVIRONMENT=production` | TST-05, SEC-03 |
| Recovery | No restart recovery for background work; no backup or restore documentation; one-way migrations not labelled | REL-01, REL-02, DB-05, DB-13 |
| Fresh-environment build | Migrated database differs from the working one | DB-01 |
| Documentation | READMEs out of date | TST-06 |
| Frontend quality gate | Lint fails | FE-07 |

---

## 14. Missing or Recommended Backend Comments

No comments were added during the audit. Add comments only where they explain **why**; the entries below say what each comment should record. The codebase's existing commenting style is good, so these are targeted gaps.

| File and function | What the comment should explain |
|---|---|
| `backend/app/services/brd_service.py` `refresh_brd` (`:552`) | Why the trigger is `"auto"` and how it differs from `TRIGGER_REFRESH` (REL-11); why the chain is capped by `MAX_REFRESH_CHAIN`. |
| `brd_service.py` `_run_regenerate` (`:749`) | Why up to three escalating prompt prefixes are tried, and why the loop stops on `complete` or when there are no facts. |
| `brd_service.py` `_run_generate` and `prd_runs.run_generate` | Why `db.commit()` runs before the agent call and why section objects are **not** refreshed after it (REL-04). This is a decision that will cause a bug if someone "fixes" it unaware. |
| `backend/app/services/answers/answer_pipeline.py` `lock_for`, `is_running` | Why an in-process lock is used and that it assumes a single worker (REL-05). |
| `answers/answer_review.py` `approve_proposal` | The optimistic-concurrency rule: `base_version_number` is compared with `latest` (the `STALE_PROPOSAL` rule) and how versions relate to `current_answer`. |
| `backend/app/services/agent_reply.py` `find_json_object` vs `find_json_objects` | Why one prefers `UNWRAP_KEYS` and the other returns every match, and why the stricter `normalize_agent_response` picks the richest candidate. |
| `backend/app/services/mom_response.py` `_find_answer` | Why `final` and `output` keys are tried first and `messages` last, and why `inputvariables` and `sourcefiles` are skipped (to avoid returning the prompt). |
| `backend/app/services/chunk_mapping_service.py` `run_mapping_job` | That a stale `IN_PROGRESS` is never reclaimed and what that implies (REL-01); correct the "Never raises" claim. |
| `answers/user_agent.py` `_unwrap`, `final_output` | Why `MAX_UNWRAP_DEPTH = 4` and which platform layers each level corresponds to. |
| `backend/app/services/context_chunk_service.py` `_chunk_content` (`:97-98`) | That committing `processing` before chunking leaves a stuck status if the process dies. |
| `backend/app/db/cursor_pool.py` | The measured reason (round trips to Azure SQL) and which driver behaviours it relies on, so an upgrade can be checked against them. |
| `backend/app/db/session.py` `expire_on_commit=False` (`:~64`) | Why attributes are intentionally not expired and the consequence for long-running jobs (REL-04). |
| `backend/alembic/versions/022_user_checkpoints.py` | That the working database was edited by hand and which statements make a fresh build match it (DB-01). |
| `backend/app/core/rate_limit.py` and `startup.sh` | That the in-memory limiter and process-local locks require exactly one worker. |

**Comments to correct rather than add:** `context_service.py:11`, `file_types.py:51`, `models.py:143` and `:224`, `pillar_dispatch_service.py`, and `.env.example:44` (see CQ-05, DB-08, DB-14).

---

## 15. Recommended Architecture Improvements

Every item has a concrete trigger in this report. None adds infrastructure that the code does not already need.

1. **Add an application start-up sweep (one function, called from a FastAPI lifespan hook).** It resets stale `IN_PROGRESS` chunks and stale `running` `agent_runs` (REL-01, REL-02). It also states the single-worker assumption in code (REL-05). This is the single highest-value structural change.
2. **Replace the process-local run lock with the same filtered-unique-index pattern BRD/PRD already use** (REL-05). This removes the hidden "exactly one worker" requirement and costs one migration.
3. **Add a global exception handler** that maps `IntegrityError` to 409 and `DBAPIError` to 503, and a validation-error handler that emits the common error shape (REL-08, REL-09, API-01).
4. **Split `brd_service.py` into run lifecycle, store and BRD runners** (CQ-02), then collapse the BRD and PRD duplicates (CQ-01). Do this after the behaviour bugs are fixed so that the split does not hide them.
5. **Move MoM generation to the same background-run model** as BRD and PRD (REL-03), so every agent call has one retry, timeout and recovery path. At the same time, put `call_user_agent` through `call_with_retry` (REL-10).
6. **Make environments reproducible:** commit 022 and 023 (DB-03), fix 022 for fresh builds (DB-01), add a Dockerfile with the ODBC driver baked in, a migration job and a test database (TST-01, TST-02, TST-05).
7. **Frontend:** one shared fetch helper with refresh for blobs and uploads (FE-04), a `useVisiblePolling` helper (FE-03), real project data in place of placeholders (FE-01, FE-02), and a negative-lookahead proxy matcher (FE-05). Move `PageStatus`, `class-names` and `MarkdownPreview` to `components/` (FE-09).
8. **Decide the retention policy for deleted sources and agent logs** (DB-04, DATA-01) rather than keeping data "just in case".

What **not** to do: no rewrite of the working authentication or ownership code, no caching layer, no job-queue product yet, and no microservice split. A queue becomes justified only if the application needs more than one worker, which would first require items 1 and 2.

---

## 16. Prioritized Remediation Roadmap

### Phase 1: Issues that could compromise the application or its data (do first, each is small)

| Order | ID | Action | Depends on |
|---|---|---|---|
| 1 | SEC-01 | Add `CurrentUser`, streaming size limit and threadpool execution to `POST /api/mom/transcripts` | none |
| 2 | DATA-01 | Ignore `backend/logs/`; `git rm --cached` the tracked logs and three root-level artifacts; gate log writing; decide on a history purge | none |
| 3 | SEC-02, SEC-03 | Reject the example JWT secret; make production the default environment or fail on unsafe settings; set `BRD_AUTO_REFRESH=false` in the example (CQ-05) | none |
| 4 | TST-02 | Refuse to run tests unless the database name matches a test pattern | none |
| 5 | DB-02 | Guard `delete_all_projects.py` (`main()`, `--dry-run`, confirmation, production refusal) | none |
| 6 | DB-03 | Commit migrations 022 and 023 together with `models.py` | none |

### Phase 2: High-priority backend, frontend, database and architecture problems

| Order | ID | Action | Depends on |
|---|---|---|---|
| 7 | REL-01, REL-02 | Startup sweep; move pre-agent work inside the `try`; add `claimed_at` or reuse `updated_at` | Phase 1 item 6 (migrations committed) |
| 8 | TST-01 | CI with frontend checks, backend tests on a test database and a fresh-database migration job | TST-02, FE-07 |
| 9 | DB-01 | Fix 022 for fresh builds; assert 19 active User checkpoints in the CI migration job | TST-01 |
| 10 | TST-03 | Auth lifecycle tests, a route-wide 401/404 matrix, upload-limit tests | TST-02 |
| 11 | FE-07 | Clear the 4 lint errors and 8 warnings | none (do before item 8) |
| 12 | FE-01, FE-02 | Remove placeholder data from production paths; disable DATA/TECH cards | none |
| 13 | FE-04, FE-05 | `fetchWithRefresh` for blobs and uploads; widen the proxy matcher | none |
| 14 | SEC-04, SEC-05, SEC-06 | Archive and PDF limits; per-user limits on paid endpoints; input `max_length`; trusted-proxy configuration | SEC-01 (shared streaming helper) |
| 15 | REL-08 | Explicit pool settings, connect retry, global database error handlers | none |

### Phase 3: Performance, reliability and scalability

| Order | ID | Action | Depends on |
|---|---|---|---|
| 16 | Existing plan | Implement Phases 0 to 3 of `DATABASE_OPTIMIZATION_IMPLEMENTATION_PLAN.md` (overview N+1, summary endpoint, request de-duplication, indexes) | TST-01 so that the plan's own tests run in CI |
| 17 | FE-03 | Visible-only, non-overlapping, capped polling (coordinate with plan items F1, F3 and F7) | item 16 |
| 18 | REL-06, REL-15, REL-07 | Batch BRD/PRD reads; drop the full-text reload; turn the outbox off by default | none |
| 19 | REL-04, REL-09, REL-05 | Refresh sections after agent calls; `IntegrityError` to 409; DB-level run uniqueness | item 7 |
| 20 | REL-03, REL-10 | MoM as a background run; retry for the User Discovery agent | item 19 |
| 21 | DB-04 | Retention policy for soft-deleted sources | decision needed |
| 22 | FE-06, SEC-12, SEC-13 | Document production topology; add security headers; document the CSRF requirement | none |
| 23 | TST-04 | DB-aware `/health`, request ids, error tracking | none |

### Phase 4: Code cleanup, technical debt, documentation and tests

| Order | ID | Action | Depends on |
|---|---|---|---|
| 24 | CQ-02, CQ-01 | Split `brd_service.py`; remove BRD/PRD duplicates | items 7 and 19 |
| 25 | CQ-03, FE-08, DB-15, REL-11, REL-12 | Delete dead code and dead schema; reconcile divergent behaviour | item 24 |
| 26 | DB-05, DB-06, DB-07, DB-08, DB-09, DB-10, DB-11, DB-12 | Migration and schema tightening; cursor-pool tests | item 9 |
| 27 | FE-09, FE-10, FE-11, FE-12 | Consolidate duplicates; extract hooks; accessibility; polish | none |
| 28 | CQ-04, CQ-05, DB-14, TST-05, TST-06, TST-07, API-01 | Constants, comments, READMEs, container, shared fixtures, error shape | none |
| 29 | Section 14 | Add the listed comments | items 24 and 25 (so they describe the final code) |
| 30 | SEC-07 to SEC-11, SEC-14 to SEC-16, DB-13 | Remaining low-risk security and recovery items; confirm backups in the Azure portal | none |

---

## 17. Final Engineering Assessment

**Overall verdict: a well-built prototype-to-product codebase with a strong security core, held back by operational gaps and leftover prototype code. Roughly one focused sprint separates it from a safe first production release; two to three more would make it comfortable to maintain.**

**Strengths that should be protected:** the authentication and ownership model, the database constraints and filtered unique indexes, the discipline around committing before slow agent calls, distrust of agent output, a frontend with no tokens in JavaScript and no HTML injection sink, and the habit of explaining decisions in comments and plan documents.

**What is wrong, in order of consequence:**

1. One public route that should not be public (SEC-01).
2. Confidential client content in git history (DATA-01).
3. No recovery of background work after a restart, which can lock a project until someone runs SQL (REL-01, REL-02).
4. No CI, no container, and tests that write to the shared development database (TST-01, TST-02), together with no tests for authentication or most routes (TST-03). This is why items 1 and 5 can occur unnoticed.
5. Fresh environments would not match the working database (DB-01, DB-03).

**What is not wrong:** index design is adequate for the data size, the architecture is not over-engineered, the cursor-pool workaround is justified, and the dependency list is mostly sound (with the small issues in SEC-14). Several findings in this report are about the cost of a design choice that is reasonable today (one worker, in-process locks, background tasks) but is **undocumented and unguarded**. The fix in those cases is usually to make the assumption explicit and cheap to enforce, not to add infrastructure.

**Confidence and limits of this review.**
- Findings marked CONFIRMED were verified by reading the code. The highest-impact ones (SEC-01, DATA-01, SEC-02, FE-05, FE-01, DB-02, and the dead-code list) were re-checked directly after the parallel review, and two reviewer claims were **corrected** during that check (`FeaturedDiscoverySection`, `AuthBrandPanel` and `WorkflowDiagram` are live and were removed from the dead-code list).
- DB-01 and the downgrade findings in DB-05 are **static readings**; run them on a scratch database before relying on them.
- Nothing was executed against Azure SQL, no load test was run, and the production topology (proxy, worker count, cloud backups) is not visible from the repository. Items depending on that are marked NEEDS-INVESTIGATION.
- Framework versions in `requirements.txt` are newer than the reviewers could check against advisories; run `pip-audit` (SEC-14).
- Line numbers refer to the working tree on 2026-11-30, including uncommitted changes, and will shift as the files change.

**Recommended next step:** work through Phase 1 (six small changes, mostly one file each), then Phase 2 items 7 and 8, because crash recovery and CI make everything after them safer to change.
