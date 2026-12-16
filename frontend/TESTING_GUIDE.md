# Discovery Hub: End-to-End Testing Guide

This guide covers how to set up, run, debug and maintain the Playwright suite in `frontend/tests/`.

The suite tests the real application. The browser drives the Next.js frontend, and the frontend calls the real FastAPI backend and the real Azure SQL and Blob Storage. Nothing is mocked, except one clearly labelled network-failure test.

---

## 1. Prerequisites

| Requirement | Why | Check |
|---|---|---|
| Node.js (LTS) and npm | Runs Playwright and Next.js | `node -v` |
| Playwright browsers | Chromium, Firefox and WebKit | `npx playwright install` (once) |
| FastAPI backend on port **8000** | Every test that touches data | `curl http://localhost:8000/api/auth/me` returns 401 |
| Test account (see section 2) | Signed-in tests | `frontend/.env.test` filled in |

### Ports

- The frontend under test runs on **port 3001** (`http://localhost:3001`). That matches the backend's `FRONTEND_URL` and its CORS allow-list.
- Port 3000 may be taken on a developer machine by another Next.js server (for example one inside WSL). Do not point the suite at it. The suite checks the port it is given.

### Backend

```powershell
cd backend
venv315\Scripts\activate
uvicorn app.main:app --reload --port 8000
```

The suite does not start the backend. The global setup stops the run early, with a clear message, if the backend is not reachable.

---

## 2. Configuration

### 2.1 Create `frontend/.env.test`

```powershell
copy .env.test.example .env.test
```

Fill in the values. The file is git-ignored (`.env*`), so it never gets committed.

| Variable | Default | Purpose |
|---|---|---|
| `TEST_BASE_URL` | `http://localhost:3001` | Frontend under test. The dev server is started automatically if it is not already running. |
| `TEST_API_URL` | `http://localhost:8000` | Backend used by API tests and cleanup |
| `TEST_EMAIL` | none | Test account email |
| `TEST_PASSWORD` | none | Test account password |
| `TEST_RUN_AI` | `false` | `true` enables tests that call the external AI agent (MOM generation). They are slow and depend on the Agent5i service. |

### 2.2 The test account (prerequisite)

Signed-in tests need a dedicated account. Use a **non-production** account and never a personal one.

- Create it through the normal sign-up page, or have an administrator create it.
- It should belong to a development database. The suite creates and deletes projects, documents and notes under it.
- Put the credentials only in `.env.test`. They are never written in test files, logs or reports.

Without `TEST_EMAIL` and `TEST_PASSWORD`, every signed-in test is **skipped** and the report shows the reason. Nothing is reported as passed that did not run.

### 2.3 Login rate limit (important)

The backend limits login attempts to **5 per minute per IP** (`login_rate_limit` in `backend/app/core/config.py`). The suite makes one login during setup, and a few deliberate login attempts (tests tagged `@login-attempt`, Chromium only).

If you see HTTP 429 or "Request failed with status 429" in the login tests, wait a minute, or raise the limit for test runs in `backend/.env`:

```
LOGIN_RATE_LIMIT=60/minute
```

Remove it again when you finish. Do not change the limit in production.

---

## 3. Running the tests

All commands run from `frontend/`.

| Command | What it does |
|---|---|
| `npm run test:e2e` | Runs the full suite on Chromium, Firefox and WebKit |
| `npm run test:e2e:chromium` | Runs the suite on Chromium only (fastest) |
| `npm run test:e2e:headed` | Same as `test:e2e`, with visible browser windows |
| `npm run test:e2e:ui` | Opens the Playwright UI mode: pick, watch and re-run tests |
| `npm run test:e2e:debug` | Runs with the Playwright Inspector, stepping through each action |
| `npm run test:e2e:report` | Opens the last HTML report |
| `npm test` | Runs the Node unit tests (`tests/theme.test.mts`). Separate from the E2E suite. |

To run one file or test:

```powershell
npx playwright test tests/e2e/auth/login.spec.ts --project=chromium
npx playwright test -g "Forgot password"
```

Tags: tests whose title contains `@login-attempt` make real login requests. They run only on Chromium, to stay within the login rate limit.

---

## 4. Folder structure

