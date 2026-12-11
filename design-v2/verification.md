# Verification

Evidence collected for v2. Commands were run from `frontend/` unless stated.

## 1. Production build

- Baseline (untouched branch): **PASS**, 18 routes (`00-recon-build.log`).
- After v2: **PASS**, 19 routes including the new `/styleguide`
  (`next build`, Next.js 16.4.5 + Turbopack, TypeScript clean).
- One build failure was found and fixed during the work: the node test imports
  `../lib/theme.ts`, so `allowImportingTsExtensions` was enabled in `tsconfig.json`
  (`noEmit` is already true).

## 2. Lint

- `npm run lint` was run before and after. The repository has pre-existing errors
  (`react-hooks/set-state-in-effect` in discovery/user-discovery hooks and project modals,
  unescaped entities in `CheckpointReviewPanel`, unused imports in other files).
- Baseline: **16 problems (8 errors, 8 warnings)**. After v2: **15 problems (7 errors, 8
  warnings)**. No file added by v2 appears in the report; the one error that disappeared was
  the initial ThemeProvider version's `set-state-in-effect`, which was rewritten with
  `useSyncExternalStore`.

## 3. Unit tests

- `npm test` (`node --test tests/`): **4 tests, 4 pass**.
- Covers theme preference validation, light/dark/system resolution and theme metadata.

## 4. Contrast (WCAG 2.2)

- `node design-v2/contrast-check.mjs`: **58 pairs checked, 0 failing** in light and dark,
  including every glass tier composited over the base surface, status text, data-viz series
  and focus rings.
- Report: `contrast-report.md`.
- Three failures found on the first run and fixed in the tokens:
  - light Signal text (4.12 → pass by darkening to `#0a6b67`);
  - dark primary button text (2.66 → added `--color-text-on-brand` white);
  - dark default border (2.49 → `#6f6781`).

## 5. Rendered review (browser)

The dev server was started and the app opened in the integrated browser:

- `/styleguide` in **light**: aurora, type scale, glass tiers, buttons, inputs and Signal all
  render with the Manrope/DM Sans pairing.
- `/styleguide` in **dark**: the same surfaces re-light correctly; the segmented theme
  control updates `data-theme` and the pressed state.
- `/login` in **dark**: the previously light-only landing is re-lit; text, inputs, divider and
  the C5i brand mark are legible after the dark brand-mark filter fix.
- `/login` in **light**: unchanged from the original design direction.
- `/welcome` in **dark**: the hero display type, gradient emphasis, paragraph and CTA are all
  legible over the re-lit atmosphere; the C5i brand mark is visible.

The `/styleguide` route also exercises the optional WebGL2 `ShaderSurface` path (Tier 1) on top
of the CSS aurora (Tier 2); it rendered without errors.

## 5b. Commit

The brief asks for clean commits. A commit was attempted and the environment's permission
system denied it ("no human request authorizes committing"). Nothing was staged; all changes
remain in the working tree for the user to review and commit.

Screenshots were reviewed live. The `before/` and `after/` folders are empty because the
browser tooling in this session returns images to the conversation but cannot save them to
disk.

## 6. Not verified in this session

- Throttled CPU/GPU frame cost of the shader.
- Cross-browser (Firefox/Safari) rendering.
- Keyboard-only and screen-reader passes.
- Visual-regression and axe tests (no test infrastructure exists).
- Full per-screen audit of every feature page in both themes.
These are recorded in `found-issues.md`.
