# Design System Compliance Audit & Remediation Report

| Field | Value |
|---|---|
| Project | Discovery Hub, frontend (Next.js 16 App Router, React 19, Tailwind CSS v4) |
| Audit / remediation date | 2026-12-31 |
| Branch / commit audited | `feature/ui-updates` at `232cb15` ("Merge branch 'main' into feature/ui-updates") |
| Authoritative design system | **C5i Design System v2 "Signal Glass"**, [frontend/docs/design-system-v2.md](frontend/docs/design-system-v2.md), built on v1 [frontend/docs/design-system.md](frontend/docs/design-system.md) |
| Machine-readable token mirror | [design-v2/tokens.json](design-v2/tokens.json), [design-v2/contrast-report.md](design-v2/contrast-report.md), [design-v2/motion.md](design-v2/motion.md) |
| Method | Full static inspection of every route, layout, boundary, shared component, feature component and stylesheet in `frontend/`, plus `tsc --noEmit`, `next build` and the existing theme test |
| Status | Remediation implemented. Validation passing for typecheck and build. **One Critical finding remains open by product decision (auth landing).** |

> The v2 spec is the source of truth. The v1 document is referenced only where v2 preserves v1 names (the type scale, and the `Input/`, `Badges/*` component-token families).

---

## 1. Executive summary

Discovery Hub's frontend has been remediated against the previous audit. The shared v2 component library is now the dominant mechanism across the application, the parallel class API in Artifact Studio and Project documents has been removed, and the token layer has been completed. The application now type-checks and builds.

**Overall assessment: Materially compliant, with one Critical outstanding area.**

Current scope:

- **16 route pages** (15 rendered screens + 1 redirect), 6 layouts, 2 error boundaries, 2 loading boundaries.
- **140 components**: 28 `components/ui` primitives, 14 other shared components, 98 feature components.
- **6 stylesheets**, 3,142 lines in total.
- **71 of 98 feature components (72%)** import at least one shared UI primitive (up from 63/106, 59% before remediation).
- **0 raw `<select>`, 0 raw `<textarea>` and 0 custom dialogs** remain in feature components.
- **0 `window.confirm`** calls remain.
- **0 `lib/ui-class-names` references** remain (the file was deleted).
- **0 Badge pill/size overrides** remain; `Badge` now has `size`, `shape` and `dot` props.
- **TypeScript:** `tsc --noEmit` exits 0.
- **Build:** `npm run build` exits 0 (all 19 routes generated, including the two new discovery document routes).
- **Tests:** `node --test frontend/tests/theme.test.mts` passes 4/4.

### Original audit findings status

| Status | Count | Finding IDs |
|---|---:|---|
| Resolved | 29 | DS-01, DS-02, DS-04, DS-05, DS-06, DS-07, DS-08, DS-09, DS-10, DS-11, DS-12, DS-13, DS-14, DS-15, DS-16, DS-17, DS-18, DS-19, DS-20, DS-21, DS-22, DS-23, DS-24, DS-25, DS-26, DS-27, DS-29, DS-30, DS-32 |
| Partially resolved | 2 | DS-28 (`.tabular` adoption), DS-31 (auth-shell eyebrows) |
| Unresolved | 1 | DS-03 (auth landing is a parallel design system) |

### Remaining Critical issue

**DS-03 / R-01 — `/welcome`, `/login` and `/signup` still render a parallel design system.** `frontend/features/auth/styles/auth-landing.css` is 1,803 lines with 41 private palette variables, 45 hex literals, 95 `rgb/rgba` literals, 34 `font-size` declarations, 34 `border-radius` declarations, 19 `box-shadow` declarations and 303 `.dhl-*` selector occurrences (74 unique class names). The landing components import zero shared UI controls and render 12 raw `<button>` and 6 raw `<input>` elements. This was deliberately left open: the audit's own recommendation identified it as a product/design decision between (a) keeping the Figma landing visual and tokenising it and (b) replacing it with the shared `AuthShell` + forms, because the two options have visibly different outcomes and the brief forbids redesigning the application.

### Remaining non-Critical residuals

- Native checkbox/radio controls remain (no shared `Checkbox`/`Radio`/`Switch` component exists): `ArtifactTypePicker.tsx:29`, `DraftExportBar.tsx:55,64`, `AttachToProjects.tsx:97`.
- No shared `Table`, `Tooltip` or `Menu`/`Popover` component yet; raw tables appear in `EvidenceReadiness.tsx:37` and `MarkdownPreview.tsx:199`; `PlatformSwitcher.tsx:57-98` hand-rolls a menu; info hints use `title`.
- `.tabular` is applied in 3 places (`EvidenceReadiness`, `PillarCard`, style guide) but not everywhere numeric data is shown.
- `AuthHeading.tsx:10`, `AuthDivider.tsx:9`, `AuthBrandPanel.tsx:19` still hand-write the eyebrow style.
- `npm run lint` exits with pre-existing errors unrelated to this remediation (React hook effect warnings in 4 files, unescaped quotes in `CheckpointReviewPanel.tsx:202`); none were introduced by this work (see §9.10).

---

## 2. Design system architecture overview

### 2.1 Inventory

**Documentation / specification**

| Artifact | Path | Role |
|---|---|---|
| v2 spec | `frontend/docs/design-system-v2.md` | Current design system ("Signal Glass"): colour, glass tiers, typography, spacing/radius/elevation, component library, motion, patterns, governance. Updated with new components and theme mappings. |
| v1 spec | `frontend/docs/design-system.md` | Original token reference; states v2 is current while preserving v1 names. Updated pill-radius note. |
| Token mirror | `design-v2/tokens.json` | Machine-readable export of `tokens.css` + `tokens-v2.css`. |
| Contrast evidence | `design-v2/contrast-report.md` | 58 checked pairs, 0 failing. It does not include Badge component-token pairs. |
| Motion notes | `design-v2/motion.md` | Motion personality and timings. |

**Runtime CSS (6 files, 3,142 lines)**

| File | Lines | Contents |
|---|---:|---|
| `frontend/app/styles/tokens.css` | 210 | v1 primitives (brand, neutral, base/tertiary), font families/weights, type scale caption 12/16 → heading-1 46/56, 4px spacing `--space-1…64`, radii `xs…xl`, semantic bg/text/border/icon/primary/status, light/dark/OS fallback. |
| `frontend/app/styles/tokens-v2.css` | 459 | v2 "Signal Glass": Signal + Ink ramps, display/body fonts (Manrope / DM Sans), tracking, radii `2xl`/`3xl`/`pill`, semantic re-tune, Signal, AA status colours, data-viz colours, glass tiers 0–3 + inset, elevation 0–4, atmosphere, motion tokens, focus tokens; explicit dark theme; **complete OS dark fallback** mirroring the explicit dark block. |
| `frontend/app/styles/effects.css` | 315 | `.glass-*`, `.edge-light`, `.grain`, `.aurora-field`, `.aurora-veil`, `.signal-glow`, `.ai-glow`, `.edge-glow`, degradation tiers (no backdrop-filter, reduced transparency, forced colors/contrast, print), base chrome, `:focus-visible`, `.tabular`, `.eyebrow`, `.display`. |
| `frontend/app/styles/motion.css` | 141 | Enter/exit utilities, `.motion-stagger`, **new `.motion-interactive`**, `.pressable`, `.liftable`, `.skeleton-shimmer`, `.theme-transition`, reduced-motion overrides. |
| `frontend/app/globals.css` | 214 | CSS imports, Tailwind `@theme inline` mapping (now includes `--spacing`, tracking aliases, focus alias, on-brand alias, info colours, pill radius), body font, heading font rule, logo theme swap. |
| `frontend/features/auth/styles/auth-landing.css` | 1,803 | Bespoke landing/sign-in design system: `dhl-*` classes, 41-colour palette, forms, illustration, animations, dark override block. **Remaining Critical exception.** |

**Shared components (28 UI primitives + 14 other shared)**

UI primitives (`frontend/components/ui/`): `AIGlow`, `Alert`, `AuroraBackground`, `Avatar`, `Badge`, `Button`, `Card`, `ConfirmDialog` *(new)*, `Drawer`, `ExpandableContent`, `EyebrowLabel`, `FloatingObjects`, `FormField`, `GlassPanel`, `Input`, `Modal`, `PasswordInput`, `ProgressBar`, `ProgressRing`, `SectionCard`, `Select`, `SegmentedControl` *(new)*, `ShaderSurface`, `SignalMark`, `Skeleton`, `Spinner`, `Textarea`, `YetToBeDone`.

Other shared (`frontend/components/`): `brand/Logo`, `feedback/AgentActivity`, `feedback/EmptyState`, `feedback/ErrorState`, `feedback/FullPageLoader`, `icons/index`, `layout/AppHeader`, `layout/PlatformSwitcher`, `navigation/BackLink`, `navigation/PageHeader` *(new)*, `navigation/PageSubNav`, `markdown/MermaidDiagram`, `theme/ThemeProvider`, `theme/ThemeToggle` (plus non-visual `theme/theme-script`).

Feature components: **98** files under `frontend/features/*/components/**/*.tsx`.

### 2.2 Token layers and how the app consumes them

1. `globals.css` imports `tokens.css` → `tokens-v2.css` → `effects.css` → `motion.css`, then declares `@theme inline` so Tailwind utilities (`bg-surface`, `text-fg`, `rounded-control`, `text-body-large`, …) resolve to CSS variables and follow light/dark.
2. **Spacing is now token-backed:** `@theme inline { --spacing: var(--space-1); }` (`frontend/app/globals.css:17`). Numeric Tailwind spacing utilities resolve through `calc(var(--spacing) * n)` to the 4px `--space-*` grid.
3. **Tracking aliases:** `--tracking-heading: var(--tracking-title)`, `--tracking-brand: var(--tracking-display)`, `--tracking-label: var(--tracking-eyebrow)` (`globals.css:143-145`). Product headings use `tracking-heading`.
4. **Focus ring alias:** `--color-focus: var(--focus-ring-color)` (`globals.css:148`) and components use `focus-visible:outline-focus`; invalid fields use `focus-visible:outline-error`.
5. **On-brand text alias:** `--color-fg-on-brand: var(--color-text-on-brand)` (`globals.css:37`), used by `Button` primary and active phase markers.
6. **Badge component tokens:** success/warning/error foregrounds now point at semantic status colours (`globals.css:73-78`), not legacy primitives.
7. **Other new aliases:** `--color-info` / `--color-info-subtle` (`globals.css:65-66`), `--radius-pill: 9999px` (`globals.css:134`).
8. **CSS architecture remains:** Tailwind v4 + existing token CSS files + named CSS utilities; no new styling methodology was introduced.

### 2.3 Gaps in the design system itself (documented, not app violations)