```
frontend/
  playwright.config.ts          Projects, timeouts, reporters, web server, global setup/teardown
  .env.test.example             Template for test settings (copy to .env.test)
  TESTING_GUIDE.md              This file
  tests/
    setup/
      auth.setup.ts             Signs in once and saves the session (playwright/.auth/user.json)
      global-setup.ts           Checks the backend is up; warms the public pages
    teardown/
      global-teardown.ts        Deletes leftover "[QA-AUTO]" projects from crashed runs
    fixtures/
      index.ts                  Shared test object: page objects, seeded project, cleanup
    pages/                      Page Object Model classes (one per screen or panel)
    helpers/
      env.ts                    Reads and validates test settings
      backend-api.ts            Real API client for seeding, assertions and cleanup
      requests.ts               Records write requests (proves a bad form never reached the server)
    utils/
      names.ts                  Unique "[QA-AUTO]" names, unknown email addresses
      files.ts                  Upload payloads (in memory) and sample file paths
    test-data/                  Small synthetic sample documents (committed)
    e2e/
      auth/                     login.spec.ts, session.spec.ts
      navigation/               navigation.spec.ts
      dashboard/                dashboard.spec.ts
      projects/                 project-management.spec.ts
      documents/                context-library.spec.ts
      meetings/                 mom-assistant.spec.ts
      api-integration/          backend-api.spec.ts
    theme.test.mts              Node unit test for lib/theme.ts (run by npm test, not Playwright)
```

Generated output (git-ignored): `playwright/.auth/`, `test-results/`, `playwright-report/`.

---

## 5. Architecture

### 5.1 Page Object Model

Each class in `tests/pages/` wraps one screen or panel and owns its locators. Specs say what happens, and page objects say where it is on the screen.

| Class | Screen |
|---|---|
| `LoginPage` | Sign-in hero and sign-in panel (`/login`) |
| `StartChoiceModal` | "Where would you like to start?" after sign-in |
| `AppHeader` | Global header: platform switcher, Sign out |
| `DashboardPage` | `/dashboard`: greeting, Recent projects, Quick Access |
| `ProjectFormDialog` | Create and Edit project dialogs |
| `ProjectOverviewPage` | A project's workspace: tabs, Edit, Delete |
| `ContextLibraryPanel` | Project documents and notes (Add Files, Add Note, search, sources) |
| `MomAssistantPage` | `/mom-assistant` |

### 5.2 Fixtures

`tests/fixtures/index.ts` extends Playwright's `test`:

- **Page objects** (`loginPage`, `dashboardPage`, `projectOverview`, …) are created for each test.
- **`api`** is an authenticated backend client (uses the saved session).
- **`seededProject`** creates a project through the real API before the test and deletes it after.
- **`trackProject(id)`** registers any project a test creates through the UI, so it is deleted even if the test fails.

Import `test` and `expect` from `tests/fixtures` in specs, not from `@playwright/test`.

### 5.3 Authentication

- `auth.setup.ts` is a Playwright **setup project**. It logs in once through the real form and writes the session cookies to `playwright/.auth/user.json`. That file is only a starting point.
- **Refresh tokens are single-use.** If two places send the same refresh token, the backend treats the second as theft and revokes every session of the user, which makes later tests fail with 401 and land on the login page. So no two places share one token chain.
- Each Playwright **worker** logs in once through the API (`helpers/session.ts`) and keeps its own session. Before every signed-in test, the `signedInSession` fixture rotates that session and gives the browser the new cookies. When the page refreshed the session itself during the test, its cookies are taken back afterwards, so the worker's copy stays current.
- Tests that sign out, or force a token refresh, log in on their own in a fresh context. This keeps them from revoking the session shared by the other tests.
- Credentials are read from environment variables only. Nothing is hard-coded.

### 5.4 Test data

- Every record the suite creates is named with the prefix `[QA-AUTO]`.
- Fixtures delete what each test creates. The global teardown deletes any `[QA-AUTO]` project left by a crashed run.
- Only names with the prefix are deleted. Real projects are never touched.
- Upload tests use in-memory files, so nothing large is written to disk. The sample documents in `test-data/` are small and synthetic.

### 5.5 Browser projects

| Project | Depends on | Notes |
|---|---|---|
| `setup` | none | Signs in once (matches `*.setup.ts`) |
| `chromium` | `setup` | Runs everything, including `@login-attempt` tests |
| `firefox` | `setup` | Skips `@login-attempt` tests (rate limit) |
| `webkit` | `setup` | Skips `@login-attempt` tests (rate limit) |

Retries: 1 locally, 2 in CI. Traces are kept on the first retry. Screenshots and videos are kept on failure.

### 5.6 Locator policy

Prefer, in order: `getByRole`, `getByLabel`, `getByPlaceholder`, `getByText`, `getByTestId`. Locators follow what the user sees, such as a button name or a form label.

