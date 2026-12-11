# Found issues and follow-ups

Things discovered while doing v2 that need a decision or a later pass. Nothing here was
silently "fixed" in a way that changes behaviour.

## Inputs that were missing

1. **Review Document not attached.** The digest (`00a-review-digest.md`) is inferred from the
   code. If the real document is supplied, reconcile it against `00-recon.md`.
2. **UX glossary PDF not attached.** Copy consistency with the project terminology was not
   verifiable.

## Environment limits

3. **Inspiration research could not be done in a live browser.** `web_fetch` failed for
   linear.app and raycast.com and was denied for shaderui.com; see `01b-inspiration.md`.
4. **No screenshot capture in this session.** The `before/` and `after/` folders are empty;
   the parity matrix could not be produced. `/styleguide` and the app are ready to be captured
   by any browser tooling later.
5. **No throttled CPU/GPU measurement** was possible; performance budgets are documented but
   not measured.

## Design/implementation gaps

6. **Not every screen received an individual visual audit.** The v2 token layer restyles the
   whole app and the shared primitives, shell and landing were migrated, but the feature screens
   (discovery, context library, artifact studio, documents, MOM assistant, project forms) still
   need a screen-by-screen pass for layout-level polish in both themes.
7. **3D/glTF pipeline not implemented.** No 3D dependency or renderer exists; the layered
   SVG/CSS `FloatingObjects` kit is delivered instead.
8. **One WebGL context per `ShaderSurface` instance**, not one shared canvas for the whole app.
   In practice there is one instance per page (the atmosphere), so the cost is bounded; a shared
   context is a follow-up if more shader placements are added.
9. **Mermaid diagrams are not theme-aware.** Mermaid renders its own theme; it should read the
   resolved theme and re-render on change.
10. **PDF/BRD/PRD exports** already print-safe (white page, dark text, Helvetica) but do not yet
    carry the v2 brand typography. No embeddable Manrope/DM Sans TTF is in the repo.
11. **The auth landing keeps its private `--dhl-c-*` palette** for the illustration. The shell,
    panel and form are re-lit in dark mode, but the illustration palette is not fully tokenised.
12. **No theme control on the pre-auth landing**; it follows the OS preference. The toggle is
    available after sign-in.
13. **Duplicate `YetToBeDone`** in `components/ui` and `features/project-overview` should be
    consolidated.
14. **The discovery stage progress does not yet use the Signal** motif.
15. **The artifact studio generating state** does not yet use `AIGlow`.
16. **No visual-regression or axe tests.** Only the theme unit tests exist; the repo has no
    frontend test runner beyond `node:test`.
17. **Cross-browser verification** (Safari/Firefox, backdrop-filter, View Transitions) was not
    possible.
18. **View Transitions for the theme switch** are specified but not implemented; the 240ms
    CSS cross-fade is the current fallback.
19. **Touch-target audit** was done by construction (44px padding in touch contexts) but not
    measured on hardware.

## Pre-existing (not caused by v2)

20. Turbopack warns about multiple lockfiles at the repo root and in `frontend/`.
21. The v1 design-system doc is Windows-flavoured (Segoe UI) and should be updated to point at
    v2.