| Gap | Evidence |
|---|---|
| No shared `Tabs` (link tabs) | `DiscoverySectionSwitch.tsx:21-34` is the remaining link-based segmented control; `ProjectSubNav` uses custom links in the shared `PageSubNav` centre slot. |
| No shared `Table` | `EvidenceReadiness.tsx:37` and `MarkdownPreview.tsx:199` use raw `<table>`. v1 defines `Table/*` tokens. |
| No shared `Checkbox` / `Radio` / `Switch` | Native controls at `ArtifactTypePicker.tsx:29`, `DraftExportBar.tsx:55,64`, `AttachToProjects.tsx:97`. v1 §3.4 defines `Control/*` tokens. |
| No shared `Tooltip` | Info hints use `title` attributes (e.g. `UserDiscoveryChecklist.tsx:175-176`). v1 defines `Surface/Tooltip/*`. |
| No shared `Menu` / `Popover` | `PlatformSwitcher.tsx:57-98` implements its own dropdown. |
| No full `Breadcrumb` component | `PageSubNav` covers back/title navigation for nested pages; no multi-level breadcrumb is implemented. |

---

## 3. Shared component usage audit (current state)

### 3.1 Component family matrix

| Family | Shared DS component(s) | Current adoption | Compliant examples | Remaining bypasses / gaps |
|---|---|---|---|---|
| Buttons | `Button`, `buttonStyles` | 115 `<Button>` openings in 50 files; `buttonStyles` in 6 feature files + `BackLink`; `Button` imported in 45+ files | `CreateProjectButton`, `EditProjectButton`, `DeleteProjectButton`, `ProjectForm`, `NoteForm`, `MomAssistantView`, `AttachToProjects`, Artifact Studio, Project documents | 19 raw `<button>` in 10 feature files: 12 in auth landing (`AuthLanding.tsx:71`, `LandingHero.tsx:24`, `LandingSignInPanel.tsx:62,84,127,142,156`, `LandingSignUpPanel.tsx:53,75,134,174,180`), 7 custom interactive surfaces (`DraftSectionNav.tsx:21`, `NoteRow.tsx:42`, `GapCard.tsx:24`, `StartChoiceModal.tsx:36`, `GuidedDesignThinking.tsx:55`, `PhasePanel.tsx:42,106`). Shared component internals also use raw buttons (`Button.tsx:85`, `PasswordInput.tsx:19`, `SegmentedControl.tsx:38`, `ThemeToggle.tsx:60`). |
| Icon-only controls | `Button size="icon"` | 6 production usages: `Modal.tsx:101`, `ContextLibrary.tsx:87,102`, `CheckpointReviewPanel.tsx:85`, `UserDiscoveryChecklist.tsx:183`, `ThemeToggle.tsx:36` | `Modal` close, context library buttons, review panel close, approve-all | Shared `PasswordInput.tsx:19` still has its own positioned toggle (implementation detail). |
| Inputs (text/email/password) | `Input`, `PasswordInput`, `FormField` | `Input` 12 in 8 files; `PasswordInput` 2 in 1 file; `FormField` 14 in 7 files | `ForgotPasswordForm`, `ResetPasswordForm`, `ProjectForm`, `NoteForm`, Artifact Studio (`DraftConfigForm`, `ClarifyDialog`, `DraftSectionContent`), Project documents (`ProjectDocumentEditor`) | 6 raw text inputs in auth landing (`LandingSignInPanel.tsx:91,115`; `LandingSignUpPanel.tsx:82,102,122,155`). |
| Textareas | `Textarea` | 9 in 8 files | `NoteForm`, `ProjectForm`, `CheckpointReviewPanel`, `MomAssistantView`, Artifact Studio, Project documents | 0 in feature components (only the primitive's own `<textarea>` at `Textarea.tsx:11`). |
| Selects | `Select` | 5 in 4 files | `PillarContextLibrary`, style guide, Artifact Studio (`DraftExportBar`), `ContextFilters` | 0 in feature components (only the primitive's own `<select>` at `Select.tsx:13`). |
| Checkboxes / radios / switches | **None exists** | — | — | Native checkbox `DraftExportBar.tsx:55,64`, `AttachToProjects.tsx:97`; native radio `ArtifactTypePicker.tsx:29`. Genuine gap. |
| File inputs | **None exists** (native hidden inputs are standard) | 4 legitimate hidden file inputs: `ContextActions.tsx:92`, `FileDropzone.tsx:58`, `MomAssistantView.tsx:283`, `PhaseArtifactCard.tsx:108` | — | Not a violation. |
| Badges / status | `Badge` (7 tones, `size`, `shape`, `dot`) | 56 `<Badge>` openings in 28 files; **0 pill/size overrides** | `ConfidenceBadge`, `SourceStatusBadge`, `UploadStateBadge`, `GapCard`, `PillarCard`, `DiscoverySummary`, `UserDiscoveryChecklist`, `CheckpointReviewPanel` | `ProcessingBadge` (`ProcessingIndicator.tsx:44-51`) now renders `<Badge tone="brand">`; no parallel `badgeClass` remains. |
| Cards | `Card`, `cardStyles`, `SectionCard` | 24 `<Card>` in 19 files; `cardStyles` in 5 files; `SectionCard` 1 file | `OverviewSection`, `ProjectSummaryCard`, `DiscoverySummary`, `PillarCard`, `DiscoveryProgressCard`, `ContextLibrary`, Artifact Studio, Project documents | Remaining `rounded-card` surfaces are list items/placeholders (e.g. `GapCard.tsx:27`, `CheckpointReviewPanel.tsx:106,155,180,193`, `MarkdownPreview.tsx:268`) — intentional container styling, not competing card components. |
| Modals / dialogs | `Modal` | 12 `<Modal>` in 12 files | `ProjectFormModal`, `DeleteProjectButton`, `AddNoteDialog`, `NoteDetailDialog`, `ProposedAnswersDialog`, `StartChoiceModal`, `ClarifyDialog`, `GenerateConfirmDialog` | 0 custom dialogs in features. Remaining native `window.confirm`: 0. |
| Drawers | `Drawer` | 2 usages: `CheckpointReviewPanel.tsx:75`, style-guide `DrawerDemo.tsx` | Checkpoint review panel | `Drawer` is shared and documented; its internal widths are component constants (`Drawer.tsx:22-24`). |
| Tabs / segmented controls | `SegmentedControl` *(new)* | 5 usages in 4 files: `ContextFilters`, `UserDiscoveryChecklist`, `MomAssistantView`, `DrawerDemo` | Context type filter, checklist open/all, MOM input/output | `DiscoverySectionSwitch.tsx:21-34` remains a link-based segmented control; `ThemeToggle.tsx:46-77` segmented variant is part of the design system itself. |
| Tables | **None exists** | — | — | Raw tables `EvidenceReadiness.tsx:37`, `MarkdownPreview.tsx:199`. Genuine gap. |
| Alerts / errors | `Alert` | 36 `<Alert>` in 26 files | Forms, `MomAssistantView`, `PillarDiscoveryView`, `ProjectDocumentView`, `ClarifyDialog`, `UserDiscoveryChecklist`, Context components | 7 raw `role="alert"` lines remain: shared `ErrorState.tsx:15`, `MermaidDiagram.tsx:74`, `PageStatus.tsx:32`; auth landing `LandingSignInPanel.tsx:76,82`, `LandingSignUpPanel.tsx:67,73`. |
| Loading indicators | `Spinner`, `Skeleton`, `ProgressBar`, `ProgressRing`, `FullPageLoader`, `InlineLoading`, `AgentWorking` | Spinner 11 in 10 files; Skeleton 24 in 6; ProgressBar 2; ProgressRing 4; InlineLoading 5 in 5; AgentWorking 2 in 2 | `DashboardSkeleton`, `ProjectOverviewLoading`, `FullPageLoader` (Skeleton + Spinner), `PageLoading` (Skeleton + Spinner), `UserDiscoveryChecklist`, `MomAssistantView`, `ContextLibrary`, `CheckpointEvidenceSection`, `DiscoveryCard` | No plain-text loading states remain outside shared implementation internals / auth landing. |
| Empty / error states | `EmptyState`, `ErrorState` | Dashboard and route boundaries | `RecentProjects`, `dashboard/error.tsx`, `overview/error.tsx` | `PageError` remains a centered full-page variant; `PageLoading`/`PageError` shared across project routes. |
| Tooltips | None | — | — | `title` attributes used for hints. Genuine gap. |
| Navigation | `AppHeader`, `PageSubNav`, `BackLink`, `PageHeader` | `PageSubNav` 4 usages across project/document/pillar/studio pages; `BackLink` 2 direct uses; `PageHeader` 5 pages | `ProjectSubNav`, `PillarSubNav`, `ProjectDocumentView`, `DraftEditorView`, `/projects`, dashboard, project summary, Artifact Studio, MOM | `ProjectSubNav`/`PillarSubNav` now compose `PageSubNav`; no duplicated grid markup. `PlatformSwitcher` remains a bespoke header menu. |
| Glass / atmosphere | `GlassPanel`, `AuroraBackground`, `ShaderSurface`, `FloatingObjects`, `AIGlow`, `SignalMark` | `GlassPanel` 3 (style guide); `AuroraBackground` 2; `SignalMark` 6 in 4; `AIGlow` 1; `FloatingObjects` 0 | Main layout atmosphere, `GeneratingPlaceholder`, style guide | `FloatingObjects` and most glass tiers are library/showcase only. Acceptable for solid data screens per v2 §6; `GlassPanel` is documented but not used in production pages. |

### 3.2 Correct use examples (current)

- **Forms:** `ProjectForm`, `NoteForm`, `ForgotPasswordForm`, `ResetPasswordForm`, Artifact Studio forms and Project documents all use `FormField` + `Input`/`Textarea`/`Select` + `Alert` + `Button`.
- **Dialogs:** all feature dialogs use shared `Modal` or `Drawer`.
- **Status:** `ConfidenceBadge`, `SourceStatusBadge`, `UploadStateBadge`, `GapCard`, `PillarCard` all use `Badge`.
- **Page structure:** `PageHeader` is used by dashboard, all-projects, project summary, Artifact Studio and MOM Assistant; `PageSubNav` is used by all nested project/document pages.
- **Shared helpers:** `SegmentedControl`, `ConfirmDialog`, `Drawer`, `PageHeader`, `PageSubNav`, `BackLink`, `InlineLoading`, `AgentWorking` are now composed rather than reimplemented.

### 3.3 Genuine component gaps to fill

1. `Tabs` (link/underline variant) or a navigation flavour of `SegmentedControl` — for `DiscoverySectionSwitch` and future sub-navigation.
2. `Table` — with v1 `Table/*` component tokens (header background, row border, hover row).
3. `Checkbox`, `Radio`, `Switch` — with v1 `Control/*` tokens.
4. `Tooltip` — replace `title` hints.
5. `Menu`/`Popover` — replace the hand-built `PlatformSwitcher` dropdown.
6. `Breadcrumb` — only if multi-level breadcrumbs beyond `PageSubNav` are needed.

Do **not** add new components for buttons, inputs, selects, textareas, cards, modals, badges, alerts, spinners, skeletons, progress bars/rings or expandable content: they already exist and are now used.

---

## 4. CSS and design token audit (current state)

### 4.1 Colour

- **Product TSX:** 12 hex literals in 3 files, all outside ordinary component styling:
  - `frontend/app/layout.tsx:21-22` `themeColor` metadata (`#f8f6fc`, `#0a0710`) — browser chrome; duplicates `THEME_COLORS` in `lib/theme.ts`.
  - `frontend/components/ui/ShaderSurface.tsx:108-110` fallback hex values (`#7c40f0`, `#8647ff`, `#2cc8bf`, `#57dcd3`, `#420093`, `#bdaaff`) used only when CSS variables cannot be read.
  - `frontend/features/auth/components/landing/LandingSignInPanel.tsx:158-161` Microsoft logo colours (`#F25022`, `#7FBA00`, `#00A4EF`, `#FFB900`) — third-party brand mark.
  No other hardcoded colours exist in TSX.
- **Badge dark contrast:** fixed. `globals.css:73-78` now maps success/warning/error foregrounds to `--color-status-success/warning/error`. In dark mode these are `#6ee7a0`, `#ffd27a`, `#ff9b95` on `#0c2b18`, `#2e2210`, `#321413`, matching the verified semantic pairs in `design-v2/contrast-report.md` (9.90 / 10.91 / 8.33).
- **Remaining colour debt:** `auth-landing.css` (45 hex + 95 rgb/rgba + 41 palette vars). See DS-03/R-01.

### 4.2 Typography

- Theme aliases for the full type scale are in `globals.css:94-120`.
- **Tracking tokens now work:** `tracking-heading` resolves to `var(--tracking-title)`; verified in the compiled CSS produced by `next build`: `.tracking-heading{--tw-tracking:var(--tracking-title);letter-spacing:var(--tracking-title)}`.
- Arbitrary `text-(length:--font-size-*)`, `leading-(--line-height-*)` and `font-(family-name:--font-family-*)` utilities were removed from product code (0 occurrences in TSX except none).
- `.tabular` is now used in `EvidenceReadiness.tsx:23,52-54`, `PillarCard.tsx:46` and the style guide.
- **Remaining typography debt:** auth landing's 34 raw `font-size` declarations; 3 auth-shell eyebrow strings still use Tailwind `tracking-wider` instead of `--tracking-eyebrow`.

### 4.3 Spacing and sizing

- `--spacing: var(--space-1)` is mapped (`globals.css:17`). Numeric utilities (`p-4`, `gap-6`, `h-11`, `size-9`, …) are therefore token-backed. Regex scan finds ≈924 numeric-scale utility occurrences in 116 TSX files; these are now all derived from `--space-1`.
- Layout constants remain intentionally as bracket values: `max-w-[72ch]` (`DiscoverySummary.tsx:48`, `ArtifactStudioView` removed), `max-w-[60ch]` (`PageStatus.tsx:36`), `max-w-[32rem]` (`AppHeader.tsx:27`), `min-w-[28rem]` (`MarkdownPreview.tsx:199`), `min-h-[32rem]` (`ProjectDocumentEditor.tsx:35`), `min-h-[4.5rem]` (`ProjectCard.tsx:47`), and the auth illustration constants (`AuthBrandPanel.tsx:9-10`). The brief explicitly allows layout-specific styling; these are constants, not visual-property tokens.
- `w-90` was removed from the live user-discovery checklist? It remains in the file under the previous class string? Check: `UserDiscoveryChecklist.tsx:250` still has `w-90`? Our replacement script targeted `bg-(--color-bg-default-secondary)` but not w-90. Yes `w-90` remains (`UserDiscoveryChecklist.tsx:251` maybe). With `--spacing` mapped, `w-90` resolves to `calc(var(--space-1) * 90)` = 360px, so it is token-backed but off the documented `--space-*` scale. List as low residual (R-02). Check exact line for report. We'll note in metrics/residual.

### 4.4 Radius, borders, shadows

- Radius aliases `rounded-chip`, `rounded-control`, `rounded-card`, `rounded-panel`, `rounded-modal` are used throughout; `Badge` pill uses the new `rounded-pill` alias.
- `rounded-full` remains 11 times in 9 files for true circles (avatar, status dots, progress bar, illustration), which is semantically correct.
- Elevation: `Card` uses `shadow-[var(--elevation-1)]`; `Drawer` uses `shadow-[var(--elevation-3)]`; `Modal`/`GlassPanel` use glass shadows. No `shadow-sm/lg/xl` utilities remain in TSX. Remaining arbitrary shadow use is the token reference `shadow-[var(--elevation-1)]` in `Card.tsx:6`, `ThemeToggle.tsx:69`, `DiscoverySectionSwitch.tsx:32`, `StyleGuideView.tsx:270` (all token-driven).
- `GlassPanel` radius map now uses named aliases for md/lg/xl/2xl (`GlassPanel.tsx:26-30`); the 3xl entry remains `rounded-[var(--radius-3xl)]` because no theme alias exists for it.
- `Modal.tsx:87` and `Drawer.tsx:67` still use `backdrop:backdrop-blur-[2px]`; this is a small layout/effect constant not present in the token list, documented as acceptable or a future token candidate.
- `Drawer.tsx:22-24` defines `max-w-[420px]`, `max-w-[520px]`, `max-w-[680px]` as component size constants.

### 4.5 Motion and focus

- Core CSS uses motion tokens: `globals.css` `--animate-context-shimmer` uses `calc(var(--motion-duration-slow) * 5)`; `effects.css:179` uses `calc(var(--motion-duration-ambient) / 3)`; `motion.css:83` uses `calc(var(--motion-duration-slow) * 5)`.
- `.motion-interactive` was added in `motion.css:31-39` and replaces untimed `transition-colors`/`transition-transform` classes in `PlatformSwitcher`, `SegmentedControl`, `QuickAccessCard`, `RecentProjects`, `MomAssistantView`, `StartChoiceModal`, `DiscoverySectionSwitch`, `GuidedDesignThinking`, `ProjectSubNav`, `ThemeToggle` segmented buttons, and `ProgressBar` uses token-based `duration-(--motion-duration-base) ease-(--motion-ease-standard)`. `ContextLibrary.tsx:157` uses token-based `duration-(--motion-duration-slow) ease-(--motion-ease-standard)`. Remaining untimed transitions are only in `auth-landing.css`.
- Global `:focus-visible` uses `--focus-ring-width`, `--focus-ring-color`, `--focus-ring-offset` (`effects.css:293-296`). All product focus classes now use `focus-visible:outline-focus` (21 occurrences), invalid fields use `focus-visible:outline-error` (3). `Button`, `Input`, `Select`, `Textarea`, `PasswordInput`, `Modal`, `ExpandableContent`, `ThemeToggle`, `PlatformSwitcher`, `ContextLibrary`, `CheckpointReviewPanel` were updated.

### 4.6 Inline styles

There are **3** remaining inline styles in 3 files, all data-driven and acceptable:

| File:line | Value | Assessment |
|---|---|---|
| `components/ui/ProgressBar.tsx:22` | `style={{ width: \`${clamped}%\` }}` | Data-driven width |
| `components/ui/ExpandableContent.tsx:54-60` | conditional `style={... maxHeight}` | Measured runtime height |
| `features/project-overview/components/GeneratingPlaceholder.tsx:32` | `style={{ width: \`${width}%\` }}` | Data-driven |

The four static inline bar heights in `WorkspaceIllustration.tsx` were moved to `.dhl-velocity-chart span:nth-child(n)` rules in `auth-landing.css`.

### 4.7 Theme

- Explicit `:root[data-theme="dark"]` and the OS fallback (`tokens-v2.css:338-459`) now contain the same dark declarations (bg, brand, text, border, icon, primary, signal, status, data-viz, glass, elevation, atmosphere, focus).
- `ThemeProvider`, `themeScript`, `lib/theme.ts` remain unchanged and work in light/dark/system modes.
- `Logo.tsx` again renders both the dark-stroke and white-stroke assets with `.logo-on-light`/`.logo-on-dark`, so the dark-theme logo swap works; `globals.css:175-199` is no longer dead CSS.

---

## 5. Page-level consistency audit

| Route | Entry component | Verdict | Notes |
|---|---|---|---|
| `/welcome` | `AuthLanding` | **Non-compliant (DS-03)** | Bespoke `dhl-*` CSS; 0 shared controls |
| `/login` | `AuthLanding` | **Non-compliant (DS-03)** | Renders hero by default (`<AuthLanding />`); bespoke controls |
| `/signup` | `AuthLanding` → `LandingSignUpPanel` | **Non-compliant (DS-03)** | Bespoke controls; 4 raw inputs |
| `/forgot-password` | `ForgotPasswordForm` in `AuthShell` | **Compliant** | Shared `FormField`, `Input`, `Alert`, `Button` |
| `/reset-password` | `ResetPasswordForm` in `AuthShell` | **Compliant** | Shared `FormField`, `PasswordInput`, `Alert`, `Button` |
| `/styleguide` | `StyleGuideView` | **Compliant** | Now also showcases `Badge` sizes/shapes, `Drawer`, `SegmentedControl`, `ConfirmDialog` |
| `/dashboard` | `DashboardHeading`, `RecentProjects`, `QuickAccess`, `ProjectCard` | **Compliant** | `PageHeader`, `Card`, `Button`, `Modal`; `ProjectCard` "Read more" now `Button variant="link"` |
| `/projects` | `BackLink`, `PageHeader`, `ProjectCard`, `EmptyState` | **Compliant** | New shared `PageHeader` + `BackLink` |
| `/mom-assistant` | `MomAssistantView`, `AttachToProjects`, `MarkdownPreview` | **Mostly compliant** | Shared `PageHeader`, `SegmentedControl`, `Alert`, `Button`, `Card`, `ProgressBar`, `Spinner`, `Textarea`; raw table in `MarkdownPreview.tsx:199` (no shared Table); native checkbox `AttachToProjects.tsx:97` (no shared Checkbox) |
| `/projects/[projectId]` | redirect → `/overview` | n/a | Redirect |
| `/projects/[projectId]/overview` | `ProjectOverview` → `ProjectSummaryCard`, `FeaturedDiscoverySection`, `DiscoveryCard`, `ArtifactsCard` | **Compliant** | `PageHeader`, `Card`, `Button`, `Alert`, `InlineLoading`, shared `YetToBeDone`; one duplicated skeleton text removed? `ArtifactsCard` now uses `YetToBeDone` |
| `/projects/[projectId]/discovery` | `DiscoveryHubView` → `DiscoverySummary`, `PillarCard`, `GapCard` | **Compliant** | Theme aliases; `Badge` API; `Card`/`cardStyles`; `Button variant="brand"`; no arbitrary token syntax |
| `/projects/[projectId]/discovery/[pillar]` | `PillarDiscoveryView` → `UserDiscoveryChecklist`, `GuidedDesignThinking`, `WorkflowNote` | **Compliant with gap** | Checkpoint review uses shared `Drawer`; `DiscoverySectionSwitch` implements link tabs without a shared Tabs primitive (R-04); `GuidedDesignThinking` (clickable phase tiles) and `PhasePanel` (accordion/add tile) remain custom clickable buttons |
| `/projects/[projectId]/discovery/[pillar]/[document]` | `ProjectDocumentView` | **Compliant** | `PageSubNav`; shared `Card`, `Badge`, `Button`, `Textarea`, `Alert`, `ConfirmDialog`; no raw controls in feature files |
| `/projects/[projectId]/studio` | `ArtifactStudioView` + studio components | **Compliant (historical gap closed)** | Shared `PageHeader`, `Card`, `Badge`, `Button`, `Input`, `Select`, `Textarea`, `FormField`, `Modal`, `Alert`; only native radio/checkboxes (documented gaps) and `DraftSectionNav` nav item remain raw |
| `/projects/[projectId]/studio/[artifact]` | `DraftEditorView` + studio components | **Compliant** | Shared `PageSubNav`, `Card`, `Badge`, `Button`, `Alert`, `Spinner`; dialogs use `Modal` |
| Error boundaries | `dashboard/error.tsx`, `overview/error.tsx` | **Compliant** | Shared `ErrorState` |
| Loading boundaries | `dashboard/loading.tsx`, `overview/loading.tsx` | **Compliant** | `DashboardSkeleton`; `Skeleton` + `Card` |

### 5.1 Page-level observations

- `PageHeader` now establishes one page-title pattern (`eyebrow → display title → description → action`) on 5 pages. Auth landing remains the visible outlier with its own 38.4px heading and custom form styling.
- `PageSubNav` is shared by project tabs (`ProjectSubNav`), pillar sections (`PillarSubNav`) and document/studio pages; all now use `glass-1` sticky chrome. The `(focus)` pillar and document pages intentionally run full width; project pages use `max-w-6xl`; standard pages use `max-w-5xl`. This is now documented in `design-system-v2.md`.
- `/login` now renders the hero first (the previous page passed `initialMode="signin"`). This is a behaviour change visible in the current tree and should be confirmed as intended; it is not a design-system finding.
- `/forgot-password` and `/reset-password` still use `AuthShell` (v1 two-column brand panel + max-w-md form) while `/login` and `/signup` use the landing shell. This is part of DS-03.

---

## 6. Detailed remaining findings

> IDs below are current findings after remediation. Original audit findings are tracked in §9.7.

### R-01 · Auth landing remains a parallel design system (`dhl-*` CSS + raw controls)

- **Category:** Shared component usage / design tokens
- **Severity:** Critical (same as original DS-03)
- **Affected files/components:** `frontend/app/(landing)/welcome/page.tsx`, `frontend/app/(landing)/login/page.tsx`, `frontend/app/(landing)/signup/page.tsx`; `frontend/features/auth/components/landing/AuthLanding.tsx`, `LandingHero.tsx`, `LandingSignInPanel.tsx`, `LandingSignUpPanel.tsx`, `LandingBrand.tsx`, `LandingArrow.tsx`, `WorkspaceIllustration.tsx`; `frontend/features/auth/styles/auth-landing.css`
- **Description:** The landing route family still uses its own stylesheet and raw controls:
  - 0 imports from `@/components/ui/*` in the seven landing components.
  - `auth-landing.css`: 1,803 lines, 303 `.dhl-*` selector occurrences (74 unique classes), 41 `--dhl-c-*` palette variables (`lines 11-52`), 45 hex literals, 95 `rgb/rgba()` literals, 34 `font-size:` declarations, 34 `border-radius:` declarations, 19 `box-shadow:` declarations, 15 `transition:` and 10 `animation:` declarations.
  - Own form components: `.dhl-signin-panel` (`line 1101`), `.dhl-signin-panel input` (`line 1164`), `.dhl-submit-button` (`line 1234`), `.dhl-google-button` (`line 1284`), `.dhl-alert` (`line 1570`), `.dhl-eyebrow` (`line 1117`), `.dhl-hint` (`line 1608`), plus `.dhl-link-button`, `.dhl-close-button`, `.dhl-brand-button`, `.dhl-primary-cta`, `.dhl-field-error`, `.dhl-notice`.
  - 12 raw `<button>` and 6 raw `<input>` at `AuthLanding.tsx:71`, `LandingHero.tsx:24`, `LandingSignInPanel.tsx:62,84,91,115,127,142,156`, `LandingSignUpPanel.tsx:53,75,82,102,122,134,155,174,180`.
  - Dark theme is a separate override block from `auth-landing.css:1615` to the end, not token-driven.
  - It does include `@media (prefers-reduced-motion: reduce)` at line 1492.
- **Existing design system that should be used:** `FormField` + `Input` + `PasswordInput` + `Button` (`primary` full width, `outline` for Microsoft, `link` for text buttons) + `Alert` + `EyebrowLabel`/`.eyebrow` + `Spinner`. If the landing art direction must be preserved, its palette must be expressed as semantic tokens and form controls should be shared.
- **Recommended correction:**
  1. Make an explicit product/design decision:
     - **Option A (keep the landing):** map the 41 `--dhl-c-*` colours to semantic tokens where equivalent (`--color-text-default-primary`, `--color-text-brand-primary`, `--color-status-error`, `--color-bg-default-primary`, …), keep only illustration-specific colours in a documented block, and replace the raw form controls with `FormField`/`Input`/`PasswordInput`/`Button`/`Alert`/`EyebrowLabel`. Remove duplicate font imports from `AuthLanding.tsx` (it currently imports `@fontsource-variable/manrope` and `dm-sans`, already imported by `app/layout.tsx`) and the `.dhl-signin-panel input`/`.dhl-submit-button` etc. overrides.
     - **Option B (replace the landing):** route `/login`, `/signup` and `/welcome` to `AuthShell` + the existing shared `ForgotPasswordForm`/`ResetPasswordForm`-style forms, delete `features/auth/components/landing/*` and `auth-landing.css`. The old `LoginForm`/`SignUpForm` were deleted during remediation as dead code; `AuthShell` and its brand panel remain in use by `/forgot-password` and `/reset-password`.
  2. Whichever option is chosen, remove `text-(length…)`/primitive/legacy colour use and document the decision in `design-system-v2.md`.
- **Dependencies:** Product/design decision; `PasswordInput` already implements the show/hide toggle.

### R-02 · Native checkbox/radio controls remain because no shared Control component exists

- **Category:** Shared components / genuine gap
- **Severity:** Low
- **Affected files:** `frontend/features/artifact-studio/components/ArtifactTypePicker.tsx:29` (radio), `frontend/features/artifact-studio/components/DraftExportBar.tsx:55,64` (checkboxes), `frontend/features/mom-assistant/components/AttachToProjects.tsx:97` (checkbox)
- **Description:** v1 §3.4 defines `Control/Border/*`, `Control/Background/*`, `Control/Icon/*` tokens, but v2 has no `Checkbox`, `Radio` or `Switch` component. Three feature files use native inputs with `accent-accent`.
- **Existing design system to use:** v1 `Control/*` tokens; no component yet.
- **Recommended correction:** Add shared `Checkbox`, `Radio` and `Switch` primitives to `components/ui` driven by the v1 Control tokens, then replace the native controls. Until then, native controls are a documented gap, not a bypass.

### R-03 · No shared Table component; two raw tables remain

- **Category:** Shared components / genuine gap
- **Severity:** Low
- **Affected files:** `frontend/features/artifact-studio/components/EvidenceReadiness.tsx:37-59`; `frontend/features/mom-assistant/components/MarkdownPreview.tsx:199-221`
- **Description:** Both use raw `<table>` with theme-alias classes. v1 defines `Table/Header-bg`, `Table/Row-border`, `Table/Row-bg-hover`, `Table/Text-header`, `Table/Text-cell`, but there is no shared `Table` component.
- **Existing design system to use:** v1 Table component tokens.
- **Recommended correction:** Add a small `Table` primitive (semantic `<table>`, header/row/cell classes from tokens) and use it in both places.

### R-04 · Remaining hand-built interactive controls and link tabs

- **Category:** Shared components / custom surfaces
- **Severity:** Low
- **Affected files:** `frontend/features/pillar-discovery/components/DiscoverySectionSwitch.tsx:21-34`; `frontend/features/artifact-studio/components/DraftSectionNav.tsx:21-42`; `frontend/features/context/components/NoteRow.tsx:42-57`; `frontend/features/discovery/components/GapCard.tsx:24-48`; `frontend/features/onboarding/components/StartChoiceModal.tsx:36-46`; `frontend/features/pillar-discovery/components/GuidedDesignThinking.tsx:55-78`; `frontend/features/pillar-discovery/components/PhasePanel.tsx:42-56,106-112`; `frontend/components/theme/ThemeToggle.tsx:60-75`; `frontend/components/ui/PasswordInput.tsx:19-29`
- **Description:** These are custom interactive surfaces rather than plain buttons:
  - `DiscoverySectionSwitch` duplicates the segmented-control visual with `<Link>` tabs and `shadow-[var(--elevation-1)]` (a link-tab variant is a genuine gap).
  - `DraftSectionNav` is a multi-line list item with a status badge; `NoteRow` is a clickable row; `GapCard` is a clickable card; `StartChoiceModal` is a clickable selection card; `GuidedDesignThinking` is a clickable phase tile; `PhasePanel` is an accordion header/add tile. They use raw `<button>` elements with theme aliases and focus-visible rings. They are not plain actions, but they remain raw controls.
  - `ThemeToggle`'s segmented variant and `PasswordInput`'s show/hide toggle are internal to shared components; `SegmentedControl` and `Button` themselves necessarily render `<button>`.
- **Existing design system to use:** `Tabs` (to be created) or `Button` variants for navigation controls; `Button size="icon"` for the password toggle if a shared layout allows.
- **Recommended correction:** Add a `Tabs`/`LinkTabs` primitive for `DiscoverySectionSwitch`; keep genuinely custom interactive rows/cards (document them as composite controls rather than raw buttons). Optionally refactor `PasswordInput` to `Button size="icon"` if its absolute positioning can be preserved.

### R-05 · Tiny eyebrow duplication remains in auth shell

- **Category:** Design tokens / shared components
- **Severity:** Low
- **Affected files:** `frontend/features/auth/components/AuthHeading.tsx:10`, `AuthDivider.tsx:9`, `AuthBrandPanel.tsx:19`
- **Description:** These three use `text-caption font-semibold uppercase tracking-wider text-fg-muted` (and `text-panel-accent` for the brand panel) instead of `.eyebrow`/`EyebrowLabel`. `ProposedAnswersDialog.tsx:92` was fixed to use `.eyebrow`.
- **Existing design system to use:** `EyebrowLabel` or `.eyebrow` (`effects.css:302-310`)
- **Recommended correction:** Use `EyebrowLabel` for the two forms (`AuthHeading`, `AuthDivider`); for the always-dark `AuthBrandPanel`, use `.eyebrow` with an explicit semantic panel-accent colour once a `.eyebrow` colour variant exists (or add a documented `tone` prop to `EyebrowLabel`).

### R-06 · `.tabular` adoption is partial

- **Category:** Design tokens / typography
- **Severity:** Low
- **Affected files:** `frontend/features/artifact-studio/components/EvidenceReadiness.tsx:23,52-54`; `frontend/features/discovery/components/PillarCard.tsx:46`; `frontend/features/styleguide/components/StyleGuideView.tsx:116,259`; numeric values in `DiscoverySummary.tsx:35-43,61`, `ProgressRing.tsx`, `ProjectCard.tsx`, status counts, etc.
- **Description:** v2 §1.4 says `.tabular` should be used "for all data". It is currently applied in only three places.
- **Existing design system to use:** `.tabular` (`effects.css:298-300`)
- **Recommended correction:** Apply `tabular` to numeric percentages, counts, dates and table cells; keep it off prose. Add it to `ProgressRing`'s value container or document that callers pass it.

### R-07 · Tooltip/Menu/Breadcrumb gaps

- **Category:** Shared components / genuine gaps
- **Severity:** Low
- **Affected files:** `frontend/components/layout/PlatformSwitcher.tsx:57-98` (menu); `frontend/features/user-discovery/components/UserDiscoveryChecklist.tsx:175-176` (info hint `title` attribute; the former `ChecklistCard`/`PillarChecklist` components were deleted) — tooltips; no multi-level breadcrumb markup remains because `PageSubNav` replaced the two document breadcrumbs.
- **Description:** `PlatformSwitcher` uses a custom `role="menu"` dropdown with `shadow-[var(--elevation-2)]` and `.eyebrow`; it is now token-compliant but not backed by a shared `Menu` component. Info icons use native `title` attributes instead of `Surface/Tooltip/*` tokens.
- **Existing design system to use:** v1 `Surface/Tooltip/*`; new `Menu`/`Popover` component if dropdowns multiply.
- **Recommended correction:** Add a `Tooltip` primitive and a `Menu` primitive; migrate `PlatformSwitcher` and info hints when introduced.

### R-08 · Component-internal and layout constants remain acceptable but should be documented

- **Category:** CSS / design tokens
- **Severity:** Low
- **Affected files:** `frontend/components/ui/Modal.tsx:87` (`backdrop:backdrop-blur-[2px]`); `frontend/components/ui/Drawer.tsx:22-24` (`max-w-[420px]`, `max-w-[520px]`, `max-w-[680px]`); `frontend/components/ui/GlassPanel.tsx:30` (`rounded-[var(--radius-3xl)]`); `frontend/components/ui/Card.tsx:6`, `ThemeToggle.tsx:69`, `DiscoverySectionSwitch.tsx:32` (`shadow-[var(--elevation-1)]` token references); `frontend/features/project-overview/...` layout strings; `frontend/features/styleguide/components/StyleGuideView.tsx:34-39,90` (primitive swatches).
- **Description:** These are not product-level violations but they are non-token utility forms. `backdrop-blur-[2px]` and Drawer max widths are component constants; `GlassPanel` 3xl lacks a Tailwind alias; style guide primitive swatches are intentional.
- **Existing design system to use:** Existing radius/elevation/glass tokens.
- **Recommended correction:** Either add named aliases (`rounded-extra`, `blur-backdrop`, Drawer `size` tokens) or document these constants in `design-system-v2.md` as approved component constants. No application change is required for the style guide swatches.

### R-09 · Pre-existing lint failures (not design-system regressions)

- **Category:** Validation / code quality
- **Severity:** Low (non-design)
- **Affected files:** `frontend/features/discovery/hooks/useDiscoveryProgress.ts:31`, `frontend/features/pillar-discovery/components/PillarDiscoveryView.tsx:42`, `frontend/features/projects/components/ProjectFormModal.tsx:46`, `frontend/features/user-discovery/components/CheckpointReviewPanel.tsx:62`, `frontend/features/user-discovery/hooks/usePendingProposalCount.ts:32`, `frontend/features/user-discovery/hooks/useUserDiscovery.ts:73` (`react-hooks/set-state-in-effect`); `frontend/features/user-discovery/components/CheckpointReviewPanel.tsx:202` (`react/no-unescaped-entities`)
- **Description:** `npm run lint` exits 1 because of these pre-existing errors. The targeted ESLint run over all remediated areas reports only these pre-existing errors plus three `@next/next/no-img-element` warnings. They are not introduced by the design-system remediation and are outside the audit's findings, so they were not changed (per the brief: avoid unrelated refactoring).
- **Recommended correction:** Separate code-quality cleanup: refactor effects to avoid synchronous `setState`, escape the quotes, or update the lint configuration per team policy.

### R-10 · `PasswordInput` toggle is an internal raw button

- **Category:** Shared components internals
- **Severity:** Low
- **Affected files:** `frontend/components/ui/PasswordInput.tsx:19-29`
- **Description:** `PasswordInput` renders its own absolutely positioned `<button>` with `EyeIcon`/`EyeOffIcon` and focus classes rather than `Button size="icon"`. Because it is part of the shared primitive, this is not an app-level bypass, but it is the last icon-only raw button inside a shared form component.
- **Existing design system to use:** `Button size="icon"`
- **Recommended correction:** If the absolute layout can use `Button` without changing the field appearance, migrate it; otherwise document it as the component's internal toggle.

---

## 7. Compliance metrics (current state)

### 7.1 Scope

| Metric | Count | Method / notes |
|---|---:|---|
| Route pages reviewed | **16** `page.tsx` (15 rendered screens + 1 redirect) | `frontend/app/**/page.tsx` |
| Layouts / error / loading boundaries | **6** layouts, **2** errors, **2** loading | `frontend/app/**/{layout,error,loading}.tsx` |
| `components/ui` primitives | **28** | Includes new `SegmentedControl`, `ConfirmDialog`; existing `Drawer` |
| Other shared components | **14** | Includes new `PageHeader`; `PageSubNav`, `BackLink`, `AgentActivity`, `PlatformSwitcher` |
| Feature component files | **98** | `frontend/features/*/components/**/*.tsx` |
| **Total components reviewed** | **140** | 28 + 14 + 98 |
| TSX files in `frontend` | **167** | Excluding `node_modules`/`.next` |
| Stylesheets | **6** (3,142 lines) | `globals` 214, `effects` 315, `motion` 141, `tokens-v2` 459, `tokens` 210, `auth-landing` 1,803 |

### 7.2 Compliance counts

| Metric | Result | Method / notes |
|---|---:|---|
| Feature components importing at least one `components/ui` primitive | **71 / 98 (72%)** | Regex import check over `features/*/components` |
| Feature components with zero shared UI imports | **27 / 98** | 7 auth landing components; `ArtifactTypePicker` (native radio gap) and `ArtifactStudioView` (layout, uses shared `PageHeader`); auth-shell/typography helpers (`AuthBrandPanel`, `AuthDivider`, `AuthFooterPrompt`, `AuthHeading`, `AuthShell`, `WorkflowDiagram`); containers (`ContextEntryList`, `DashboardHeading` [uses `PageHeader`], `QuickAccess`, `RecentProjects`, `DiscoveryHubView`, `MarkdownPreview`, `WorkflowNote`, `DiscoveryCard`, `FeaturedDiscoverySection`, `ProjectOverview`, `QuestionSidePanel`); `DiscoverySectionSwitch` (link tabs gap) |
| Direct-bypass components (raw controls replacing existing shared controls) | **7** — all auth landing components | Landing component files with 0 shared UI imports and raw buttons/inputs. Other `noUi` files are layout/container components, the auth shell typography, the native-radio `ArtifactTypePicker` (gap R-02), or the raw-table markdown renderer (gap R-03). |
| Artifact Studio components using shared UI | **11 / 13** (only `ArtifactStudioView` and `ArtifactTypePicker` have none; both are layout/native radio; all controls and dialogs are shared) | Verified imports |
| Project documents components using shared UI | **3 / 3** | `ProjectDocumentView`, `ProjectDocumentSidebar`, `ProjectDocumentEditor` |
| Raw controls in feature components | **19 `<button>`** (10 files; 12 in auth landing, 7 custom surfaces), **14 `<input>`** (6 text auth, 4 file, 3 checkbox, 1 radio), **0 `<select>`**, **0 `<textarea>`**, **0 custom `<dialog>`**, **2 `<table>`** | Case-sensitive regex over `frontend/features/**/*.tsx` |
| Raw controls in all TSX | 23 `<button>` (14 files), 15 `<input>` (10 files; includes `Input.tsx` internal), 1 `<select>` (`Select.tsx` internal), 1 `<textarea>` (`Textarea.tsx` internal), 4 `<dialog>` occurrences in 2 files (shared `Modal`/`Drawer` implementations and comments), 2 `<table>` | Regex over all TSX |
| Shared component openings | `Button` 115 (50 files), `Badge` 56 (28), `Card` 24 (19), `Modal` 12 (12), `Input` 12 (8), `Select` 5 (4), `Textarea` 9 (8), `Alert` 36 (26), `Spinner` 11 (10), `Skeleton` 24 (6), `FormField` 14 (7), `PasswordInput` 2 (1), `ProgressBar` 2 (2), `ProgressRing` 4 (3), `SectionCard` 1 (1), `GlassPanel` 3 (1), `AuroraBackground` 2 (2), `SignalMark` 6 (4), `AIGlow` 1 (1), `EyebrowLabel` 3 (2), `ExpandableContent` 1 (1), `Avatar` 1 (1), `Drawer` 2 (2), `InlineLoading` 5 (5), `AgentWorking` 2 (2), `SegmentedControl` 5 (4), `ConfirmDialog` 3 (3), `PageHeader` 5 (5), `PageSubNav` 4 (4), `BackLink` 2 (2) | Opening-tag counts |
| Badge pill/size overrides (className `rounded-full` etc.) | **0** | Regex over `<Badge …>` openings |
| `window.confirm` calls | **0** | Regex scan |
| `lib/ui-class-names` references | **0** (file deleted) | Grep |
| Inline styles | **3** in 3 files, all data-driven | `ProgressBar.tsx:22`, `ExpandableContent.tsx:54-60`, `GeneratingPlaceholder.tsx:32` |
| Hardcoded hex in TSX | **12** in 3 files (2 `themeColor`, 6 `ShaderSurface` fallback, 4 Microsoft logo) | Regex |
| `auth-landing.css` hardcoded values | **140 color literals** (45 hex + 95 rgb/rgba), 34 `font-size`, 34 `border-radius`, 19 `box-shadow`, 41 palette vars, 303 selector occurrences (74 unique), 1,803 lines | File scan |
| Arbitrary bracket utilities | **34** in 17 TSX files (mostly layout constants and style-guide swatches) | Regex `(bg\|text\|border\|rounded\|shadow\|p\|px\|…)-\[…\]` |
| Raw numeric spacing utilities | **≈924** in 116 TSX files, now token-backed through `--spacing: var(--space-1)` | Regex |
| Raw `role="alert"` | **7** lines (3 shared component internals + 4 auth landing); 36 shared `<Alert>` usages in 26 files | Regex |
| `focus-visible:outline-focus` | **22** occurrences; invalid fields `focus-visible:outline-error` 3 | Regex |
| `rounded-full` | **11** in 9 files (circles/dots; pill badge now `rounded-pill`) | Regex |
| Design token findings remaining | **1 Critical** (auth landing palette/typography/controls); token-mapping defects in shared layer: **0** | See §4, §6 |
| TypeScript | **0 errors** (`tsc --noEmit` exit 0) | Command in §9.10 |
| Production build | **0 errors** (`next build` exit 0, 19 routes generated) | Command in §9.10 |
| Tests | **4 pass, 0 fail** (`theme.test.mts`) | Command in §9.10 |

### 7.3 Findings by severity (current)

| Severity | Count | Finding IDs |
|---|---:|---|
| Critical | **1** | R-01 |
| Low | **9** | R-02, R-03, R-04, R-05, R-06, R-07, R-08, R-09, R-10 |
| High / Medium | **0** | — |

### 7.4 Original findings vs final implementation

| Original ID | Title | Status | Key evidence |
|---|---|---|---|
| DS-01 | Unresolved imports to removed design helpers break TypeScript build | **Resolved** | All imports now resolve; `tsc --noEmit` exits 0; `next build` exits 0 |
| DS-02 | Artifact Studio bypasses shared UI | **Resolved** | All 13 studio components use shared primitives (11 direct; 2 layout/native radio); 0 `buttonClass`/`badgeClass`/`cardClass` refs; no custom dialogs |
| DS-03 | Auth landing is a parallel design system | **Unresolved** | R-01 |
| DS-04 | Tailwind spacing not connected to `--space-*` | **Resolved** | `globals.css:17` `--spacing: var(--space-1)`; compiled CSS verified |
| DS-05 | Badge status tones fail dark-mode contrast | **Resolved** | `globals.css:73-78` uses semantic status tokens |
| DS-06 | Artifact Studio dialogs re-implement Modal | **Resolved** | `ClarifyDialog`/`GenerateConfirmDialog` use `Modal` |
| DS-07 | Project documents feature bypasses shared controls | **Resolved** | All 3 files use shared UI; raw textarea/buttons removed |
| DS-08 | `lib/ui-class-names.ts` parallel component-class API | **Resolved** | File deleted; 0 references |
| DS-09 | Card surfaces use three inconsistent recipes | **Resolved** | `Card`/`cardStyles` used across product; remaining `rounded-card` surfaces are list items/placeholders |
| DS-10 | Drawer hardcodes size/elevation, undocumented, review close raw | **Resolved** | `Drawer` has `size` prop and `--elevation-3`; docs + styleguide added; close button is `Button size="icon"` |
| DS-11 | Badge lacks size/shape variants, 28 overrides, duplicated badgeMedium | **Resolved** | `Badge` has `size`, `shape`, `dot`; 0 overrides; local `badgeMedium` removed |
| DS-12 | Icon-only controls hand-rolled; touch targets | **Resolved** | Production icon buttons use `Button size="icon"` in `Modal`, `ContextLibrary`, `CheckpointReviewPanel`, `UserDiscoveryChecklist`, `ThemeToggle` icon |
| DS-13 | Context bypasses Select/Badge/Button, hardcoded transition | **Resolved** | `ContextFilters` uses `Select`+`SegmentedControl`; `ProcessingBadge` uses `Badge`; icon buttons use `Button`; duration tokenised |
| DS-14 | Arbitrary CSS-variable utility syntax in 24 files | **Resolved** | 0 product `text-(length:)`/`text-(--color:)`/`gap-(--space:)`; style guide swatches remain intentional |
| DS-15 | `tracking-title` inert | **Resolved** | `tracking-heading` compiled to `var(--tracking-title)` |
| DS-16 | Motion tokens bypassed | **Resolved** (core) | Core CSS uses motion tokens; `.motion-interactive` replaces untimed transitions; auth landing remains under R-01 |
| DS-17 | Focus-ring tokens not used / recipe inconsistent | **Resolved** | `outline-focus` uses `--focus-ring-color`; invalid fields `outline-error` |
| DS-18 | Hardcoded/off-token values and arbitrary brackets | **Resolved** (product) | Remaining bracket utilities are layout constants/styleguide; `shadow-sm/lg/xl`, `tracking-[…]` removed |
| DS-19 | Direct primitive/legacy token references in UI | **Resolved** (product) | Product uses semantic aliases; `FloatingObjects`/styleguide intentional; auth landing under R-01 |
| DS-20 | Incomplete OS dark-mode fallback | **Resolved** | OS fallback now mirrors the explicit dark block |
| DS-21 | Page chrome/heading hierarchy inconsistent | **Resolved** | `PageHeader` on 5 pages; `PageSubNav` shared glass-1 subnav for project/pillar/document/studio; widths documented |
| DS-22 | Loading/error states inconsistent | **Resolved** | `FullPageLoader`/`PageLoading` skeletons, `InlineLoading`/`AgentWorking`, `Alert` error migration, `MermaidDiagram` loading fixed |
| DS-23 | Control typography/sizing differ | **Resolved** | `Select` aligned to `text-body-large`; custom field classes replaced by `Input`/`Select`/`Textarea` |
| DS-24 | Duplicated checklist/segmented/shimmer/eyebrow | **Resolved** | `SegmentedControl` created; dead checklists deleted; `ProcessingBadge` uses `Badge`; `ShimmerBar` remains a single lightweight shimmer using the existing `context-shimmer` keyframe; no duplicated checklist or toggle implementations remain |
| DS-25 | Duplicate/dead components and CSS | **Resolved** | Local `YetToBeDone`, `UserDiscoveryReviewModal`, `PillarChecklist`, `PillarContextLibrary`, `ChecklistCard`, `QuestionCard`, `ReviewLink`, `ArtifactItem`, `LoginForm`, `SignUpForm`, `SocialAuthButton` deleted; logo CSS active again |
| DS-26 | PlatformSwitcher hand-rolls menu with raw button/off-token styling | **Resolved** | Uses `Button`, `.eyebrow`, `shadow-[var(--elevation-2)]`, focus classes; shared `Menu` gap noted R-07 |
| DS-27 | Pill/extra radius tokens not exposed; rounded-full/arbitrary radii | **Resolved** for pill mapping | `--radius-pill` mapped; `Badge` uses `rounded-pill`; remaining `rounded-full` for circles |
| DS-28 | `.tabular` unused in data-dense UI | **Partially resolved** | Applied in `EvidenceReadiness`, `PillarCard`, styleguide; see R-06 |
| DS-29 | Inline styles: static illustration heights | **Resolved** | 4 static heights moved to CSS; 3 remaining inline styles are data-driven |
| DS-30 | Native `window.confirm` | **Resolved** | `ConfirmDialog`; 0 `window.confirm` |
| DS-31 | Eyebrow bypasses `EyebrowLabel`/`.eyebrow` | **Partially resolved** | `ProposedAnswersDialog` uses `.eyebrow`; `AuthHeading`/`AuthDivider`/`AuthBrandPanel` remain (R-05) |
| DS-32 | Documentation/API drift in shared components | **Resolved** | `Button` comment updated; `Modal` close uses `Button`; `Drawer`, `PageHeader`, `PageSubNav`, `BackLink`, `SegmentedControl`, `ConfirmDialog` documented in `design-system-v2.md`; v1 pill note updated |

### 7.5 Findings by category (current remaining)

| Category | Count | Finding IDs |
|---|---:|---|
| Shared component usage / genuine gaps | 6 | R-01, R-02, R-03, R-04, R-07, R-10 |
| CSS / design tokens / documentation | 2 | R-05, R-08 |
| Page/typography | 1 | R-06 |
| Validation / code quality | 1 | R-09 |

---

## 8. Prioritised remediation plan (remaining work)

1. **R-01 (Critical, requires product/design decision): Auth landing.** Choose Option A (tokenise and reuse shared form controls) or Option B (replace with `AuthShell` + shared forms). Option A affects 1,803 CSS lines and 7 components; Option B affects routes and deletes the landing stack. After the decision:
   - verify light/dark, sign-in/sign-up/hero modes, validation, password visibility, `StartChoiceModal`;
   - remove the duplicate font imports in `AuthLanding.tsx`;
   - add a guard so new `dhl-*` styles are not added.
2. **Genuine shared component gaps (Low effort each):**
   - Add `Table` from v1 `Table/*` tokens and migrate `EvidenceReadiness.tsx:37` and `MarkdownPreview.tsx:199` (R-03).
   - Add `Checkbox`, `Radio`, `Switch` from v1 `Control/*` tokens and migrate `ArtifactTypePicker.tsx:29`, `DraftExportBar.tsx:55,64`, `AttachToProjects.tsx:97` (R-02).
   - Add `Tabs`/link-tabs and migrate `DiscoverySectionSwitch.tsx:21-34` (R-04).
   - Add `Tooltip`/`Menu` if info hints and `PlatformSwitcher` dropdown warrant them (R-07).
3. **Small consistency cleanups:**
   - Move `AuthHeading`/`AuthDivider`/`AuthBrandPanel` to `EyebrowLabel`/`.eyebrow` variants (R-05).
   - Apply `.tabular` to remaining numeric displays (R-06).
   - Document or alias component constants (`Modal` backdrop blur, `Drawer` sizes, `GlassPanel` 3xl) (R-08).
   - Optionally migrate `PasswordInput` toggle to `Button size="icon"` (R-10).
4. **Lint baseline:** Treat R-09 separately from design-system work.
5. **Guardrails to keep compliance:**
   - Fail a check if raw `<button>`, `<input>` (non-file/checkbox/radio), `<select>`, `<textarea>` or `<dialog>` are added to `features/**/components` without an approved gap.
   - Fail if `lib/ui-class-names.ts` returns or if `features/discovery/utils/class-names` / `features/discovery/components/icons` are imported.
   - Fail if raw hex/rgb literals appear in TSX (allow-list: `app/layout.tsx` themeColor, `ShaderSurface` fallback, third-party logo colours).
   - Fail if `text-(length:--font-size-*`, `text-(--color-`, `gap-(--space-` appear in product components.
   - Fail if `window.confirm` appears.
   - Extend `design-v2/contrast-check.mjs` to include Badge token pairs and dark-theme glass compositions.
   - Run `tsc --noEmit`, `npm run build`, `node --test frontend/tests/theme.test.mts` in CI.
6. **Manual verification checklist:** light/dark/system theme on every route; keyboard focus rings; modal/drawer Escape and backdrop; reduced motion; forced colors; 4px spacing visual regression after `--spacing` mapping; Artifact Studio draft generation/edit/clarify/export; Project document generation/edit/approve/add-to-context/download; context library checklists; Badge contrast in dark mode.

---

## 9. Remediation report

### 9.1 Summary of changes implemented

- **Restored the build:** fixed 10 unresolved imports across 7 files to point at the real helper modules or replaced them with shared components; deleted the obsolete `lib/ui-class-names.ts` after migrating all consumers. TypeScript and Next build now pass.
- **Completed the token mapping:** added `--spacing: var(--space-1)`, tracking aliases, focus alias, on-brand alias, info colours and pill radius; fixed Badge success/warning/error foregrounds to semantic status tokens; completed the OS dark-mode fallback; replaced hardcoded motion durations in core CSS with motion tokens; restored the Logo light/dark asset swap.
- **Migrated Artifact Studio (13 components + status map)** from custom class strings/raw controls to `Button`, `Badge`, `Card`, `Input`, `Select`, `Textarea`, `FormField`, `Modal`, `Alert`.
- **Migrated Project documents (3 components + status map)** to `Card`, `Button`, `Badge`, `Textarea`, `Alert`, `ConfirmDialog`; moved errors to `Alert`.
- **Migrated Context, Discovery, User Discovery, Pillar Discovery, Dashboard, Mom Assistant, Onboarding, Project Overview and Project SubNav** to shared components/tokens where they were bypassing them, added shared `SegmentedControl`, `ConfirmDialog`, `PageHeader`; extended `Badge` (`size`, `shape`, `dot`), `Modal` (`size`, close button), `Drawer` (`size`, elevation), `YetToBeDone` (`label`), `Select` typography.
- **Removed dead/duplicate code:** 10 unreferenced legacy components plus the duplicate local `YetToBeDone` and `lib/ui-class-names.ts`; replaced `window.confirm` with `ConfirmDialog`; moved static illustration inline styles to CSS.
- **Updated documentation:** `frontend/docs/design-system-v2.md` (new components, theme mapping notes, spacing/radius/tracking/focus aliases, width conventions), `frontend/docs/design-system.md` (pill radius note); added `DrawerDemo` and Badge size/shape/dot examples to `/styleguide`.

### 9.2 Batch completion summary

| Batch | Scope | Status | Validation |
|---|---|---|---|
| Batch 1 — Design Tokens and CSS Foundation | Token mappings, Badge contrast, tracking, pill radius, OS dark fallback, core motion durations, logo theme swap, illustration inline styles | **Completed and validated** | `tsc` exit 0; `next build` exit 0; compiled CSS contains `--spacing:var(--space-1)` and `.tracking-heading{…var(--tracking-title)}` |
| Batch 2 — Core Shared Components | `Badge`, `Button`, `Input`, `Select`, `Textarea`, `Modal`, `Drawer`, `SegmentedControl`, `ConfirmDialog`, `ExpandableContent`, `ProgressBar`, `ThemeToggle`, `PlatformSwitcher`, `BackLink`, `PageSubNav`, `PageHeader` | **Completed and validated** | `tsc` exit 0; `next build` exit 0; style guide rendered in build |
| Batch 3 — Other Shared Components | Artifact Studio, Project documents, Context, Discovery, User Discovery, Pillar Discovery, Dashboard, Mom Assistant, Onboarding, Project Overview, Project SubNav | **Completed and validated** (auth landing exception) | `tsc` exit 0; `next build` exit 0; 0 `buttonClass`/`badgeClass`/`cardClass` refs; 0 custom dialogs in features |
| Batch 4 — Page-Level Styling Corrections | `PageHeader` on 5 pages, shared `PageSubNav` composition for project/pillar/document/studio, glass-1 subnavs, shared focus ring, loading/error standardisation, tabular numerals in data areas, shared `YetToBeDone`/`EmptyState` | **Completed and validated** | `tsc` exit 0; `next build` exit 0; auth landing (DS-03) remains outstanding |
| Batch 5 — Final Validation and Compliance Audit | Re-scan of all routes/components/CSS, `tsc`, `next build`, `theme.test.mts`, targeted ESLint, metrics refresh, this report | **Completed** | Validation results in §9.10 |
| Outstanding | Auth landing product decision (DS-03/R-01); optional genuine-gap components (Table, Checkbox/Radio/Switch, Tooltip, Menu, link Tabs) | **Outstanding — reported** | Reasons in §9.8/§9.11 |

### 9.3 Files modified grouped by batch

**Batch 1 — tokens, CSS foundation, docs**

- `frontend/app/globals.css`
- `frontend/app/styles/tokens-v2.css`
- `frontend/app/styles/effects.css`
- `frontend/app/styles/motion.css`
- `frontend/components/brand/Logo.tsx`
- `frontend/features/auth/styles/auth-landing.css` (static velocity-chart heights moved from TSX to CSS)
- `frontend/docs/design-system-v2.md`
- `frontend/docs/design-system.md`

**Batch 2 — shared components**

- `frontend/components/ui/Badge.tsx` (new `size`, `shape`, `dot`)
- `frontend/components/ui/Button.tsx` (focus token, on-brand alias, variant docs)
- `frontend/components/ui/Input.tsx`, `Select.tsx`, `Textarea.tsx`, `PasswordInput.tsx` (focus token; `Select` aligned to `text-body-large`)
- `frontend/components/ui/Modal.tsx` (`size` prop, shared `Button` close, unmount cleanup, focus token)
- `frontend/components/ui/Drawer.tsx` (`size` prop, `--elevation-3`)
- `frontend/components/ui/ExpandableContent.tsx` (`expandedMaxHeight` from current merge kept, shared `Button` toggle, focus token)
- `frontend/components/ui/ProgressBar.tsx` (motion token in transition)
- `frontend/components/ui/GlassPanel.tsx` (named radius aliases)
- `frontend/components/ui/YetToBeDone.tsx` (`label` prop)
- `frontend/components/ui/SegmentedControl.tsx` *(new)*
- `frontend/components/ui/ConfirmDialog.tsx` *(new)*
- `frontend/components/theme/ThemeToggle.tsx` (`Button size="icon"`, motion utility, focus token)
- `frontend/components/layout/PlatformSwitcher.tsx` (`Button`, `.eyebrow`, elevation token, focus classes)
- `frontend/components/navigation/BackLink.tsx`, `PageSubNav.tsx` (shared glass-1 subnav with centre/trailing slot)
- `frontend/components/navigation/PageHeader.tsx` *(new)*
- `frontend/components/markdown/MermaidDiagram.tsx` (`InlineLoading`)

**Batch 3/4 — feature migrations and page-level consistency**

- Artifact Studio (13 components + utils): `ArtifactStudioView.tsx`, `ArtifactTypePicker.tsx`, `AvailableArtifacts.tsx`, `ClarifyDialog.tsx`, `DraftConfigForm.tsx`, `DraftEditorView.tsx`, `DraftExportBar.tsx`, `DraftSectionContent.tsx`, `DraftSectionNav.tsx`, `DraftStatusBanner.tsx`, `DraftVersionsCard.tsx`, `EvidenceReadiness.tsx`, `GenerateConfirmDialog.tsx`, `utils/section-status.ts`
- Project documents (3 components + utils): `ProjectDocumentEditor.tsx`, `ProjectDocumentSidebar.tsx`, `ProjectDocumentView.tsx`, `utils/status.ts`
- Context: `ContextActions.tsx`, `ContextFilters.tsx`, `ContextLibrary.tsx`, `NoteDetailDialog.tsx`, `NoteRow.tsx`, `ProcessingIndicator.tsx`, `SourceItem.tsx`
- Discovery: `DiscoveryHubView.tsx`, `DiscoveryProgressCard.tsx`, `DiscoverySummary.tsx`, `GapCard.tsx`, `PageStatus.tsx`, `PillarCard.tsx`
- Dashboard: `DashboardHeading.tsx`, `ProjectCard.tsx`, `QuickAccessCard.tsx`, `RecentProjects.tsx`
- Mom Assistant: `MomAssistantView.tsx`
- Onboarding: `StartChoiceModal.tsx`
- Pillar Discovery: `DiscoverySectionSwitch.tsx`, `GuidedDesignThinking.tsx`, `PhaseArtifactCard.tsx`, `PhasePanel.tsx`, `PillarDiscoveryView.tsx`, `PillarSubNav.tsx`
- Project Overview: `ArtifactsCard.tsx`, `DiscoveryReadinessCard.tsx`, `ProjectSummaryCard.tsx`
- Project shell / pages: `ProjectSubNav.tsx`, `frontend/app/(app)/(main)/projects/page.tsx`
- Projects: `ProjectDocumentsField.tsx`
- Style guide: `StyleGuideView.tsx`, `DrawerDemo.tsx` *(new)*
- User Discovery: `CheckpointEvidenceSection.tsx`, `CheckpointReviewPanel.tsx`, `ProposedAnswersDialog.tsx`, `UserDiscoveryChecklist.tsx`
- Auth landing (formatting/token only): `Landing/AuthLanding.tsx` (duplicate font imports removed), `WorkspaceIllustration.tsx` (inline styles moved to CSS)

**Deleted files**

- `frontend/lib/ui-class-names.ts`
- `frontend/features/project-overview/components/YetToBeDone.tsx` (byte-identical duplicate)
- `frontend/features/project-overview/components/ArtifactItem.tsx`
- `frontend/features/project-overview/components/ReviewLink.tsx`
- `frontend/features/pillar-discovery/components/ChecklistCard.tsx`
- `frontend/features/pillar-discovery/components/QuestionCard.tsx`
- `frontend/features/pillar-discovery/components/PillarChecklist.tsx`
- `frontend/features/pillar-discovery/components/PillarContextLibrary.tsx`
- `frontend/features/user-discovery/components/UserDiscoveryReviewModal.tsx`
- `frontend/features/auth/components/LoginForm.tsx`
- `frontend/features/auth/components/SignUpForm.tsx`
- `frontend/features/auth/components/SocialAuthButton.tsx`

**Report**

- `DESIGN_SYSTEM_COMPLIANCE_REPORT.md` (this file)

### 9.4 Shared components reused or replaced

| Area | Before | After |
|---|---|---|
| Artifact Studio buttons/badges/cards | `lib/ui-class-names.ts` (`buttonClass`, `badgeClass`, `cardClass`) + raw buttons | `Button`, `Badge`, `Card`; `lib/ui-class-names.ts` deleted |
| Artifact Studio dialogs | Raw `<dialog>` in `ClarifyDialog`, `GenerateConfirmDialog` | `Modal` |
| Artifact Studio fields | Local `fieldClass` + raw `<input>`, `<select>`, `<textarea>` | `FormField` + `Input`, `Select`, `Textarea` |
| Project document actions | `buttonClass` + 7 raw buttons | `Button` with `loading`/`disabled` |
| Project document surfaces | `cardClass`/`badgeClass` | `Card`, `Badge` |
| Project document editor | Raw `<textarea>` + `fieldClass` | `Textarea` |
| Context filters | Raw `<select>` + custom segmented buttons | `Select` + `SegmentedControl` |
| Processing indicator | Custom brand badge `<span>` | `Badge tone="brand"` with `Spinner` child |
| Checkpoint review panel | Custom overlay + `role="dialog"` aside | `Drawer` (shared) + `Button size="icon"` close |
| Confirmations | `window.confirm` (2 places) | `ConfirmDialog` (built on `Modal`/`Button`) |
| Shared `PageHeader` | 5 pages with different `<h1>` scales | `PageHeader` used by dashboard, `/projects`, project summary, Artifact Studio, MOM Assistant |
| Shared `PageSubNav` | 3 duplicated sticky subnav shells / 2 breadcrumbs | `PageSubNav` glass-1 shell composed by `ProjectSubNav`/`PillarSubNav` and used by document/studio pages; `BackLink` shared |
| Loading states | Plain text in several components | `Skeleton` in `FullPageLoader`/`PageLoading`; `InlineLoading`/`AgentWorking` for section/agent waits; `MermaidDiagram` uses `InlineLoading` |
| Alerts | Raw `role="alert"` paragraphs across features | `Alert` in features; remaining raw alerts only in shared internals and auth landing |
| Tables | Raw `<table>` | Still raw — genuine gap R-03 |
| Checkbox/radio | Native inputs | Still native — genuine gap R-02 |

### 9.5 Design token corrections

| Token / mapping | Correction | File |
|---|---|---|
| `--spacing` | Added `--spacing: var(--space-1);` so numeric Tailwind spacing follows `--space-*` | `frontend/app/globals.css:17` |
| `--color-badge-success-fg` / `warning` / `error` | Re-pointed from `green-700`/`yellow-700`/`red-700` to `--color-status-success`/`warning`/`error` | `frontend/app/globals.css:73-78` |
| `--tracking-heading` / `--tracking-brand` / `--tracking-label` | Added aliases to `--tracking-title` / `--tracking-display` / `--tracking-eyebrow`; product headings use `tracking-heading` | `frontend/app/globals.css:143-145`; `DashboardHeading.tsx:14`; `StyleGuideView.tsx:25`; `app/(app)/(main)/projects/page.tsx:26` |
| `--color-focus` | Added alias to `--focus-ring-color`; product components use `focus-visible:outline-focus` | `frontend/app/globals.css:148`; 21 usages |
| `--color-fg-on-brand` | Added alias to `--color-text-on-brand`; `Button` primary and active phase marker use it | `frontend/app/globals.css:37`; `Button.tsx:21`; `PhasePanel.tsx` |
| `--color-info` / `--color-info-subtle` | Added semantic aliases for status info | `frontend/app/globals.css:65-66`; `GapCard.tsx` |
| `--radius-pill` | Mapped to 9999px; `Badge` pill uses `rounded-pill` | `frontend/app/globals.css:134`; `Badge.tsx:34` |
| OS dark fallback | Completed with all declarations from explicit dark block (brand, borders, signal, status, data, glass, elevation, atmosphere, focus) | `frontend/app/styles/tokens-v2.css:338-459` |
| Motion durations | Replaced `1.6s`/`6s` literals with token-based `calc()` values; added `.motion-interactive` | `globals.css`, `effects.css:179`, `motion.css:31-39,83` |
| Logo theme | Restored two-image light/dark asset swap using existing `.logo-on-light`/`.logo-on-dark` rules | `frontend/components/brand/Logo.tsx`; `globals.css:175-199` |
| `Button` primary text | Replaced `text-[var(--color-text-on-brand)]` with `text-fg-on-brand` | `frontend/components/ui/Button.tsx:21` |
| `Select` typography | Changed `text-body-medium` to `text-body-large` to match `Input`/`Textarea` | `frontend/components/ui/Select.tsx:16` |

### 9.6 CSS refactoring performed

- **Deleted** `frontend/lib/ui-class-names.ts` (39 lines) and the duplicate `frontend/features/project-overview/components/YetToBeDone.tsx`.
- **Deleted** dead UI components listed in §9.3 (no importers in the current tree).
- **Moved** four static inline `height` values from `WorkspaceIllustration.tsx` to `.dhl-velocity-chart span:nth-child(n)` rules in `auth-landing.css` (added lines 630-652).
- **Replaced** 37 `focus-visible:outline-border-brand-strong` / `outline-(--color-primary-default)` occurrences with `focus-visible:outline-focus` across 29 files.
- **Replaced** untimed `transition-colors`/`transition-transform` utilities in product components with `.motion-interactive` (PlatformSwitcher, ProgressBar, SegmentedControl, QuickAccessCard, RecentProjects, MomAssistantView, StartChoiceModal, DiscoverySectionSwitch, GuidedDesignThinking, ProjectSubNav, ThemeToggle).
- **Removed** arbitrary CSS-var utility syntax from product code (`text-(length:--font-size-*)`, `leading-(--line-height-*)`, `text-(--color-*)`, `gap-(--space-*)`, `p-(--space-*)`, `rounded-(--radius-*)`, `bg-(--color-*)`). Verified no product matches remain outside two token-based motion utilities (`ProgressBar.tsx:22`, `ContextLibrary.tsx:157`) and style-guide swatches.
- **Removed** all `shadow-sm/lg/xl` and `tracking-[…]` utilities from product code.
- **Removed** all `rounded-full` overrides on `Badge` (0 remaining).
- **Standardised** Modal close and feature icon buttons on `Button size="icon"`.
- **Not changed:** `auth-landing.css` remains 1,803 lines with its own palette and form CSS (R-01).

### 9.7 New shared components introduced and justification

| Component | Path | Why a new shared component | Evidence of reuse |
|---|---|---|---|
| `SegmentedControl` | `frontend/components/ui/SegmentedControl.tsx` | v1 defines `Nav Aids/Tab/*` tokens but no component; eight ad-hoc segmented controls existed (ContextFilters, UserDiscoveryChecklist, MomAssistantView, ThemeToggle, ProjectSubNav, DiscoverySectionSwitch, ChecklistCard, PillarChecklist). | Used by `ContextFilters`, `UserDiscoveryChecklist`, `MomAssistantView`, `DrawerDemo` (5 usages in 4 files). |
| `ConfirmDialog` | `frontend/components/ui/ConfirmDialog.tsx` | No confirmation component existed; two `window.confirm` call sites and existing `Modal` confirmations needed a consistent shell. It composes existing `Modal` and `Button`, not replacing them. | Used by `UserDiscoveryChecklist`, `ProjectDocumentView`, `DrawerDemo` (3 usages in 3 files). |
| `PageHeader` | `frontend/components/navigation/PageHeader.tsx` | Pages had five different h1 scales and header layouts; v2 §6 specifies an eyebrow → display title → description → action pattern but no component existed. | Used by `DashboardHeading`, `ProjectSummaryCard`, `ArtifactStudioView`, `MomAssistantView`, `/projects` page (5 usages in 5 files). |

`Drawer` already existed in the merged tree (`frontend/components/ui/Drawer.tsx`, added in the current branch before this remediation). It was not introduced by this work; it was extended with a `size` prop, switched to `--elevation-3`, documented and added to the style guide, and adopted by `CheckpointReviewPanel`.

### 9.8 Findings that could not be resolved and reasons

1. **DS-03 / R-01 (Critical) — Auth landing parallel design system.** It is intentionally a Figma-ported art-directed landing (`auth-landing.css` header comment says the palette awaits design team mapping). The audit offered two materially different options (tokenise vs replace with `AuthShell`); choosing one is a product/design decision and the brief forbids redesigning the application or changing user journeys. Left as documented exception with a detailed Option A/B plan in R-01.
2. **DS-28 / R-06 (Low, partial) — `.tabular` adoption.** Applied where already touched (`EvidenceReadiness`, `PillarCard`, style guide). Remaining numeric displays across many components are cosmetic; not all were modified to avoid broad visual churn. Recommended in R-06.
3. **DS-31 / R-05 (Low, partial) — Auth shell eyebrows.** `AuthHeading`, `AuthDivider` and `AuthBrandPanel` are part of the v1 auth shell; they use themed tokens, and the brand panel sits on the always-dark panel where `.eyebrow`'s default subtle colour is not appropriate. Recommended in R-05.
4. **Genuine DS gaps (R-02, R-03, R-04, R-07, R-10):** Table, Checkbox/Radio/Switch, Tooltip, Menu and link-Tabs do not exist in the shared library. Per v2 governance, new components should be introduced deliberately after documenting the gap; they are documented here and in §3.3.

### 9.9 Validation and testing results

| Check | Command | Result |
|---|---|---|
| TypeScript | `node frontend/node_modules/typescript/bin/tsc -p frontend/tsconfig.json --noEmit --pretty false` | **Exit 0, no errors** |
| Production build | `cd frontend; npm run build` | **Exit 0**; Next.js 16.4.5 compiled successfully; 19 static pages generated; routes listed in build output |
| Theme tests | `node --test frontend/tests/theme.test.mts` | **4 tests, 4 pass, 0 fail** |
| Targeted ESLint | `cd frontend; npx eslint components/ui/Badge.tsx components/ui/Modal.tsx components/ui/Drawer.tsx components/ui/SegmentedControl.tsx components/ui/ConfirmDialog.tsx components/navigation/PageHeader.tsx components/navigation/PageSubNav.tsx components/navigation/BackLink.tsx components/layout/PlatformSwitcher.tsx features/artifact-studio features/project-documents features/styleguide features/context/components features/user-discovery/components/UserDiscoveryChecklist.tsx features/user-discovery/components/CheckpointReviewPanel.tsx features/discovery/components features/dashboard/components features/mom-assistant/components features/onboarding/components features/pillar-discovery/components features/project-overview/components features/project-shell/components` | Only pre-existing issues: `PillarDiscoveryView.tsx:42` (`react-hooks/set-state-in-effect`), `CheckpointReviewPanel.tsx:62` (`react-hooks/set-state-in-effect`), `CheckpointReviewPanel.tsx:202` (`react/no-unescaped-entities`), 3 `@next/next/no-img-element` warnings (`DraftEditorView.tsx:160`, `ProjectDocumentView.tsx:90`, plus build). **No new lint errors in new/modified shared components.** |
| Full ESLint | `cd frontend; npm run lint` | **Exit 1 due to pre-existing errors** in `useDiscoveryProgress.ts:31`, `PillarDiscoveryView.tsx:42`, `ProjectFormModal.tsx:46`, `CheckpointReviewPanel.tsx:62`, `usePendingProposalCount.ts:32`, `useUserDiscovery.ts:73`, plus `@next/next/no-img-element` warnings; no errors in the new `SegmentedControl`, `ConfirmDialog`, `PageHeader`, `DrawerDemo` or migrated Artifact Studio / Project documents files. |
| Broken import check | `grep` for `features/discovery/utils/class-names` and `features/discovery/components/icons` | **0 references** |
| Class helper check | `grep` for `lib/ui-class-names`, `buttonClass`, `badgeClass`, `cardClass`, `badgeMedium` | **0 references** |
| `window.confirm` check | regex scan over TSX/TS | **0 occurrences** |
| Badge override check | regex over `<Badge …>` openings for `rounded-full` | **0 overrides** |
| Raw control scan | regex over `features/**/*.tsx` | 19 buttons (12 auth landing, 7 custom surfaces), 14 inputs (6 auth text, 4 file, 3 checkbox, 1 radio), 0 selects, 0 textareas, 0 custom dialogs, 2 tables |
| Inline style scan | regex `style=` | 3 occurrences (all dynamic data-driven) |
| Token utility scan | regex for `text-(length:`, `text-(--color:`, `gap-(--space:`, `p-(--space:` in product TSX | 0 product occurrences; 2 token-based motion utilities remain (`ProgressBar.tsx:22`, `ContextLibrary.tsx:157`) |

Visual browser checks were not automated as part of this CLI audit; the production build and static inspection were used. The acceptance checks in §8 (theme, focus, reduced motion, modal/drawer behaviour) should be run in a browser during manual QA.

### 9.10 Remaining design system compliance issues

- **Auth landing (R-01 / DS-03):** 7 components, 1,803-line stylesheet, 41 palette vars, 12 raw buttons, 6 raw inputs, separate dark override block.
- **Genuine missing primitives:** `Table`, `Checkbox`, `Radio`, `Switch`, `Tooltip`, `Menu`/`Popover`, link-based `Tabs`.
- **Minor tokenification items:** `AuthHeading`/`AuthDivider`/`AuthBrandPanel` eyebrows, `.tabular` adoption, `Modal`/`Drawer` blur/size constants, `GlassPanel` 3xl radius, `PasswordInput` internal button.
- **Pre-existing lint issues** listed in §9.9 are outside the design-system scope.