No `data-testid` attributes were added to the application. Every control the suite uses has an accessible name or label.

---

## 6. Debugging failures

1. **Read the report.** `npm run test:e2e:report`. Each failure has the error, a screenshot and, on retry, a trace.
2. **Open a trace.** `npx playwright show-trace test-results/<test-folder>/trace.zip` replays every action, network call and DOM snapshot.
3. **Run one test with the Inspector.** `npx playwright test <file> -g "<name>" --debug`.
4. **Watch it run.** `npm run test:e2e:headed -- -g "<name>"`.
5. **Check the backend.** Look at the uvicorn console. The API tests also show the raw response bodies in their failure messages.

Common causes:

| Symptom | Likely cause | Fix |
|---|---|---|
| "The FastAPI backend is not reachable" | Backend not running | Start uvicorn on port 8000 |
| Many tests "skipped" with the credentials message | `.env.test` missing or empty | Section 2.2 |
| "Request failed with status 429" | Login rate limit (5/min) | Section 2.3 |
| First test on a page times out | Dev server compiling the route | Re-run. Global setup warms the public pages. |
| Tests pass locally, fail in another browser only | Browser-specific timing | Use the trace; prefer auto-waiting assertions |

---

## 7. Maintaining the suite

- **When a label or button text changes**, update the page object in `tests/pages/`, not the specs. The specs should not need to change.
- **Add a new screen** as a page object in `tests/pages/`, then expose it as a fixture in `tests/fixtures/index.ts` if several specs need it.
- **Add a new test** to the matching folder under `tests/e2e/`. Give it a title that says what the user sees. Use `seededProject` or `trackProject` for any data it creates.
- **Never** add `waitForTimeout` or fixed sleeps. Use an assertion that waits, or `expect(...).toPass()` when a click must be retried until its effect shows.
- **Never** write real credentials, tokens or personal data into a spec, fixture or report.
- **Known bugs** are marked with `test.fail(true, "<reason>")`, so the suite stays green and the bug stays visible. Delete the marker when the bug is fixed; the test then runs as a normal test.

---

## 8. Coverage

Status key: **Covered** (test exists and passed in this environment), **Covered, needs credentials** (test exists; runs only with `TEST_EMAIL`/`TEST_PASSWORD`), **Not covered** (feature missing or not reliably testable).

### A. Authentication

| Scenario | Status |
|---|---|
| Sign-in page: hero, then the sign-in panel | Covered |
| Required-field errors, malformed email (no backend call) | Covered |
| Show/hide password | Covered |
| Forgot password link | Covered |
| Sign-up page fields and validation (no backend call) | Covered |
| Unknown email offers account creation (real backend) | Covered (`@login-attempt`) |
| Wrong password shows backend message (real backend) | Covered, needs credentials (`@login-attempt`) |
| Valid sign-in, start choice, Discover goes to dashboard | Covered, needs credentials (setup project) |
| Build option shown and does not navigate | Not covered as a test (see section 9) |
| Logout, session persistence, new tab | Covered, needs credentials |
| Expired access token refreshed silently | Covered, needs credentials (`@login-attempt`) |
| Unauthorized access, protected routes redirect | Covered |
| Session expiry after the refresh token expires | Not covered (30 days, not practical) |

### B. Navigation

| Scenario | Status |
|---|---|
| Platform switcher, Discovery Platform navigation | Covered, needs credentials |
| Quick Access, browser back and forward, MoM Back button | Covered, needs credentials |
| Project tabs (Overview, Discovery Hub, Artifact Studio), Home link | Covered, needs credentials |
| Direct URL, refresh, unknown project id, unknown route | Covered, needs credentials (unknown route for anonymous visitors is covered) |
| Quick Access "Exports" card | Known bug, see section 9 |

### C. Dashboard

| Scenario | Status |
|---|---|
| Recent projects, Open workspace, greeting with first name | Covered, needs credentials |
| Project card details, "Read more" dialog | Covered, needs credentials |
| Quick Access cards | Covered, needs credentials |
| Search, filters, sorting, pagination | Not covered: the dashboard has none |
| Empty state | Not covered: needs an account with no projects |
| Loading skeleton, error boundary | Not covered: cannot be triggered without breaking the backend |

### D. Projects

| Scenario | Status |
|---|---|
| Create form: required fields, name length, description length, date order | Covered, needs credentials |
| Unsupported file in the documents step | Covered, needs credentials |
| Cancel creates nothing; successful create opens the overview | Covered, needs credentials |
| Edit: rename, empty name, date order | Covered, needs credentials |
| Delete: cancel, and confirm removes it from dashboard and API | Covered, needs credentials |
| Project search, filter, status | Not covered: not implemented |

### E. Documents (context library)

| Scenario | Status |
|---|---|
| Upload a supported document; backend lists it | Covered, needs credentials |
| Unsupported type, empty file, file over 20 MB: refused, nothing sent | Covered, needs credentials |
| Mixed selection: valid accepted, invalid refused | Covered, needs credentials |
| Remove deletes the source (UI and API) | Covered, needs credentials |
| Search narrows sources | Covered, needs credentials |
| Note: required fields; saved note appears | Covered, needs credentials |
| Network failure during upload shows a message (simulated) | Covered, needs credentials |
| Preview, download of documents | Not covered: not implemented |
| Upload progress percentage | Not covered: source uploads show a status label, not a percentage. The MOM upload has a progress bar, but it is too brief to assert reliably. |

### F. MOM and summary

| Scenario | Status |
|---|---|
| Input modes, Generate enabled only with input | Covered, needs credentials |
| Unsupported, empty and oversized transcripts refused, nothing sent | Covered, needs credentials |
| Remove selected file | Covered, needs credentials |
| Minutes and detailed summary from pasted text, Word download | Covered, needs credentials and `TEST_RUN_AI=true` |
| Summary tab from an uploaded transcript | Covered, needs credentials and `TEST_RUN_AI=true` |
| Backend processing failure, invalid transcript content | Not covered: cannot be triggered deterministically |
| Attach to projects | Not covered |

### G. Backend API integration

| Scenario | Status |
|---|---|
| 401 UNAUTHENTICATED for anonymous callers (projects, me, project lookup) | Covered |
| 422 validation errors (signup payload) | Covered |
| 404 PROJECT_NOT_FOUND; 422 INVALID_DATE_RANGE; empty name 422 | Covered, needs credentials |
| Full project lifecycle through the API | Covered, needs credentials |
| Unsupported upload rejected through the API | Covered, needs credentials |
| CORS for the frontend origin; proxy redirect for anonymous `/dashboard` | Covered |
| 403 Forbidden | Not covered: the backend has no resource-level 403 path to exercise |
| 500 Internal server error, timeouts | Not covered: cannot be triggered without faults |

### H. Form validation

Covered on the sign-in, sign-up, create project, edit project, note and MOM forms (required, length, date order, unsupported types, empty files, oversized files, cancel, successful submit, backend errors). Duplicate-submission protection is not covered.

---

## 9. Known application issues found

These are recorded for the team. They are not fixed in this change.

1. **Quick Access "Exports" card leads to a 404.** `ROUTES.exports` is `/exports`, but no route exists for it under `app/`. The test `the Quick Access Exports card opens the Exports page` is marked `test.fail` until this is resolved.
2. **`/login` does not open the sign-in form directly.** `app/(landing)/login/page.tsx` renders `<AuthLanding />` without `initialMode="signin"`, so visitors first see the hero. The `AuthLanding` comment says `/login` opens on sign-in. The suite clicks **Get Started** and works either way.
3. **Build Platform is shown but unavailable.** `NEXT_PUBLIC_BUILD_PLATFORM_URL` is not set, so the Build entry in the platform switcher is disabled. The Build option in the start-choice dialog does not navigate yet. This is expected, and the suite accepts either state.

---

## 10. Remaining gaps and prerequisites

- **Signed-in tests need a test account.** Without `TEST_EMAIL` and `TEST_PASSWORD`, the signed-in tests are skipped with the credentials reason. See section 2.2.
- **Last full run (all three browsers, with credentials, `TEST_RUN_AI=false`):** 236 passed, 0 failed, 6 skipped. The 6 skips are the AI-agent MOM tests (2 tests × 3 browsers), which need `TEST_RUN_AI=true`.
- **Known open item:** the teardown step sometimes logs `REFRESH_REUSED` when it tries to use the stored session file. Its cleanup of leftover `[QA-AUTO]` projects is skipped in that case. Each test still removes the projects it creates.
- **CI.** The only Playwright workflow is at `frontend/.github/workflows/playwright.yml`. GitHub reads workflows only from the repository-root `.github/`, so this file never runs. To run the suite in CI you also need a running backend, a database, and the test secrets stored as CI secrets.
- **AI tests** run only with `TEST_RUN_AI=true`, and need the external Agent5i service.
- **Accessibility scans, visual regression and performance budgets** are not part of this suite.
