# Design System Compliance Audit Report

| Field | Value |
|---|---|
| Project | Discovery Hub, frontend (Next.js 16 App Router, React 19, Tailwind CSS v4) |
| Audit date | 2026-12-30 |
| Branch / commit audited | `feature/ui-updates` at `743057c` ("Update views to use shared components from v2 design system") |
| Authoritative design system | **C5i Design System v2 "Signal Glass"**, [frontend/docs/design-system-v2.md](frontend/docs/design-system-v2.md), built on v1 [frontend/docs/design-system.md](frontend/docs/design-system.md) |
| Machine-readable token mirror | [design-v2/tokens.json](design-v2/tokens.json), [design-v2/contrast-report.md](design-v2/contrast-report.md), [design-v2/motion.md](design-v2/motion.md) |
| Method | Static inspection of every route, layout, boundary, shared component, feature component, hook-side UI, and stylesheet in `frontend/`. Counts are from repository-wide scans (method noted per metric). |
| Source modifications | **None.** Only this report was created. |

> The v2 spec is treated as the source of truth per the brief. The v1 document is referenced only where v2 explicitly preserves v1 names (for example the type scale and the `Input/`, `Badge/` component token families).

---

## 1. Executive summary

Discovery Hub already ships a well-built **v2 token layer** (`tokens.css`, `tokens-v2.css`, `effects.css`, `motion.css`, `globals.css`) and a **25-component shared UI library** in `frontend/components/ui/`. Most product screens (projects, project overview, context library, dashboard, MOM Assistant, user discovery) use those primitives. However, the application is **only partially compliant** because three large areas bypass the design system entirely and one foundational token mapping is missing.

**Overall assessment: Partially compliant (≈63 of 106 feature components consume at least one shared UI primitive; 22 components in 3 feature areas consume none; 3 Critical, 6 High, 15 Medium, 6 Low findings).**

### The five things that matter most

1. **Artifact Studio runs on a parallel class API instead of the design system (Critical, DS-01 / DS-07).** Its 13 components import only one shared UI component (`ExpandableContent`); buttons, badges, cards, inputs, selects, textareas and both dialogs are hand-built from `frontend/lib/ui-class-names.ts` and raw HTML. The class map also diverges from the real `Button`/`Badge`/`Card` (different radius, border, shadow, focus colour, pill radius).
2. **The `/login`, `/signup` and `/welcome` screens are a second design system (Critical, DS-03).** `frontend/features/auth/styles/auth-landing.css` is 1,719 lines with 41 custom palette variables, 45 hex literals, 95 `rgb/rgba` literals, 31 `font-size` declarations, 34 `border-radius` declarations, 19 `box-shadow` declarations and 285 `dhl-*` classes, plus its own buttons, inputs, alerts, links, eyebrows and hint styles. The v2 files import shared UI zero times.
3. **Design tokens are not wired into Tailwind's spacing scale (Critical, DS-02).** `frontend/app/globals.css` `@theme inline` maps colour, radius, type and some motion tokens but has **no `--spacing` mapping**. Tailwind's numeric utilities (`p-6`, `h-11`, `gap-4`, …) therefore use Tailwind's default `--spacing: 0.25rem`, not `--space-*`. 115 of 167 TSX files use numeric scale classes (≈854 occurrences), and only 21 files reference `--space-*` directly. Visually the values are on a 4px grid, but they are not token-driven.
4. **Shared `Badge` status tones fail contrast in dark mode (High, DS-04).** `globals.css` maps `--color-badge-success-fg` to `--color-green-700`, warning to `--color-yellow-700` and error to `--color-red-700`. `tokens-v2.css` re-tuned the **semantic** status colours for dark mode but did not re-tune these primitives, so dark-mode badges render dark text on dark tints (computed ratios ≈1.78:1, 1.96:1, 1.79:1 against 4.5:1 required). The contrast report only checks semantic pairs, not the badge component tokens.
5. **Project documents and several feature controls bypass shared components (High, DS-06, DS-08, DS-09).** `features/project-documents` has zero shared UI imports; `CheckpointReviewPanel` re-implements a dialog; `ContextFilters` hand-rolls a `<select>` and segmented buttons; `ProcessingBadge` re-implements `Badge`.

### What is done well

- `frontend/components/ui/` has a coherent v2 primitive set: `Button`, `Card`, `Input`, `Textarea`, `Select`, `Badge`, `Alert`, `Modal`, `FormField`, `ProgressBar`, `ProgressRing`, `Skeleton`, `Spinner`, `GlassPanel`, `AuroraBackground`, `ShaderSurface`, `SignalMark`, `AIGlow`, `EyebrowLabel`, `FloatingObjects`, `Avatar`, `SectionCard`, `ExpandableContent`, `PasswordInput`, `YetToBeDone`.
- Theme handling (`ThemeProvider`, `themeScript`, `lib/theme.ts`) is solid: light / dark / system, persisted under `discovery-hub-theme`, pre-hydration script, `color-scheme` and `theme-color` kept in sync.
- Reduced-motion, forced-colors and reduced-transparency fallbacks exist in `effects.css` and `motion.css`, and the print stylesheet is deliberately light.
- `projects`, `project-overview`, `projects` forms, `context` and `mom-assistant` show the intended pattern: `Button` + `FormField` + `Input`/`Textarea`/`PasswordInput` + `Alert` + `Card` + `Modal`.

---

## 2. Design system architecture overview

### 2.1 Implementation inventory

**Documentation / specification**

| Artifact | Path | Role |
|---|---|---|
| v2 spec | `frontend/docs/design-system-v2.md` | Current design system ("Signal Glass"): color, glass tiers, typography, spacing/radius/elevation, component library, motion, patterns, governance |
| v1 spec | `frontend/docs/design-system.md` | Original token reference; explicitly says v2 is current while preserving v1 names |
| Token mirror | `design-v2/tokens.json` | Machine-readable export of `tokens.css` + `tokens-v2.css` |
| Contrast evidence | `design-v2/contrast-report.md` | 58 checked pairs, 0 failing (does not include badge component-token pairs) |
| Motion notes | `design-v2/motion.md` | Motion personality and timings |

**Runtime CSS (6 files, 2,962 lines total)**

| File | Lines | Contents |
|---|---|---|
| `frontend/app/styles/tokens.css` | 210 | v1 primitives: brand, neutral, base/tertiary; font families/weights; type scale (caption 12/16 → heading-1 46/56); 4px spacing scale `--space-1…64`; radii `xs/sm/md/lg/xl`; semantic bg/text/border/icon/primary/status; light + dark + OS dark fallback |
| `frontend/app/styles/tokens-v2.css` | 388 | v2 "Signal Glass": Signal ramp, Ink ramp, display/body font families (Manrope / DM Sans), tracking tokens, radii `2xl/3xl/pill`, semantic re-tune, Signal, AA status colours, data-viz colours, glass tiers 0–3 + inset, elevation 0–4, atmosphere, motion durations/easings, focus tokens; explicit dark theme; partial OS dark fallback |
| `frontend/app/styles/effects.css` | 315 | `.glass-0…3`, `.glass-inset`, `.edge-light`, `.grain`, `.aurora-field`, `.aurora-veil`, `.signal-glow`, `.ai-glow`, `.edge-glow`, degradation tiers (no backdrop-filter, reduced transparency, forced colors/contrast, print), base chrome, `:focus-visible`, `.tabular`, `.eyebrow`, `.display` |
| `frontend/app/styles/motion.css` | 131 | `.motion-fade-in`, `.motion-rise-in`, `.motion-scale-in`, `.motion-slide-in`, `.motion-stagger`, `.pressable`, `.liftable`, `.skeleton-shimmer`, `.theme-transition`, keyframes, reduced-motion overrides |
| `frontend/app/globals.css` | 199 | CSS imports, Tailwind `@theme inline` mapping, body font, heading font rule, brand logo theme swap |
| `frontend/features/auth/styles/auth-landing.css` | 1,719 | Bespoke landing/sign-in design system: `dhl-*` classes, 41-colour palette, forms, illustration, animations, dark-theme override block |

**Shared components**

| Group | Count | Files |
|---|---|---|
| `components/ui` primitives | 25 | `AIGlow`, `Alert`, `AuroraBackground`, `Avatar`, `Badge`, `Button`, `Card`, `ExpandableContent`, `EyebrowLabel`, `FloatingObjects`, `FormField`, `GlassPanel`, `Input`, `Modal`, `PasswordInput`, `ProgressBar`, `ProgressRing`, `SectionCard`, `Select`, `ShaderSurface`, `SignalMark`, `Skeleton`, `Spinner`, `Textarea`, `YetToBeDone` |
| Other shared | 9 | `brand/Logo`, `feedback/EmptyState`, `feedback/ErrorState`, `feedback/FullPageLoader`, `icons/index`, `layout/AppHeader`, `markdown/MermaidDiagram`, `theme/ThemeProvider`, `theme/ThemeToggle` (plus non-visual `theme/theme-script`) |
| Feature components | 106 | `features/*/components/**/*.tsx` |
| Design helpers / duplicates | 2 | `lib/ui-class-names.ts` (parallel Button/Badge/Card class API, 39 lines); `features/project-overview/components/YetToBeDone.tsx` (byte-identical copy of `components/ui/YetToBeDone.tsx`) |

### 2.2 Token layers

- **Primitives** (`tokens.css` + `tokens-v2.css`): brand 50–950, neutral 50–950, signal 50–950, ink 0–1000, base/tertiary green/yellow/orange/red.
- **Semantic**: `--color-bg-*`, `--color-text-*`, `--color-border-*`, `--color-icon-*`, `--color-primary-*`, `--color-status-*`, `--color-signal-*`, `--color-data-1…6`.
- **Component tokens**: Badge mappings in `globals.css:62-74`; v1 spec defines Button, Input, Dropdown, Control, Slider, Badges, Surfaces, Navigation, Feedback/Data display and Calendar tokens.
- **Surface/effect**: glass tiers `--glass-{0..3,inset}-*`, `--elevation-0..4`, `--atmosphere-1..4`, `--focus-ring-*`.
- **Motion**: `--motion-duration-{instant,fast,base,moderate,slow,deliberate,ambient}`, `--motion-ease-*`, `--motion-distance-*`, `--motion-scale-*`, `--motion-stagger`.

### 2.3 CSS architecture and conventions

1. `globals.css` imports `tokens.css` → `tokens-v2.css` → `effects.css` → `motion.css`, then declares `@theme inline` so Tailwind utilities (`bg-surface`, `text-fg`, `rounded-control`, `text-body-large`, …) resolve to CSS variables and follow light/dark.
2. Tailwind v4 is the styling methodology; components use utility classes plus a small set of named CSS utilities (`.glass-*`, `.edge-light`, `.motion-*`, `.pressable`, `.liftable`, `.tabular`, `.eyebrow`, `.display`).
3. Two token-access dialects coexist in TSX:
   - **Theme-alias utilities** (intended): `text-body-large`, `text-fg-muted`, `bg-surface`, `rounded-card`, `border-border-subtle`, `p-6`, `gap-4`.
   - **Arbitrary CSS-variable utilities** (partial adoption, mostly Artifact Studio, Project documents, Discovery): `text-(length:--font-size-body-large)`, `leading-(--line-height-body-large)`, `text-(--color-text-default-subtle)`, `gap-(--space-4)`, `rounded-(--radius-md)`, `p-(--space-5)` — 419 matches across 23 TSX files (181 spacing, 138 colour, 83 font-size/family).
4. `lib/ui-class-names.ts` is a third convention: raw class strings built with `var()` syntax (`bg-(--color-bg-brand-primary)`, etc.) consumed by 14 files (12 components and 2 status-map utilities) in Artifact Studio and Project documents.

### 2.4 How the design system is intended to be consumed (per v2 + v1 docs)

- **Colors:** "use semantic tokens; never hard-code hex/rgb"; primitives only when defining new semantic tokens (v1 §5 rule 2, v2 §7 Do/Don't).
- **Typography:** display = Manrope, body/UI = DM Sans, type scale caption→heading-1, tracking tokens, `.tabular` for data numerals.
- **Spacing:** 4px grid `--space-*`.
- **Radius/shadow:** radius tokens (`rounded-control`, `rounded-card`, `rounded-panel`, `rounded-modal`, or `--radius-*`); elevation tokens `--elevation-*`; glass tiers `GlassPanel` / `.glass-*`; never stack more than two blur layers.
- **Motion:** durations/easings from `--motion-*`; no component hardcodes duration/easing; every animation has a reduced-motion alternative.
- **Focus:** 2px ring at `--focus-ring-color` with 2px offset.
- **Touch targets:** at least 44px on touch layouts (`Button` icon is 36px on pointer and pads to 44px via `pointer-coarse:size-11`).
- **Themes:** every component designed in both light and dark.

### 2.5 Where the implementation of the design system itself has gaps

| Gap | Evidence |
|---|---|
| Spacing tokens not exposed to Tailwind | `globals.css:13-141` has no `--spacing`; only colour/radius/type/motion aliases. `p-*` etc. never resolve to `--space-*` |
| Tracking tokens not exposed | `--tracking-title` (`tokens-v2.css:54`) has no `@theme` mapping, yet `tracking-title` is used in `DashboardHeading.tsx:14` and `StyleGuideView.tsx:25` (class is inert) |
| Pill radius not exposed | `--radius-pill` (`tokens-v2.css:61`) unused; 52 `rounded-full` usages across 17 files |
| Glass/elevation/focus/duration tokens not in `@theme` | Components must write `shadow-[var(--elevation-1)]`, `backdrop-blur-[2px]`, or arbitrary `(--...)` values |
| OS dark fallback incomplete | `tokens-v2.css:338-388` omits `--color-bg-brand-*`, `--color-border-brand-*`, `--color-signal-glow/subtle`, `--color-data-*`, glass border/shadow/blur tiers etc. that the explicit `[data-theme="dark"]` block (lines 217-336) sets |
| Missing shared components for documented v1 token families | No `Checkbox`, `Radio`, `Switch`, `Tabs`, `Table`, `Tooltip`, `Toast`, `Breadcrumb`, `Slider`, `Accordion`, `Stepper`, `Calendar`, `Drawer`. Features hand-roll these or skip them |

---

## 3. Shared component usage audit

### 3.1 Method

- Counted every JSX opening tag of shared components and every raw HTML control across `frontend/features/**/*.tsx` and `frontend/components/**/*.tsx`.
- "Uses shared UI" means importing from `@/components/ui/*` or `@/components/*`.
- Raw `<input type="file">` (5) and native checkbox/radio (4) are distinguished from text inputs, because the design system currently has no file/checkbox/radio component.

### 3.2 Component family matrix

| Family | Shared DS component(s) | Adoption evidence | Compliant examples | Bypasses / gaps |
|---|---|---|---|---|
| Buttons | `Button`, `buttonStyles` | 83 `<Button>` openings in 41 files; `buttonStyles` in 6 feature files + Button; `buttonClass` in 7 feature files | `CreateProjectButton`, `EditProjectButton`, `DeleteProjectButton`, `ProjectForm`, `NoteForm`, `ProjectDocument` actions (actually bypassed), `MomAssistantView` | 64 raw `<button>` in 29 feature files. Artifact Studio 18, Project documents 7, Auth landing 14, pillar-discovery 11, user-discovery 5, context 4, mom-assistant 2, dashboard 1, discovery 1, project-overview 1. `Button` `size="icon"`, `size="xs"`, `variant="glass"`, `variant="link"` are used only in the style guide, never in production |
| Icon-only controls | `Button size="icon"` | 0 production usages | — | `Modal.tsx:84-91`, `ContextLibrary.tsx:71-77` and `86-98`, `CheckpointReviewPanel.tsx:98-107`, `UserDiscoveryChecklist.tsx:112-120`, `ThemeToggle.tsx:33-41` (and segmented buttons) hand-write the same 36px icon button |
| Inputs (text/email/password) | `Input`, `PasswordInput`, `FormField` | `Input` 14 in 10 files, `PasswordInput` 5 in 3 files, `FormField` 15 in 6 files | `LoginForm`, `SignUpForm`, `ForgotPasswordForm`, `ResetPasswordForm`, `ProjectForm`, `NoteForm` | 8 raw text inputs: `LandingSignInPanel.tsx:93,117`, `LandingSignUpPanel.tsx:87,107,127,160`, `DraftConfigForm.tsx:75,97`. File inputs (5) are legitimate |
| Textareas | `Textarea` | 6 in 5 files | `NoteForm`, `ProjectForm`, `CheckpointReviewPanel`, `MomAssistantView` | 3 raw: `ClarifyDialog.tsx:129`, `DraftSectionContent.tsx:176`, `ProjectDocumentEditor.tsx:33` |
| Selects | `Select` | 4 in 2 files (`PillarContextLibrary`, styleguide) | `PillarContextLibrary.tsx:165-185` | 3 raw: `DraftConfigForm.tsx:80`, `DraftExportBar.tsx:41`, `ContextFilters.tsx:59` |
| Checkboxes / radios / switches | **None exists** | — | — | Native checkbox in `AttachToProjects.tsx:97`, `DraftExportBar.tsx:52,61`; radio in `ArtifactTypePicker.tsx:29`. Genuine DS gap (v1 §3.4 Control tokens exist but no component) |
| Badges / status | `Badge` (7 tones) | 50 `<Badge>` openings in 22 files; 24 of 50 override shape/size with `rounded-full` | `ConfidenceBadge`, `SourceStatusBadge`, `UploadStateBadge`, `GapCard`, `PillarCard`, `DiscoverySummary` | `ProcessingBadge` (`ProcessingIndicator.tsx:45-56`) re-implements brand badge; `lib/ui-class-names.ts:24-31` duplicates all tones; `DraftSectionNav`/`DraftSectionContent`/`ProjectDocumentSidebar` use `badgeClass`; `Badge` dark-mode contrast defect DS-04 |
| Cards | `Card`, `cardStyles`, `SectionCard` | 14 `<Card>` in 12 files; `cardStyles` 5 files; `SectionCard` 1 file | `OverviewSection`, `ProjectSummaryCard`, `DashboardSkeleton`, `UserDiscoveryChecklist`, `MomAssistantView`, `QuickAccessCard` | `lib/ui-class-names.ts:38-39` `cardClass` in 8 files; `DiscoveryProgressCard.tsx:15` custom; `ContextLibrary.tsx:65-68` custom aside; `ProjectDocumentView.tsx:97` custom article |
| Modals / dialogs | `Modal` (native dialog + glass-3) | 9 `<Modal>` in 9 files | `ProjectFormModal`, `DeleteProjectButton`, `AddNoteDialog`, `NoteDetailDialog`, `ProposedAnswersDialog`, `UserDiscoveryReviewModal` | 2 raw native `<dialog>`: `ClarifyDialog.tsx:83-165`, `GenerateConfirmDialog.tsx:49-91`; `CheckpointReviewPanel.tsx:76-110` custom `role="dialog"` overlay; native `window.confirm` in `UserDiscoveryChecklist.tsx:69` and `ProjectDocumentView.tsx:58` |
| Drawer / side panel | **None exists** | — | — | `CheckpointReviewPanel` (slide-over). Genuine gap |
| Tabs / segmented controls | **None exists** | — | — | Duplicated `toggleClass`/`segmentClass` in `UserDiscoveryChecklist.tsx:79-85`, `ChecklistCard.tsx:38-44`, `PillarChecklist.tsx:31-37`, `MomAssistantView.tsx:69-75`; project tabs in `ProjectSubNav.tsx:27-48`; segment tracks in `ContextFilters.tsx:26-41`, `ThemeToggle.tsx:53-74`. Genuine gap |
| Tables | **None exists** | — | — | Raw `<table>` in `EvidenceReadiness.tsx:39-59` and `MarkdownPreview.tsx:199-221`. v1 has `Table/*` tokens but no component. Genuine gap |
| Alerts / errors | `Alert` | 21 `<Alert>` in 14 files; 26 raw `role="alert"` usages in 20 files | Forms and `MomAssistantView` use `Alert` | Artifact Studio and Project documents use raw `<p role="alert" className="text-(length…">`; Context uses `<p role="alert" className="text-caption text-error">` (e.g., `ContextActions.tsx:103`, `ContextLibrary.tsx:130`, `NoteRow.tsx:63`, `SourceItem.tsx:56`); `LogoutButton.tsx:37` |
| Loading indicators | `Spinner`, `Skeleton`, `ProgressBar`, `ProgressRing`, `FullPageLoader` | Spinner 9 in 8 files; Skeleton 17 in 4; ProgressBar 2; ProgressRing 4 | `DashboardSkeleton`, `ProjectOverviewLoading`, `UserDiscoveryChecklist`, `MomAssistantView` | Plain text "Loading…" in `ContextLibrary.tsx:106`, `NoteDetailDialog.tsx:83`, `CheckpointEvidenceSection.tsx:82`, `UserDiscoveryChecklist.tsx:158`, `DiscoveryCard.tsx:60`; `PageLoading` (`PageStatus.tsx:8-18`) uses Spinner |
| Empty / error states | `EmptyState`, `ErrorState` | Used by dashboard and route boundaries | `RecentProjects`, `dashboard/error.tsx`, `overview/error.tsx` | Discovery/Artifact/Project-document pages use `PageLoading`/`PageError` instead; inline errors are raw paragraphs |
| Tooltips | None | — | — | `title` attributes used for info hints (`UserDiscoveryChecklist.tsx:106-108`, `ChecklistCard.tsx:64-66`, `PillarChecklist.tsx:57-59`). v1 `Surface/Tooltip/*` exists, no component. Gap |
| Breadcrumbs | None | — | — | Two independent implementations: `ProjectDocumentView.tsx:81-94`, `DraftEditorView.tsx:138-155` (different type scale and spacing) |
| Navigation chrome | `AppHeader` (shared), ad-hoc subnavs | — | `AppHeader` glass-1 | `ProjectSubNav.tsx:18` and `PillarSubNav.tsx:19` use `bg-surface` opaque sticky bars instead of glass-1; tabs are custom links |
| Glass / atmosphere | `GlassPanel`, `AuroraBackground`, `ShaderSurface`, `FloatingObjects`, `AIGlow`, `SignalMark` | GlassPanel 3 uses all in styleguide; AuroraBackground 2 (main layout + styleguide); ShaderSurface only through styleguide; SignalMark 4 (GeneratingPlaceholder + styleguide); AIGlow 1; FloatingObjects 0 | `app/(app)/(main)/layout.tsx:12-14`, `GeneratingPlaceholder.tsx:14-30` | v2 surface primitives have near-zero production adoption. This is acceptable for solid data screens per v2 §6, but `FloatingObjects` is entirely unused and `GlassPanel` is never used outside `/styleguide` |

### 3.3 Components correctly using the shared design system (representative list)

- **Forms and application shell:** `ProjectForm`, `ProjectFormModal`, `CreateProjectButton`, `EditProjectButton`, `DeleteProjectButton`, `ProjectDocumentsStep`, `NoteForm`, `AddNoteDialog`, `NoteDetailDialog`, `ProjectCard`, `QuickAccessCard`, `DashboardHeading`, `EmptyState`, `ErrorState`.
- **Project overview:** `ProjectSummaryCard`, `OverviewSection`, `ArtifactsCard`, `ProblemStatementCard`, `ObjectivesCard`, `StakeholdersCard`, `EndUsersCard`, `DiscoveryReadinessCard`, `GeneratingPlaceholder` (uses `AIGlow`, `SignalMark`, `Skeleton`).
- **Discovery:** `DiscoveryHubView`, `DiscoverySummary`, `PillarCard`, `GapCard`, `PageStatus`, `DiscoveryProgressCard`.
- **Context:** `ContextLibrary`, `ContextLibraryWorkspace`, `ContextActions`, `NoteRow`, `SourceItem`, `SourceStatusBadge`, `PendingFileList`, `FileDropzone` (uses `Button`; file input legitimate).
- **User discovery:** `ConfidenceBadge`, `CheckpointEvidenceSection`, `UserDiscoveryChecklist` (shared `Card`, `Badge`, `Button`, `Spinner`, `ExpandableContent`; partial raw controls noted).
- **MOM Assistant:** `MomAssistantView` (uses `Alert`, `Button`, `Card`, `ProgressBar`, `Spinner`, `Textarea`; two custom segment buttons noted), `AttachToProjects`, `MarkdownPreview`.
- **Style guide:** `StyleGuideView` and `ModalDemo` exercise every primitive (though `StyleGuideView` itself uses primitive tokens as swatches, which is appropriate for a token showcase).

### 3.4 Shared components modified/overridden in ways that undermine consistency

- **`Badge`:** 24 of 50 call sites override base shape and size (`rounded-full px-3 py-1 text-body-small`, etc.), which means the base `rounded-chip px-2 py-0.5 text-caption` is not the dominant pattern. Examples: `UserDiscoveryChecklist.tsx:92,96,100,198,204,208,227`; `ChecklistCard.tsx:51-60`; `PillarChecklist.tsx:44-53,119-142`; `QuestionCard.tsx:26-47`; `PhasePanel.tsx:72,78`; `PhaseArtifactCard.tsx:55`; `ProposedAnswersDialog.tsx:96`; `DiscoveryReadinessCard.tsx:18,59,63`.
- **`Button`:** callers override padding on top of `buttonStyles()` (`DiscoverySummary.tsx:68`, `PillarCard.tsx:68`, `AvailableArtifacts.tsx:47,54`, artifact studio buttons) or use `buttonClass` instead of the component. `Button`'s own `size="icon"`, `size="xs"`, `variant="glass"`, `variant="link"` are only used in the style guide.
- **`Card`:** bypassed by `cardClass` (different border/radius/no shadow) and custom `rounded-card` surfaces without elevation (`DiscoveryProgressCard.tsx:15`, `ContextLibrary.tsx:65-68`).
- **`Modal`:** bypassed by two custom `<dialog>` shells with different radius (16px vs 24px), surface (solid vs glass-3) and backdrop (`neutral-950/40 + blur-sm` vs `surface-overlay/60 + blur-[2px]`).
- **`Alert`:** bypassed by many inline `role="alert"` paragraphs with ad-hoc typography; the pattern is not unified.

### 3.5 Genuine component gaps (extend the design system)

These are requested by the application but have no shared equivalent in v2 today. Per the brief, they should be treated as **new shared components** rather than forcing an existing component:

1. **Tabs / SegmentedControl** — for `ProjectSubNav` tab bar, `ThemeToggle` segmented, `ContextFilters` type filter, `MomAssistantView` input/output mode, checklist Open/All filters.
2. **Table** — `EvidenceReadiness` and Markdown tables; v1 already defines `Table/*` component tokens.
3. **Drawer / SidePanel** — `CheckpointReviewPanel` slide-over.
4. **Checkbox / Radio / Switch** — v1 §3.4 defines `Control/*` tokens; currently native inputs styled with `accent-*`.
5. **Tooltip** — info hints currently use `title` attributes.
6. **Breadcrumb** — two duplicated markups.
7. **Badge size/shape variants** — not a new component; extend `Badge` (`size`, `shape` or `pill`, optional `dot`) rather than adding a second badge.

Items that should **not** become new components: buttons, inputs, selects, textareas, cards, modals, alerts, spinners, skeletons, progress bars/rings, expandable content (all already exist and are simply bypassed).

---

## 4. CSS and design token audit

### 4.1 Design token findings (by category)

**Colour**

- No hardcoded hex values in normal product TSX except:
  - `frontend/app/layout.tsx:21-22` `themeColor` metadata (`#f8f6fc`, `#0a0710`) — acceptable/needed for browser chrome, but duplicates token values (could import from `lib/theme.ts` `THEME_COLORS`).
  - `frontend/components/ui/ShaderSurface.tsx:108-110` fallback hex values (`#7c40f0`, `#2cc8bf`, `#420093`, `#8647ff`, `#57dcd3`, `#bdaaff`) used only when CSS variables cannot be read — low risk, but still duplicated constants; derive from tokens or centralise.
  - `frontend/features/auth/components/landing/LandingSignInPanel.tsx:160-163` Microsoft logo colours (`#F25022`, `#7FBA00`, `#00A4EF`, `#FFB900`) — third-party brand mark, acceptable.
- CSS colour literals: `auth-landing.css` contains 45 hex + 95 rgb/rgba literal occurrences and 41 `--dhl-c-*` palette variables (lines 11-52), duplicating/ignoring the v2 palette.
- Badge dark-mode component tokens map to legacy primitives (`globals.css:68,70,72` → `green-700`, `yellow-700`, `red-700`, which are not re-tuned in `tokens-v2.css`), while semantic status tokens in `tokens-v2.css:115-120` and `253-260` were re-tuned. Computed dark-mode ratios: success `#09590b` on `#0c2b18` ≈ 1.78:1; warning `#624f03` on `#2e2210` ≈ 1.96:1; error `#8f0b0b` on `#321413` ≈ 1.79:1 (all fail WCAG AA 4.5:1).
- Direct primitive/legacy references in UI: `backdrop:bg-(--color-neutral-950)/40` (`ClarifyDialog.tsx:87`, `GenerateConfirmDialog.tsx:53`), `var(--color-white)` (7 places in `auth-landing.css`), `var(--color-red-700)` (`auth-landing.css:1530,1545`), `bg-(--color-badge-violet-bg)`/`text-(--color-badge-violet-fg)` (helpers), `--color-green-700`/`yellow-700`/`red-700` via badge tokens.

**Typography**

- Theme aliases exist for the whole type scale (`globals.css:95-120`) and are used by most product code (`text-body-medium`, `text-title-small`, `text-heading-4`, etc.).
- 83 arbitrary `text-(length:--font-size-*)` utilities and many `font-(family-name:--font-family-secondary)` / `leading-(--line-height-*)` in 23 files bypass the aliases.
- `tracking-title` is used at `DashboardHeading.tsx:14` and `StyleGuideView.tsx:25` but is not defined in `@theme inline` (no `--tracking-*` mappings); Tailwind emits no rule, so the intended `-0.015em` tracking is not applied.
- `.tabular` (`effects.css:298-300`) is used only in `StyleGuideView.tsx:115,251`; data-dense UI (DiscoverySummary percentages, EvidenceReadiness numbers, dashboard dates, counts) does not apply tabular numerals.
- Auth landing uses 31 raw `font-size` declarations (e.g., `auth-landing.css:1096-1112`, `1143-1159`, `1213-1232`) outside the type scale.

**Spacing and sizing**

- `--spacing` is not mapped in `@theme inline`. Numeric utilities (`p-6`, `px-3`, `h-11`, `size-9`, `gap-4`, `w-90`, `min-w-[28rem]`, …) use Tailwind's default `--spacing: 0.25rem`, not `--space-*`. 115 of 167 TSX files contain numeric scale utilities (≈854 matches including zero resets). Only 21 files reference `--space-*` directly.
- Off-token values: `UserDiscoveryChecklist.tsx:189-190` (`border-l-4`, `w-90`), `PillarChecklist.tsx:112` (`w-90`), `QuestionCard.tsx:16` (`w-90`), `CheckpointReviewPanel.tsx:88` (`max-w-[520px]`, `shadow-xl`), `AuthBrandPanel.tsx:9-10` (`min-h-[600px]`, `size-[520px]`, `border-[56px]`), `Modal.tsx:73` (`backdrop-blur-[2px]`), `ThemeToggle.tsx:67,69` (`rounded-[calc(var(--radius-md)-2px)]`, `shadow-[var(--elevation-1)]`), `GlassPanel.tsx:26-30` (`rounded-[var(--radius-*)]`), `StyleGuideView.tsx:33-38,89,262` (`bg-[var(--color-…)]`, `rounded-[var(--radius-lg)]`, `shadow-[var(--elevation-1)]`), `ProjectDocumentEditor.tsx:3` (`min-h-[32rem]`), `ProjectCard.tsx:46` (`min-h-[4.5rem]`), `MarkdownPreview.tsx:199` (`min-w-[28rem]`), `AppHeader.tsx:27` (`max-w-[32rem]`), `DiscoverySummary.tsx:48` (`max-w-[72ch]`).
- Touch target rule (44px on touch layouts) is only implemented in `Button` icon, `ThemeToggle` icon variant and `Modal` close button (all `pointer-coarse:size-11`). Other raw icon buttons (`ContextLibrary`, `CheckpointReviewPanel`, `UserDiscoveryChecklist`) are 32-36px with no touch padding.

**Radius, borders, shadows**

- Theme aliases `rounded-chip`, `rounded-control`, `rounded-card`, `rounded-panel`, `rounded-modal` are used 91 times across 49 files and are the dominant convention.
- `rounded-full` is used 52 times across 17 files instead of the v2 `--radius-pill` token (which is unmapped and unused).
- Three card recipes: `Card`/`cardStyles` = `rounded-card border-border-subtle bg-surface shadow-[var(--elevation-1)]`; `lib/ui-class-names.ts` `cardClass` = `rounded-(--radius-xl) border-(--color-border-default-disabled) bg-(--color-bg-default-primary)` (16px radius, disabled border, no shadow); ad-hoc panels = `rounded-card border-border-disabled` without background/elevation (`DiscoveryProgressCard.tsx:15`) or `rounded-card border-border-subtle bg-surface` (`ContextLibrary.tsx:65-68`).
- Custom dialogs use `rounded-(--radius-xl)` (16px) while `Modal` uses `rounded-modal` (24px).
- `shadow-xl` in `CheckpointReviewPanel.tsx:88` bypasses elevation tokens.
- `border-l-4` in `UserDiscoveryChecklist.tsx:189` and `border-2` in `ArtifactTypePicker.tsx:24-25` are hardcoded widths; `Card` uses `border` (1px).

**Motion**

- `motion.css` defines token-based enter/exit/utility animations and reduced-motion fallbacks.
- Hardcoded durations remain in CSS: `globals.css:121` (`context-shimmer 1.6s ease-in-out infinite`), `effects.css:179` (`ai-glow-shift 6s linear infinite`), `motion.css:73` (`skeleton-shimmer 1.6s`). `auth-landing.css` has 15 `transition:` declarations and 10 `animation:` declarations with literal durations/easings (e.g., `0.2s`, `0.25s`, `0.55s`, `0.7s`, `1s`, `cubic-bezier(0.16, 1, 0.3, 1)`), plus 5 custom `cubic-bezier` values.
- 16 feature files use `transition-colors` / `transition-transform` / `transition-all` without token durations/easings (e.g., `QuickAccessCard.tsx:24,34`, `ProcessingIndicator.tsx:32,51,63`, `ThemeToggle.tsx:39,67`, `ProjectSubNav.tsx:38`, `ChecklistCard.tsx:40`, `GuidedDesignThinking.tsx:55`, `MomAssistantView.tsx:71,275`, `PhaseArtifactCard.tsx:25`, `UserDiscoveryChecklist.tsx:81`, `PillarChecklist.tsx:33`). These fall back to Tailwind's default 150ms rather than `--motion-duration-*`.

**Focus**

- `effects.css:293-296` defines the global `:focus-visible` using `--focus-ring-width`, `--focus-ring-color` and `--focus-ring-offset`.
- `Button.tsx:55`, `Input.tsx:16`, `Select.tsx:17`, `Textarea.tsx:16`, `Modal.tsx:89`, `PasswordInput.tsx:28`, `ExpandableContent.tsx:57` and 21 other files re-declare focus outlines using `outline-border-brand-strong` (86 `focus-visible:outline` utilities in 28 files). `--focus-ring-color` is `#5200b3` light / `#b49bff` dark (`tokens-v2.css:211,334`), while `--color-border-brand-strong` is `#420093` / `#bdaaff` — two different focus colours.
- Several interactive elements have no explicit focus treatment beyond the global rule, or override it inconsistently: `ThemeToggle.tsx:61-70` (segmented buttons), `ProjectCard.tsx:51` ("Read more"), `UserDiscoveryChecklist.tsx:131-145` (toggle buttons inherit global only), `DiscoverySummary.tsx:53-55` info icon uses `title` only, `ProposedAnswersDialog.tsx:101-106` question button has outline class, etc.

**Theme**

- Explicit `:root[data-theme="dark"]` is complete for the v2 token set.
- `tokens-v2.css:338-388` OS fallback omits many dark overrides (brand backgrounds/borders, signal subtle/glow, data-viz, glass borders/blur/shadow, elevation, atmosphere-1..3, chart colours). With JS disabled, the OS-dark view mixes light-mode brand/glass/elevation tokens with dark backgrounds.
- `ThemeScript` (`components/theme/theme-script.ts`) sets `data-theme` before paint when JS is enabled, so this affects mostly the no-JS path.

### 4.2 Inline styles (all instances)

There are **8** inline style usages in **5** files:

| File:line | Value | Assessment |
|---|---|---|
| `components/ui/ProgressBar.tsx:22` | `style={{ width: \`${clamped}%\` }}` | Acceptable — data-driven width |
| `components/ui/ExpandableContent.tsx:45` | `style={clamped ? { maxHeight: collapsedHeight } : undefined}` | Acceptable — measured runtime height |
| `features/project-overview/components/GeneratingPlaceholder.tsx:25` | `style={{ width: \`${width}%\` }}` | Acceptable — data-driven |
| `features/context/components/ProcessingIndicator.tsx:33` | `style={{ animationDelay: \`${dot * 150}ms\` }}` | Acceptable — stagger is dynamic, but the 150ms value duplicates `--motion-stagger` (40ms) rather than using it; move to a CSS variable or `calc(var(--motion-stagger) * …)` |
| `features/auth/components/landing/WorkspaceIllustration.tsx:35-38` | `style={{ height: "18%" }}` etc. (4) | **Avoidable** — static decorative values should be CSS classes in `auth-landing.css`; also reintroduces magic numbers in TSX |

No other inline styles exist. No `style={{ color: ... }}` or hardcoded CSS property objects were found.

### 4.3 CSS class usage conventions observed

- Good: shared primitives compose Tailwind theme-alias classes and named utilities; variant maps are centralised (`Button.tsx:17-28`, `Badge.tsx:7-15`, `Alert.tsx:16-21`).
- Good: feature components generally use Tailwind utilities and `cn()` rather than CSS Modules or styled-components.
- Bad: `lib/ui-class-names.ts` replicates a component library as strings; `auth-landing.css` replicates it as a separate stylesheet; Artifact Studio and Project documents use a mix of arbitrary `--*` variable utilities and raw class lists inside component files (e.g., `DraftSectionContent.tsx:12-27`, `ProjectDocumentEditor.tsx:3-6`, `ClarifyDialog.tsx:9-11`).

### 4.4 Token consistency (same visual element, different tokens/values)

| Visual element | Locations | Inconsistency |
|---|---|---|
| Card | `Card.tsx:5-6` vs `lib/ui-class-names.ts:38-39` vs `DiscoveryProgressCard.tsx:15` vs `ContextLibrary.tsx:65-68` | 12px vs 16px radius; subtle vs disabled border; elevation vs none; surface vs page |
| Modal/dialog | `Modal.tsx:73-74` vs `ClarifyDialog.tsx:87` vs `GenerateConfirmDialog.tsx:53` vs `CheckpointReviewPanel.tsx:88` | glass-3 24px radius vs solid 16px; different backdrop opacity/blur; side panel shadow-xl |
| Badge | `Badge.tsx:7-15` vs `lib/ui-class-names.ts:24-31` vs `ProcessingIndicator.tsx:47-48` vs 24 call-site overrides | chip vs pill vs manual spans; badge tokens vs semantic status tokens |
| Input text size | `Input.tsx:14` (`text-body-large`) vs `Select.tsx:16` (`text-body-medium`) vs `DraftConfigForm.tsx:15-19`, `ClarifyDialog.tsx:9-11`, `ProjectDocumentEditor.tsx:3-6` (`text-body-medium`/`body-small`) | Controls of the same family use three type sizes; Input is 16px, Select/textarea are 13-14px |
| Focus ring | `effects.css:293-296` (`--focus-ring-color`) vs `Button.tsx:55`/`Input.tsx:16` etc (`outline-border-brand-strong`) vs `ThemeToggle.tsx:61-70` (none) | Two colours and inconsistent coverage |
| Primary button | `Button` primary, `buttonClass.primary`, `dhl-submit-button`, `draftSection primaryClass`, `DiscoverySummary` brand button | Four different implementations with different padding/radius/gradient/elevation |
| Segmented/tab control | `ProjectSubNav.tsx:27-48`, `ThemeToggle.tsx:53-74`, `ContextFilters.tsx:26-41`, `MomAssistantView.tsx:69-75, 409-438`, `UserDiscoveryChecklist.tsx:131-145`, `ChecklistCard.tsx:78-86`, `PillarChecklist.tsx:71-79` | Seven independent implementations of the same segmented/tab pattern |
| Page heading | `DashboardHeading.tsx:14` (`heading-6`), `ProjectSummaryCard.tsx:18` (`heading-4`), `ArtifactStudioView.tsx:68` (`heading-4`), `MomAssistantView.tsx:234` (`title-large`), `StyleGuideView.tsx:75` (`heading-3`), auth landing CSS (38.4px) | No consistent h1 scale across pages |
| Loading | `Skeleton` vs `Spinner`/`PageLoading` vs plain text | Different loading feedback on sibling pages |

---

## 5. Page-level consistency audit

### 5.1 Route-by-route assessment

| Route | Files | Entry component | Shared DS verdict | Notes |
|---|---|---|---|---|
| `/welcome` | `app/(landing)/welcome/page.tsx` | `AuthLanding` | **Non-compliant** | Bespoke `dhl-*` CSS; no shared components |
| `/login` | `app/(landing)/login/page.tsx` | `AuthLanding` → `LandingSignInPanel` | **Non-compliant** | Same; raw inputs/buttons, own palette |
| `/signup` | `app/(landing)/signup/page.tsx` | `AuthLanding` → `LandingSignUpPanel` | **Non-compliant** | Same; 4 raw inputs |
| `/forgot-password` | `app/(auth)/forgot-password/page.tsx` | `ForgotPasswordForm` within `AuthShell` | **Compliant** | Uses `FormField`, `Input`, `Alert`, `Button`; visual language differs from `/login` |
| `/reset-password` | `app/(auth)/reset-password/page.tsx` | `ResetPasswordForm` within `AuthShell` | **Compliant** | Uses `FormField`, `PasswordInput`, `Alert`, `Button` |
| `/styleguide` | `app/styleguide/page.tsx` | `StyleGuideView` | **Compliant** | Demonstrates all v2 primitives; uses primitive tokens as swatches (appropriate) |
| `/dashboard` | `app/(app)/(main)/dashboard/page.tsx` | `DashboardHeading`, `RecentProjects`, `QuickAccess`, `ProjectCard` | **Mostly compliant** | Shared `Card`, `Modal`, `Button`; raw "Read more" button `ProjectCard.tsx:51`; `tracking-title` inert; page width `max-w-5xl` |
| `/mom-assistant` | `app/(app)/(main)/mom-assistant/page.tsx` | `MomAssistantView`, `AttachToProjects`, `MarkdownPreview` | **Mostly compliant** | Shared `Alert`, `Button`, `Card`, `ProgressBar`, `Spinner`, `Textarea`; custom segment buttons `MomAssistantView.tsx:247,371`; raw file input legitimate; raw table `MarkdownPreview.tsx:199` (no shared Table) |
| `/projects/[projectId]/overview` | `app/(app)/(project)/projects/[projectId]/overview/page.tsx` | `ProjectOverview` → `ProjectSummaryCard`, `FeaturedDiscoverySection`, `DiscoveryCard` | **Compliant (with partial note)** | Strong shared component usage; `ArtifactsCard.tsx:3` imports the duplicate `YetToBeDone`; `DiscoveryReadinessCard.tsx:75` raw text button; page width `max-w-6xl` |
| `/projects/[projectId]/discovery` | `.../discovery/page.tsx` | `DiscoveryHubView` → `DiscoverySummary`, `PillarCard`, `GapCard` | **Partial** | Shared `Badge`, `Button`, `Card`, `ProgressRing`; heavy arbitrary CSS-var syntax (`gap-(--space-5)`, `text-(length:…)`, `text-(--color-…)`); custom card class at `DiscoveryProgressCard.tsx:15` |
| `/projects/[projectId]/discovery/[pillar]` | `app/(app)/(focus)/.../discovery/[pillar]/page.tsx` | `PillarDiscoveryView` → `UserDiscoveryChecklist` + `GuidedDesignThinking` + `WorkflowNote` | **Partial** | Uses `CheckpointReviewPanel` custom drawer; 11 raw buttons in pillar-discovery; `ChecklistCard` branch unreachable (see DS-24); focus layout is full-width and lacks project subnav |
| `/projects/[projectId]/studio` | `.../studio/page.tsx` | `ArtifactStudioView` + 12 studio components | **Non-compliant (Critical)** | Only 1 shared UI import in 13 files; uses `lib/ui-class-names.ts`, raw inputs/selects/textarea/dialog |
| `/projects/[projectId]/studio/[artifact]` | `.../studio/[artifact]/page.tsx` | `DraftEditorView` + 12 studio components | **Non-compliant (Critical)** | Same; two custom dialogs; custom buttons/badges/cards |
| `/projects/[projectId]/data-model` | `.../data-model/page.tsx` | `ProjectDocumentView` → `ProjectDocumentEditor`, `ProjectDocumentSidebar` | **Non-compliant** | 0 shared UI imports in 3 files; `buttonClass`/`cardClass`, raw textarea, raw button; custom breadcrumb |
| `/projects/[projectId]/solution-architecture` | `.../solution-architecture/page.tsx` | Same as data-model | **Non-compliant** | Same |
| `/projects/[projectId]` | `.../projects/[projectId]/page.tsx` | redirect to `/overview` | n/a | Redirect only |
| Not-found / error boundaries | `dashboard/error.tsx`, `overview/error.tsx` | `ErrorState` | **Compliant** | Shared `ErrorState` |
| Loading boundaries | `dashboard/loading.tsx`, `overview/loading.tsx` | `DashboardSkeleton`, `Skeleton` + `Card` | **Compliant** | Mirrors layout |

### 5.2 Page-level findings

1. **Two visual languages in auth:** `/login` and `/signup` use the landing design (`auth-landing.css`), while `/forgot-password` and `/reset-password` use `AuthShell` (`bg-panel` brand panel + `max-w-md` form card). Inputs, buttons, heading scale, alert style and spacing differ. Likely accidental from incremental design porting; align or document as intentional.
2. **App chrome:** `AppHeader` is `glass-1` sticky (`AppHeader.tsx:18`); `ProjectSubNav.tsx:18` and `PillarSubNav.tsx:19` are opaque `bg-surface` sticky `top-0` with `h-14`; on project pages both are sticky at `top-0` with stacking contexts (`z-30` header vs `z-10` subnav), so the subnav sticks under the header only when scrolled past its normal position. Project content width is `max-w-6xl` (`(project)/layout.tsx:32`), dashboard content is `max-w-5xl` (`(main)/layout.tsx:16`), and focus pillar pages are full-width. Some of this is intentional (focus mode says "without max-width box"), but the visual chrome/token usage is not unified.
3. **Heading hierarchy:** dashboard uses `heading-6` (`DashboardHeading.tsx:14`), project overview `heading-4` (`ProjectSummaryCard.tsx:18`), artifact studio `heading-4` (`ArtifactStudioView.tsx:68`), MOM `title-large` (`MomAssistantView.tsx:234`), styleguide `heading-3` (`StyleGuideView.tsx:75`). No page-title component/pattern exists.
4. **Loading/error:** dashboard and overview use skeleton/error card components; discovery, studio and document pages use `PageLoading`/`PageError` or raw text; forms use `Alert` or raw `role="alert"` paragraphs. There is no shared page-state pattern.
5. **Project documents vs Artifact Studio:** both implement the same "breadcrumb → header card → C5i logo → content → side actions" document workspace, but one uses `cardClass` + `buttonClass` and the other uses custom dialogs/classes; neither uses `Card`/`Button`/`Textarea`. The C5i header `<img src="/brand/c5i-logo.png">` is duplicated in `DraftEditorView.tsx:167` and `ProjectDocumentView.tsx:99`; it should be a shared document-header pattern.

---

## 6. Detailed findings

> Severity definitions follow the brief:
> - **Critical:** fundamental violation of the design system or widespread custom implementations.
> - **High:** shared components bypassed or major styling inconsistencies.
> - **Medium:** hardcoded values, token misuse or inconsistent component variants.
> - **Low:** minor inconsistencies, redundant CSS or opportunities for improvement.

### DS-01 · Artifact Studio bypasses the shared UI library

- **Category:** Shared component usage
- **Severity:** Critical
- **Affected files/components:** `frontend/features/artifact-studio/components/ArtifactStudioView.tsx`, `ArtifactTypePicker.tsx`, `AvailableArtifacts.tsx`, `ClarifyDialog.tsx`, `DraftConfigForm.tsx`, `DraftEditorView.tsx`, `DraftExportBar.tsx`, `DraftSectionContent.tsx`, `DraftSectionNav.tsx`, `DraftStatusBanner.tsx`, `DraftVersionsCard.tsx`, `EvidenceReadiness.tsx`, `GenerateConfirmDialog.tsx`; `frontend/features/artifact-studio/utils/section-status.ts`; `frontend/lib/ui-class-names.ts`
- **Description:** Across 13 Artifact Studio component files there is only **one** import from the shared UI library (`ExpandableContent` in `DraftSectionContent.tsx:5`). Everything else is hand-built:
  - 18 raw `<button>` elements, 5 raw `<input>` (2 text inputs + 1 radio + 2 checkboxes), 2 raw `<select>`, 2 raw `<textarea>`, 2 raw native `<dialog>`.
  - Buttons, badges and cards come from `lib/ui-class-names.ts` (`buttonClass`, `badgeClass`, `cardClass`), which is not the design system component implementation.
  - `lib/ui-class-names.ts` `cardClass` (line 38-39) differs from `components/ui/Card.tsx` (`cardStyles`, line 5-6): 16px vs 12px radius, `border-default-disabled` vs `border-subtle`, no elevation shadow.
  - `badgeClass` (lines 24-31) uses `rounded-full` and different font/padding from `Badge` (`rounded-chip px-2 py-0.5 text-caption`), and its dark-mode colours use semantic status tokens while `Badge` uses legacy badge tokens (see DS-04).
  - `buttonClass.primary` (line 13) uses `text-(--color-text-on-brand)` while `Button` uses `text-[var(--color-text-on-brand)]`; both resolve to the same token, but focus rings differ (`--color-primary-default` vs `--color-border-brand-strong`) and button state/loading/disabled handling is duplicated.
  - Form fields use local `fieldClass` strings in `ClarifyDialog.tsx:9-11`, `DraftConfigForm.tsx:15-19`, `DraftSectionContent.tsx:12-27` instead of `Input`/`Textarea`/`Select`/`FormField`.
  - `DraftEditorView.tsx:189-195` defines yet another inline primary button implementation (`inline-flex ... rounded-(--radius-md) border-transparent bg-(--color-bg-brand-primary) ...`) instead of `Button`/`buttonClass.primary`.
- **Existing design system to use:** `Button` (variants `primary`, `secondary`, `outline`, `subtle`, `brand`, `link`; sizes `xs`, `sm`, `md`, `lg`, `icon`), `Badge` (tones `brand`, `neutral`, `success`, `warning`, `error`, `violet`, `signal`), `Card`/`cardStyles`/`SectionCard`, `Input`, `Select`, `Textarea`, `FormField`, `Alert`, `Modal`, `Spinner`/`Skeleton`.
- **Recommended correction:**
  1. Migrate each studio component to shared primitives. Mapping: `buttonClass.primary` → `<Button variant="primary" size="sm|md">`; `buttonClass.secondary` → `<Button variant="secondary">`; `buttonClass.subtle` → `<Button variant="subtle">`; `buttonClass.icon` → `<Button variant="subtle" size="icon">`; `badgeClass.*` → `<Badge tone="brand|neutral|success|warning|error">`; `cardClass` → `<Card>` or `<SectionCard>`; `fieldClass` + raw `<input>/<select>/<textarea>` → `FormField` + `Input`/`Select`/`Textarea`; raw `<dialog>` → `Modal` (DS-05).
  2. Do not delete `lib/ui-class-names.ts` until `ProjectDocumentView`/`ProjectDocumentSidebar` are migrated (DS-06); then remove the file so no second class API can be reintroduced.
  3. Add only genuinely needed Badge size/shape props (DS-10), not new button variants. `Button` already supports `xs`/`sm`/`md`/`lg`; prefer existing sizes over per-call-site padding overrides.
- **Dependencies:** DS-04 (badge contrast), DS-05 (Modal), DS-10 (Badge API).

### DS-02 · Tailwind spacing scale is not connected to the `--space-*` design tokens

- **Category:** Design tokens / CSS architecture
- **Severity:** Critical
- **Affected files:** `frontend/app/globals.css:13-141` (`@theme inline`); every TSX using numeric spacing/sizing utilities (115 files, ≈854 occurrences); `frontend/app/styles/tokens.css:112-117` (`--space-1…64`)
- **Description:** `@theme inline` defines colour, radius, type and motion aliases, but no `--spacing`. Tailwind v4 therefore keeps its default `--spacing: 0.25rem`; `p-6`, `gap-4`, `h-11`, `size-9`, `w-90`, etc. are raw numeric values, not `var(--space-*)`. Meanwhile 21 files use a different syntax (`p-(--space-5)`, `gap-(--space-3)`), producing two parallel spacing dialects. The values happen to match a 4px grid, so visual output is mostly unchanged, but the token system is not the source of truth and future token changes will not propagate. Also `w-90` (`22.5rem`) and `w-85` (`21.25rem`) are not even in the documented `--space-*` list.
- **Existing design system to use:** `--space-1` (4px) … `--space-64` (256px) in `tokens.css:112-117`; v2 §1.5 "Spacing: the v1 4px grid is unchanged"; v1 §5 rule 4 "Use the 4px spacing scale … Avoid values that are not on the grid."
- **Recommended correction:**
  - In `frontend/app/globals.css` `@theme inline`, add `--spacing: var(--space-1);` so Tailwind's spacing multiplier is anchored to the design token (Tailwind v4 computes `--spacing * n`; `p-1` → `var(--space-1)`, `p-4` → `calc(var(--space-1) * 4)` = 16px). Verify with a build snapshot that generated values still equal the 4px grid and add a comment pointing at `tokens.css`.
  - Standardise new code on the token-mapped numeric scale; replace `p-(--space-*)`/`gap-(--space-*)` usages with the equivalent theme utilities during migration (or, if the team prefers explicit token syntax, document one convention in `design-system-v2.md` and apply it consistently).
  - Replace `w-90`/`w-85` with a documented token (e.g., use `w-80` = `--space-20` = 80px or add a semantic layout token if the 360px/340px width is intentional).
  - Add an ESLint/stylelint guard or audit script that fails on numeric spacing utilities if `--spacing` is removed.

### DS-03 · Auth landing is a parallel design system (`dhl-*` CSS + raw controls)

- **Category:** Shared component usage / CSS architecture
- **Severity:** Critical
- **Affected files:** `frontend/app/(landing)/welcome/page.tsx`, `login/page.tsx`, `signup/page.tsx`; `frontend/features/auth/components/landing/AuthLanding.tsx`, `LandingHero.tsx`, `LandingSignInPanel.tsx`, `LandingSignUpPanel.tsx`, `LandingBrand.tsx`, `LandingArrow.tsx`, `WorkspaceIllustration.tsx`; `frontend/features/auth/styles/auth-landing.css`
- **Description:** The `/welcome`, `/login` and `/signup` routes render a self-contained design ported from Figma. Evidence:
  - 7 component files under `features/auth/components/landing/`, **0 imports** from `@/components/ui/*`.
  - 1,719-line stylesheet with 285 `dhl-*` class selectors, 41 `--dhl-c-*` colour variables, 45 unique hex colours, 95 `rgb/rgba()` literals, 31 `font-size:`, 34 `border-radius:`, 19 `box-shadow:`, 15 `transition:`, 10 `animation:` declarations.
  - Its own font stack duplicates the global ones: `--dhl-font-display: "Manrope Variable", "Manrope", var(--font-family-primary)` and `--dhl-font-body` (`auth-landing.css:53-54`), and `AuthLanding.tsx` re-imports the font packages already imported in `app/layout.tsx`.
  - Own components: `.dhl-primary-cta` (button), `.dhl-submit-button` (button), `.dhl-google-button` (button), `.dhl-link-button` (link button), `.dhl-close-button` (icon button), `.dhl-signin-panel input` (inputs), `.dhl-alert` (alert), `.dhl-field-error`/`.dhl-hint` (field messages), `.dhl-eyebrow` (eyebrow), `.dhl-divider` (divider).
  - Raw controls: 14 raw `<button>` and 6 raw `<input>` across `LandingHero.tsx:28`, `LandingSignInPanel.tsx:60,66,86,93,117,129,144,158,170`, `LandingSignUpPanel.tsx:54,60,80,87,107,127,139,160,179,185`.
  - The dark theme is applied by a 140-line override block of `.dhl-*` selectors at `auth-landing.css:1581-1719`, not by tokens.
  - `auth-landing.css` does include a `prefers-reduced-motion` block at line 1462, which is good, but it does not participate in the v2 forced-colors/reduced-transparency/print policies.
- **Existing design system to use:** `Input`, `PasswordInput`, `FormField`, `Button` (`primary` full-width, `outline` for Microsoft button, `link` for text links), `Alert`, `EyebrowLabel`/`.eyebrow`, `Spinner`, `FormField` for errors/hints. If the landing's unique art direction must be preserved, its palette should be expressed as semantic tokens (or a documented, approved token extension) rather than 41 private hex variables.
- **Recommended correction:**
  1. Decide explicitly: either (a) keep the landing visual but tokenise it and reuse shared form controls, or (b) retire it and use `AuthShell` + existing `LoginForm`/`SignUpForm` (which already use shared components). This is a product/design decision; do not silently pick one.
  2. If (a): map the 41 `--dhl-c-*` colours to semantic tokens where equivalent (`--color-text-default-primary`, `--color-text-brand-primary`, `--color-status-error`, `--color-bg-default-primary`, …), and keep only genuinely illustration-specific values in a documented, approved block; replace the `<input>` elements with `FormField` + `Input`/`PasswordInput` (keep `PasswordInput` show/hide), buttons with `Button`, alert with `Alert`, eyebrow with `EyebrowLabel` or `.eyebrow`, and hint/error text with `FormField`'s hint/error slots.
  3. If (b): point `/login`, `/signup`, `/welcome` at `LoginForm`/`SignUpForm`, delete `landing/*` and `auth-landing.css`, and remove the duplicate font imports.
- **Dependencies:** Decide with product/design; `PasswordInput` already provides the show/hide toggle that the landing re-implements.

### DS-04 · Badge status tones lose contrast in dark mode due to legacy primitive mapping

- **Category:** Design tokens / accessibility
- **Severity:** High
- **Affected files:** `frontend/app/globals.css:62-74` (specifically lines 68, 70, 72); `frontend/app/styles/tokens-v2.css:115-120, 253-260` (semantic status values); `frontend/components/ui/Badge.tsx:7-15`; `design-v2/contrast-report.md`
- **Description:** `Badge` success/warning/error tones use `--color-badge-*-fg`. Those are mapped to `--color-green-700` (`#09590b`), `--color-yellow-700` (`#624f03`) and `--color-red-700` (`#8f0b0b`) in `globals.css`. `tokens-v2.css` re-tunes `--color-status-success`, `--color-status-warning`, `--color-status-error` and their `-light` backgrounds for dark mode, but never re-tunes the old green/yellow/red primitives. In dark mode the badge backgrounds become `#0c2b18`, `#2e2210`, `#321413`, while the text stays `#09590b`, `#624f03`, `#8f0b0b`. Approximate relative-luminance contrast:
  - success: `#09590b` on `#0c2b18` ≈ **1.78:1**
  - warning: `#624f03` on `#2e2210` ≈ **1.96:1**
  - error: `#8f0b0b` on `#321413` ≈ **1.79:1**
  All are far below the 4.5:1 AA threshold. The v2 contrast report checks `--color-status-*` against `--color-status-*-light` (which pass at 9.90 / 10.91 / 8.33 in dark) but does not check the `Badges/*` component tokens, so the defect is not caught. Note `lib/ui-class-names.ts:25-27` uses the semantic status tokens directly and therefore does **not** have this bug — the duplicate helper currently renders better dark-mode badges than the shared component.
- **Existing design system to use:** `--color-status-success` (`#067647` light / `#6ee7a0` dark), `--color-status-warning` (`#b45309` / `#ffd27a`), `--color-status-error` (`#b42318` / `#ff9b95`), and `--color-status-*-light` (`tokens-v2.css:113-120, 265-270`). Contrast ratios for these semantic pairs are already verified in `design-v2/contrast-report.md`.
- **Recommended correction:**
  1. In `frontend/app/globals.css`, change:
     - `--color-badge-success-fg: var(--color-status-success);`
     - `--color-badge-warning-fg: var(--color-status-warning);`
     - `--color-badge-error-fg: var(--color-status-error);`
     (Keep `--color-badge-success-bg` etc. on `--color-status-*-light`.)
  2. Add the three badge foreground/background pairs (and `violet`, `brand`, `neutral`, `signal` pairs) to the contrast-check script so regressions are caught.
  3. Verify in both themes on all Badge usages: `SourceStatusBadge`, `ConfidenceBadge`, `GapCard`, `DiscoverySummary`, `UserDiscoveryChecklist`, style guide.

### DS-05 · Artifact Studio dialogs re-implement `Modal`

- **Category:** Shared component usage
- **Severity:** High
- **Affected files:** `frontend/features/artifact-studio/components/ClarifyDialog.tsx:83-170`; `frontend/features/artifact-studio/components/GenerateConfirmDialog.tsx:49-96`
- **Description:** Both dialogs use a raw `<dialog ref showModal>` with their own `useEffect` open/close and `onClose` wiring, custom overlay/backdrop classes and their own title/close button. They differ from `Modal`:
  - radius `rounded-(--radius-xl)` (16px) vs `rounded-modal` (24px)
  - solid `bg-(--color-bg-default-primary)` vs `glass-3`
  - backdrop `bg-(--color-neutral-950)/40 backdrop:backdrop-blur-sm` vs `bg-surface-overlay/60 backdrop:backdrop-blur-[2px]`
  - close button uses `buttonClass.icon` (`GenerateConfirmDialog.tsx:62`), which is smaller/different from `Modal`'s 36px `size-9` close with `pointer-coarse:size-11`.
  - `ClarifyDialog` styles its own `<textarea>` (line 129) and buttons (149, 158, 161) with `buttonClass`.
- **Existing design system to use:** `Modal` (`components/ui/Modal.tsx`) supports `open`, `onClose`, `title`, `hideTitle`, `surface="default" | "page"`, `dismissible`, `className`, and already handles Escape/backdrop/close/focus trapping. It renders `glass-3` by default.
- **Recommended correction:**
  1. Use `<Modal>` for both dialogs; pass `title`, `dismissible={!isSending && !isGenerating}`; put body content as children.
  2. If a narrower/wider dialog is needed, add a `size` prop (`sm`, `md`, `lg`) to `Modal` instead of duplicating it; use existing `max-w-*` only through that prop.
  3. Replace the raw textarea with `FormField` + `Textarea` and the buttons with `Button` (using `loading`).
  4. Remove the duplicated native `<dialog>` effects and custom backdrop constants.
- **Dependencies:** DS-01, DS-10.

### DS-06 · Project documents feature bypasses `Button`, `Card`, `Textarea` and `Badge`

- **Category:** Shared component usage
- **Severity:** High
- **Affected files:** `frontend/features/project-documents/components/ProjectDocumentView.tsx`, `ProjectDocumentSidebar.tsx`, `ProjectDocumentEditor.tsx`; `frontend/features/project-documents/utils/status.ts`
- **Description:**
  - All 3 component files import nothing from `@/components/ui/*`. They rely on `cardClass`, `buttonClass`, `badgeClass` from `frontend/lib/ui-class-names.ts` (`ProjectDocumentSidebar.tsx:1`, `ProjectDocumentView.tsx:6`, `utils/status.ts:1`).
  - `ProjectDocumentSidebar.tsx:88-143` renders 7 raw `<button>` elements styled with `buttonClass.secondary`, `buttonClass.subtle`, `buttonClass.primary` instead of `Button` (no loading spinner, no consistent disabled state).
  - `ProjectDocumentView.tsx:97` renders a raw `<article>` with `cardClass` instead of `Card`; its breadcrumb (`lines 81-94`) is duplicated from `DraftEditorView.tsx:138-155`.
  - `ProjectDocumentEditor.tsx:3-6` defines a manual `fieldClass` and renders a raw `<textarea>` at line 33 instead of `Textarea` (and it uses `text-body-small` while `Textarea` uses `text-body-large`).
  - Inline error messages at `ProjectDocumentView.tsx:114-124` use raw `<p role="alert">` instead of `Alert`.
- **Existing design system to use:** `Button` (`secondary`, `subtle`, `primary`; `loading` prop), `Card`, `Textarea`, `Alert`, `Badge` (for status), `PageLoading`/`ErrorState`.
- **Recommended correction:**
  1. Replace `buttonClass.*` with `<Button variant="…" loading={pending === "…"}>`; replace `cardClass` with `Card`; replace `fieldClass`/`<textarea>` with `FormField`/`Textarea`; replace status `badgeClass` with `Badge tone`.
  2. Extract the duplicated C5i document header/breadcrumb into a shared `DocumentHeader`/`Breadcrumb` (or use the existing `MarkdownPreview` composition) so `ProjectDocumentView` and `DraftEditorView` share it.
  3. After DS-01 and DS-06, delete `frontend/lib/ui-class-names.ts` and its `badgeClass`, `buttonClass`, `cardClass`, `badgeMedium` exports.
- **Dependencies:** DS-04, DS-05, DS-10.

### DS-07 · `lib/ui-class-names.ts` is a parallel component-class API that diverges from the real components

- **Category:** Shared component usage / duplication
- **Severity:** High
- **Affected files:** `frontend/lib/ui-class-names.ts:1-39`; consumers: `features/artifact-studio/components/*` (10 files), `features/project-documents/components/*` (2 files), `features/artifact-studio/utils/section-status.ts`, `features/project-documents/utils/status.ts`
- **Description:** The file reimplements the design system as string templates:
  - `buttonBase` (lines 6-10) and `buttonClass` (lines 12-18) duplicate `Button`'s variants/sizes but use `px-(--space-4) py-(--space-2)` (16/8px) with `focus-visible:outline-(--color-primary-default)`, while `Button` uses `sizeClasses` (`xs` 32px, `sm` 36px, `md` 44px, `lg` 48px) and `outline-border-brand-strong`. The helper has no `loading` state, no `disabled` variant styling, and no `size` prop; callers append `px-* py-*` overrides (e.g. `ClarifyDialog.tsx:158`, `GenerateConfirmDialog.tsx:84`, `AvailableArtifacts.tsx:47`).
  - `badgeBase`/`badgeClass` (lines 20-31) duplicate `Badge` tones but use `rounded-full` (vs `rounded-chip`), different padding, and a different `grey` tone; `badgeClass.violet` and `badgeClass.success` etc. rely on CSS vars not exposed through `@theme` aliases.
  - `cardClass` (lines 38-39) diverges from `Card` as described in DS-08.
  - `badgeMedium` (lines 34-35) is duplicated locally in `features/discovery/components/DiscoverySummary.tsx:8-10`.
- **Existing design system to use:** `Button`, `Badge`, `Card`/`cardStyles`; `lib/ui-class-names.ts` should be removed after migration.
- **Recommended correction:** Migrate all consumers (DS-01, DS-06), delete the helper file, and add an ESLint restriction (e.g. `no-restricted-imports`) or code-review check so component class strings are not reintroduced. Do not extend this helper with new variants.

### DS-08 · Card surfaces use three inconsistent recipes

- **Category:** Shared component usage / token consistency
- **Severity:** High
- **Affected files:** `frontend/components/ui/Card.tsx:5-6`; `frontend/lib/ui-class-names.ts:38-39`; `frontend/features/discovery/components/DiscoveryProgressCard.tsx:15`; `frontend/features/context/components/ContextLibrary.tsx:65-68`; `frontend/features/artifact-studio/components/*` (cardClass); `frontend/features/project-documents/components/*` (cardClass)
- **Description:**
  - Shared `Card`: `rounded-card border border-border-subtle bg-surface shadow-[var(--elevation-1)]` (12px radius, subtle border, elevation-1).
  - `lib/ui-class-names.ts` `cardClass`: `rounded-(--radius-xl) border border-(--color-border-default-disabled) bg-(--color-bg-default-primary)` (16px radius, disabled border, no shadow) — used across Artifact Studio and Project documents.
  - Ad hoc: `DiscoveryProgressCard.tsx:15` `rounded-card border border-border-disabled p-4` (no background, no elevation); `ContextLibrary.tsx:65-68` `rounded-card border border-border-subtle bg-surface p-6` (no elevation); `ProjectDocumentView.tsx:97` `cardClass` + flex/padding.
  - `SectionCard` wraps `Card` with a standard header; it is used only once (`DiscoveryReadinessCard.tsx:34`).
- **Existing design system to use:** `Card`, `cardStyles`, `SectionCard`; v2 §2 says "`Card` is now elevation-1; use `GlassPanel` when the card sits above atmosphere", and v2 §6 says data-dense screens should use solid surfaces.
- **Recommended correction:**
  1. Standardise on `Card`/`cardStyles` for all raised surfaces; use `SectionCard` for title/badge/action headers.
  2. If a flat/no-elevation card is required for dense lists, add a documented `elevation`/`variant` prop to `Card` (e.g. `variant="flat"`) rather than hand-writing classes.
  3. Replace `cardClass` usages during DS-01/DS-06; make `ContextLibrary`'s aside a `Card` (or `GlassPanel` tier 1 if it is meant to sit above the aurora).

### DS-09 · `CheckpointReviewPanel` re-implements a modal/drawer; no shared Drawer exists

- **Category:** Shared component usage / genuine gap
- **Severity:** High
- **Affected files:** `frontend/features/user-discovery/components/CheckpointReviewPanel.tsx:76-110` (and its consumers `QuestionSidePanel.tsx`, `FeaturedDiscoverySection.tsx`, `UserDiscoveryChecklist.tsx`, `ProposedAnswersDialog.tsx`)
- **Description:** The review panel is a hand-built fixed overlay and `<aside role="dialog" aria-modal="true">` with a manual Escape listener (`lines 56-64`) and focus call (`lines 50-53`). It has `bg-surface-overlay/60` backdrop but a solid `bg-surface` panel with `max-w-[520px] border-l border-border-subtle shadow-xl` (`line 88`) instead of a design-system surface/elevation. Its close button is a raw 36px icon button (`lines 98-107`). The design system v2 has no Drawer/SidePanel component, so this is partly a genuine gap — but it should not be an uncoordinated one-off.
- **Existing design system to use:** Either extend `Modal` with a `placement="side"`/drawer variant, or add a shared `Drawer` component built on the same native `<dialog>` mechanics and glass tier tokens. Use `--elevation-3`/`--glass-3-*` instead of `shadow-xl`; use `Button size="icon" variant="subtle"` for close.
- **Recommended correction:**
  1. Propose and add `Drawer`/`SidePanel` to `components/ui` (or a `Modal` prop), styled from `glass-3`/`elevation-3` and motion tokens.
  2. Replace the custom overlay in `CheckpointReviewPanel` with that shared component while preserving the existing focus/Escape/scroll lock behaviour.
  3. Replace the close button with `Button variant="subtle" size="icon"`.
- **Dependencies:** DS-11 (icon button).

### DS-10 · `Badge` lacks size/shape variants, causing 24 overrides; `badgeMedium` is duplicated

- **Category:** Shared components / component variants
- **Severity:** Medium
- **Affected files:** `frontend/components/ui/Badge.tsx:7-31`; `frontend/features/user-discovery/components/UserDiscoveryChecklist.tsx:92,96,100,198,204,208,227`; `frontend/features/pillar-discovery/components/ChecklistCard.tsx:51-60`; `PillarChecklist.tsx:44-53,119-142`; `QuestionCard.tsx:26-47`; `PhasePanel.tsx:72,78`; `PhaseArtifactCard.tsx:55`; `ProposedAnswersDialog.tsx:96`; `frontend/features/project-overview/components/DiscoveryReadinessCard.tsx:18,59,63`; `frontend/features/discovery/components/DiscoverySummary.tsx:8-10`; `frontend/lib/ui-class-names.ts:34-35`
- **Description:** `Badge` has a single size/shape: `rounded-chip px-2 py-0.5 text-caption`. Many call sites want a larger pill: 24 of 50 `<Badge>` usages pass `rounded-full` plus `px-3 py-1 text-body-small` or `gap-2`; `DiscoverySummary.tsx` defines `badgeMedium` locally and `lib/ui-class-names.ts` has an identical copy; `GuidedDesignThinking.tsx:65` and `PhasePanel.tsx:78` hand-write a `<span>` with badge colours instead of using `Badge`.
- **Existing design system to use:** `Badge` tones; v2 `--radius-pill` token (currently unmapped) for the pill shape.
- **Recommended correction:**
  1. Extend `Badge` with explicit props, e.g. `size?: "sm" | "md"` (default `sm` = current `px-2 py-0.5 text-caption`, `md` = `px-3 py-1 text-body-small`) and `shape?: "chip" | "pill"` (default `chip`; `pill` uses `rounded-full` or `rounded-(--radius-pill)`), plus optional `dot?: boolean` for the status dot currently hand-built in `DiscoverySummary.tsx:35-43`, `ChecklistCard.tsx:52-60`, `UserDiscoveryChecklist.tsx:93-101`, `DiscoveryReadinessCard.tsx:60-64`.
  2. Add the tone/size combinations to the style guide.
  3. Replace all 24 overrides with props; delete local `badgeMedium` in `DiscoverySummary.tsx:8-10` and `lib/ui-class-names.ts:34-35`.
  4. Avoid a second `Badge` component; extend the existing one.

### DS-11 · Icon-only controls are hand-rolled instead of `Button size="icon"`, and touch targets are inconsistent

- **Category:** Shared components / accessibility
- **Severity:** Medium
- **Affected files:** `frontend/components/ui/Modal.tsx:84-91`; `frontend/features/context/components/ContextLibrary.tsx:71-77, 86-98`; `frontend/features/user-discovery/components/CheckpointReviewPanel.tsx:98-107`; `frontend/features/user-discovery/components/UserDiscoveryChecklist.tsx:112-120`; `frontend/components/theme/ThemeToggle.tsx:33-41`
- **Description:** `Button` already provides an `icon` size (`h-9 w-9`, `pointer-coarse:size-11`). Yet `Modal`, `ContextLibrary`, `CheckpointReviewPanel` each copy `inline-flex size-9 shrink-0 items-center justify-center rounded-control text-icon hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-border-brand-strong` with minor differences; `UserDiscoveryChecklist.tsx:112` uses `size-8` (`32px`) with no touch padding; `ThemeToggle.tsx:33-41` repeats the pattern. The `Button size="icon"` variant is used nowhere in production. v2 §2 requires touch targets of at least 44px on touch layouts.
- **Existing design system to use:** `Button size="icon"` (`Button.tsx:36`), with `variant="subtle"` or `variant="brand"` as appropriate; `pointer-coarse:size-11` is already in the button size.
- **Recommended correction:** Replace all icon-only `<button>`s with `<Button variant="subtle" size="icon" aria-label="…">` (and `loading` where relevant). Keep `Modal`'s close button as a `Button` too. Verify focus rings and hover states remain consistent; remove duplicated class strings.

### DS-12 · Context feature bypasses `Select`, `Badge` and icon `Button`

- **Category:** Shared components
- **Severity:** Medium
- **Affected files:** `frontend/features/context/components/ContextFilters.tsx:26-41, 59-66`; `frontend/features/context/components/ProcessingIndicator.tsx:45-56`; `frontend/features/context/components/ContextLibrary.tsx:71-77, 86-98`; `frontend/features/context/components/NoteRow.tsx:41-47`
- **Description:**
  - `ContextFilters.tsx:59` renders a raw disabled `<select>` with manual classes (`h-9 rounded-control border border-border bg-surface-disabled px-3 text-body-small text-fg-disabled`) instead of `Select` (`Select.tsx` already supports `disabled` and renders `ChevronDownIcon`).
  - `ContextFilters.tsx:30-37` renders raw segmented buttons with a custom `bg-page` track; the same segmented control is duplicated in 6 other files.
  - `ProcessingIndicator.tsx:45-56` `ProcessingBadge` re-creates a brand badge with a custom pulsing dot (`bg-badge-brand-bg text-badge-brand-fg rounded-chip px-2 py-0.5 text-caption font-medium`) instead of `<Badge tone="brand">` (which supports children).
  - `ContextLibrary.tsx:71-77` and `86-98` are raw icon buttons duplicating `Button size="icon"`.
  - `NoteRow.tsx:41-47` is a raw clickable row button (justified as an interactive row, but should use the same focus ring and `pressable` utility as other interactive surfaces).
- **Existing design system to use:** `Select` (`components/ui/Select.tsx`), `Badge` (`tone="brand"`), `Button size="icon"`, shared `SegmentedControl` (to be created, DS-15/§3.5).
- **Recommended correction:** Replace the placeholder select with `<Select disabled aria-label="All pillars" title="Yet to be done">`; replace `ProcessingBadge`'s span with `<Badge tone="brand">` and keep the pulse dot as a child; replace icon buttons with `Button size="icon" variant="subtle"`; use the new `SegmentedControl` for the type filter.

### DS-13 · Arbitrary CSS-variable utility syntax bypasses `@theme` aliases across 23 files

- **Category:** CSS and design token usage
- **Severity:** Medium
- **Affected files (examples):** `frontend/features/artifact-studio/components/ArtifactStudioView.tsx:68-92`, `ClarifyDialog.tsx:9-11,87-165`, `DraftConfigForm.tsx:15-19`, `DraftEditorView.tsx:161-195`, `DraftSectionContent.tsx:12-27,131-217`, `EvidenceReadiness.tsx:16-69`, `DraftExportBar.tsx:33-82`, `DraftVersionsCard.tsx:15-33`, `DraftStatusBanner.tsx:10-17`, `frontend/features/discovery/components/DiscoverySummary.tsx:23-68`, `GapCard.tsx:5-41`, `PillarCard.tsx:27-90`, `PageStatus.tsx:3-26`, `frontend/features/project-documents/components/ProjectDocumentView.tsx:85-124`, `ProjectDocumentSidebar.tsx:36-40`, `ProjectDocumentEditor.tsx:3-6`, `frontend/features/project-overview/components/GeneratingPlaceholder.tsx:14-30` (some), and others.
- **Description:** 419 arbitrary CSS-variable utility matches across 23 TSX files: 181 `--space-*`, 138 `--color-*`, 83 `text-(length:--font-size-*)`/`font-(family-name:…)`. These do reference tokens (better than hex), but they bypass the `@theme inline` aliases (`text-body-large`, `text-fg-muted`, `gap-4`, `rounded-card`, etc.) that the rest of the app uses, making the codebase harder to maintain and creating two styling dialects. Some are not just verbose but inconsistent: e.g., `text-(--color-status-error)` vs `text-error`; `text-(--color-text-default-subtle)` vs `text-fg-muted`; `text-(length:--font-size-body-large) leading-(--line-height-body-large)` vs `text-body-large` (which already includes line height via `--text-body-large--line-height`).
- **Existing design system to use:** Tailwind theme aliases from `frontend/app/globals.css:66-120` (`text-fg-muted`, `text-error`, `text-body-large`, `text-title-medium`, `gap-4`, `rounded-card`, etc.). For font family secondary, `--font-family-secondary` is exposed as `font-secondary`? It is **not** currently mapped; add `--font-secondary: var(--font-family-secondary)` (or use `font-(family-name:--font-family-secondary)` until mapped).
- **Recommended correction:** Mechanically replace arbitrary utilities with theme aliases in product code. Add any missing aliases to `@theme inline` rather than using raw `(--...)` syntax. Keep arbitrary syntax only in `tokens.css`/`tokens-v2.css` definitions and in the style guide's token showcase.

### DS-14 · `tracking-title` is an inert utility (token not mapped in Tailwind)

- **Category:** Design tokens / CSS
- **Severity:** Medium
- **Affected files:** `frontend/features/dashboard/components/DashboardHeading.tsx:14`; `frontend/features/styleguide/components/StyleGuideView.tsx:25`; `frontend/app/styles/tokens-v2.css:53-55`; `frontend/app/globals.css:13-141`
- **Description:** `tokens-v2.css` defines `--tracking-display: -0.03em`, `--tracking-title: -0.015em`, `--tracking-eyebrow: 0.14em`. `globals.css` does not map a `--tracking-*` namespace. Tailwind v4 does not generate a `tracking-title` utility from an arbitrary CSS variable automatically, so the class at `DashboardHeading.tsx:14` and `StyleGuideView.tsx:25` has no CSS effect. The intended title tracking is silently lost. `design-system-v2.md` §1.4 explicitly lists tracking tokens.
- **Existing design system to use:** `--tracking-display`, `--tracking-title`, `--tracking-eyebrow`.
- **Recommended correction:** Add to `@theme inline` in `globals.css`:
  - `--tracking-display: var(--tracking-display);` (or rename the root tokens to `--tracking-display-token` and map them)
  - `--tracking-title: var(--tracking-title);`
  - `--tracking-eyebrow: var(--tracking-eyebrow);`
  and verify generated utilities (`tracking-title` → `letter-spacing: var(--tracking-title)`). Because `@theme inline` does not emit the variable itself, the alias should resolve to the `:root` value; if Tailwind treats same-name variables as circular, use distinct internal names (e.g. `--text-tracking-title`) and point the root token at the alias. Add a test that computed `letter-spacing` is `-0.015em` for `DashboardHeading` and `StyleGuideView`.

### DS-15 · Motion tokens are bypassed by components and CSS

- **Category:** Design tokens / motion
- **Severity:** Medium
- **Affected files:** `frontend/app/globals.css:121`; `frontend/app/styles/effects.css:179`; `frontend/app/styles/motion.css:73`; `frontend/features/auth/styles/auth-landing.css` (15 `transition:` + 10 `animation:` declarations, 5 `cubic-bezier()` values); 16 feature files with `transition-colors`/`transition-transform`/`transition-all` without token duration/easing (e.g. `QuickAccessCard.tsx:24,34`, `ProcessingIndicator.tsx:32,51,63`, `ThemeToggle.tsx:39,67`, `ProjectSubNav.tsx:38`, `ChecklistCard.tsx:40`, `GuidedDesignThinking.tsx:55`, `MomAssistantView.tsx:71,275`, `PhaseArtifactCard.tsx:25`, `UserDiscoveryChecklist.tsx:81`, `PillarChecklist.tsx:33`).
- **Description:** v2 §3 says "No component hardcodes a duration or easing." The token file has `--motion-duration-*` and `--motion-ease-*`, and `motion.css` uses them for the enter animations, but:
  - `globals.css:121` hardcodes `context-shimmer 1.6s ease-in-out infinite`.
  - `effects.css:179` hardcodes `ai-glow-shift 6s linear infinite`.
  - `motion.css:73` hardcodes `skeleton-shimmer 1.6s`.
  - Tailwind `transition-colors`/`transition-transform` defaults to 150ms `cubic-bezier(0.4, 0, 0.2, 1)`, not `--motion-duration-base` (180ms) and `--motion-ease-standard`; none of the component transitions set `duration-(--motion-duration-*)` or `ease-(--motion-ease-*)`.
  - `auth-landing.css` has its own timing curve (`--dhl-ease-scene`) and literal transition/animation durations.
- **Existing design system to use:** `--motion-duration-instant/fast/base/moderate/slow/deliberate/ambient`, `--motion-ease-standard/emphasized/enter/exit/spring-soft/spring-snappy`, `--motion-stagger` (`tokens-v2.css:185-206`); utilities in `motion.css`.
- **Recommended correction:**
  1. Replace CSS literal durations with token vars (`var(--motion-duration-moderate)` etc.) in `globals.css`, `effects.css`, `motion.css`, and map `--animate-context-shimmer` using a token where Tailwind allows; for keyframe animations use CSS `animation-duration: var(--motion-duration-...)`.
  2. Add a Tailwind theme mapping for durations/easings if desired and apply `duration-(--motion-duration-base) ease-(--motion-ease-standard)` to interactive transitions, or define a `.motion-interactive` utility in `motion.css` and use it.
  3. For `auth-landing.css`, either migrate (DS-03) or replace literals with motion tokens.
  4. Keep reduced-motion blocks (already present) and verify no motion is lost.

### DS-16 · Focus-ring recipe is inconsistent and `--focus-ring-*` tokens are not used by components

- **Category:** Design tokens / accessibility
- **Severity:** Medium
- **Affected files:** `frontend/app/styles/effects.css:293-296`; `frontend/components/ui/Button.tsx:55`; `Input.tsx:16`; `Select.tsx:17`; `Textarea.tsx:16`; `Modal.tsx:89`; `PasswordInput.tsx:28`; `ExpandableContent.tsx:57`; `ThemeToggle.tsx:61-70`; `ProjectCard.tsx:51`; and 86 `focus-visible:outline` utilities across 28 files.
- **Description:** The global focus rule uses `--focus-ring-width` (2px), `--focus-ring-color` (`#5200b3` light / `#b49bff` dark), and `--focus-ring-offset` (2px). Components override with `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-brand-strong` (`#420093` / `#bdaaff`), a different colour. `ThemeToggle`'s segmented buttons and `ProjectCard`'s "Read more" button have no explicit focus-visible classes and rely on whatever the global rule provides (the segmented buttons are on a glass-inset track; the global outline may be clipped or inconsistent). Some raw buttons omit focus classes entirely. This violates v2 §2 "Focus is always a 2px ring at `--focus-ring-color` with a 2px offset."
- **Existing design system to use:** `--focus-ring-width`, `--focus-ring-offset`, `--focus-ring-color` (`tokens-v2.css:209-211, 334`); global `:focus-visible` in `effects.css:293-296`.
- **Recommended correction:**
  1. Decide one focus colour: if v2 is authoritative, component focus outlines should use `outline-(--focus-ring-color)` (or simply rely on the global `:focus-visible` rule and remove per-component overrides). Update `Button`, `Input`, `Select`, `Textarea`, `PasswordInput`, `Modal`, `ExpandableContent`, and raw interactive elements.
  2. Add a shared `.focus-ring` utility in `effects.css` (if needed for elements that must override `outline: none`) and use it everywhere.
  3. Add explicit focus-visible styles to `ThemeToggle` segmented buttons and every raw button.
  4. Verify keyboard focus in both themes and in forced-colors mode.

### DS-17 · Hardcoded/off-token visual values and arbitrary bracket utilities

- **Category:** CSS class usage / design tokens
- **Severity:** Medium
- **Affected files (examples):** `frontend/features/user-discovery/components/UserDiscoveryChecklist.tsx:189-190`; `frontend/features/pillar-discovery/components/PillarChecklist.tsx:112`; `QuestionCard.tsx:16`; `frontend/features/user-discovery/components/CheckpointReviewPanel.tsx:88`; `frontend/features/auth/components/AuthBrandPanel.tsx:9-10`; `frontend/components/ui/Modal.tsx:73`; `frontend/components/theme/ThemeToggle.tsx:67,69`; `frontend/components/ui/GlassPanel.tsx:26-30`; `frontend/features/styleguide/components/StyleGuideView.tsx:33-38,89,262`; `frontend/features/project-documents/components/ProjectDocumentEditor.tsx:3`; `frontend/features/dashboard/components/ProjectCard.tsx:46`; `frontend/features/mom-assistant/components/MarkdownPreview.tsx:199`; `frontend/components/layout/AppHeader.tsx:27`; `frontend/features/discovery/components/DiscoverySummary.tsx:48`.
- **Description:** 33 arbitrary bracket utility matches across 20 files. Some are legitimate layout constraints (`max-w-[72ch]`, `max-w-[32rem]`, `min-w-[28rem]`, `min-h-[600px]` for a hero illustration), but several encode visual properties that should use tokens:
  - `shadow-xl` (`CheckpointReviewPanel.tsx:88`) → `--elevation-*` / glass tier.
  - `w-90` (`UserDiscoveryChecklist.tsx:190`, `PillarChecklist.tsx:112`, `QuestionCard.tsx:16`) → off the documented `--space-*` scale.
  - `border-l-4` (`UserDiscoveryChecklist.tsx:189`) → border width not tokenised.
  - `border-[56px]`, `size-[520px]` (`AuthBrandPanel.tsx:10`) → decorative illustration measurements; could stay in CSS but should be documented as illustration constants.
  - `rounded-[var(--radius-md)]` etc. in `GlassPanel.tsx:26-30` → use existing `rounded-control`/`rounded-card`/`rounded-panel`/`rounded-modal` aliases.
  - `bg-[var(--color-brand-500)]`, `rounded-[var(--radius-lg)]` in style guide → acceptable for a token showcase but should use `bg-brand-500`/`rounded-card` aliases if mapped.
  - `backdrop:backdrop-blur-[2px]` in `Modal.tsx:73` → could be a token or documented constant.
- **Existing design system to use:** Radius aliases (`rounded-control`, `rounded-card`, `rounded-panel`, `rounded-modal`), `--elevation-1..4`, `--space-*`, `--glass-*`.
- **Recommended correction:** Replace visual-property arbitrary values with aliases/tokens; document layout constants (`max-w-[72ch]`, illustration dimensions) as intentional exceptions in `design-system-v2.md` or move illustration dimensions into CSS. Avoid `w-90`; choose a documented spacing value or add a layout token if 360px is a real design requirement.

### DS-18 · Direct primitive / legacy token references used in UI surfaces

- **Category:** Design tokens / CSS
- **Severity:** Medium
- **Affected files:** `frontend/features/artifact-studio/components/ClarifyDialog.tsx:87`; `frontend/features/artifact-studio/components/GenerateConfirmDialog.tsx:53`; `frontend/features/auth/styles/auth-landing.css:333,397,649,777,1157,1223,1279` (`--color-white`), `1530,1545` (`--color-red-700`); `frontend/app/globals.css:68,70,72` (badge tokens → primitives); `frontend/features/styleguide/components/StyleGuideView.tsx:33-38` (style guide swatches — acceptable)
- **Description:** v1 §5 rule 2 says "Use Semantic tokens in UI code. Use Primitives only when defining new semantic tokens." `ClarifyDialog.tsx:87` and `GenerateConfirmDialog.tsx:53` use `backdrop:bg-(--color-neutral-950)/40` (primitive neutral) instead of `surface-overlay`; `auth-landing.css` uses `--color-white` and `--color-red-700` directly; the badge token mapping (DS-04) points at primitives instead of semantic status tokens.
- **Existing design system to use:** `--color-surface-overlay` (`globals.css:26` → `--color-neutral-950`), `--color-status-error`, `--color-bg-default-primary`, semantic text/border tokens.
- **Recommended correction:** Replace primitive references with semantic aliases: `backdrop:bg-surface-overlay/40`; `auth-landing.css` use `--color-text-default-inverse` / `--color-status-error` / semantic backgrounds; fix `globals.css` badge mappings per DS-04. Keep primitives only in `tokens.css`/`tokens-v2.css` and style guide swatches.

### DS-19 · Incomplete OS dark-mode fallback in `tokens-v2.css`

- **Category:** Design tokens / theming
- **Severity:** Medium
- **Affected files:** `frontend/app/styles/tokens-v2.css:338-388` (compare explicit dark block at `215-336`); `frontend/components/theme/theme-script.ts`
- **Description:** The `@media (prefers-color-scheme: dark) { :root:not([data-theme]) { … } }` fallback (used when JS is disabled and the user's OS is dark) redefines only a subset of tokens: default bg/text/border/icon/primary, some signal/status, a few glass backgrounds, focus and atmosphere-4. It omits dark values for:
  - `--color-bg-brand-primary/secondary/strong/subtle` (lines 223-227)
  - `--color-border-brand-primary/strong/subtle` (lines 245-247)
  - `--color-signal-subtle/glow` (lines 262-263)
  - `--color-data-1…6` (lines 274-279)
  - glass tiers 0–3 borders, shadows, highlights, blur/saturate (lines 280-320)
  - elevation 0–4 (lines 322-328)
  - atmosphere-1..3 (lines 330-333)
  - `--color-bg-brand-subtle-hover/active`, text-on-brand etc.
  When JS is disabled, the page therefore mixes dark backgrounds with light-mode brand buttons/borders and light elevation shadows. When JS is enabled, `themeScript` sets `data-theme` before paint and the explicit block applies correctly.
- **Existing design system to use:** `:root[data-theme="dark"]` token block (`tokens-v2.css:215-336`) and `tokens.css` dark blocks.
- **Recommended correction:** Make the OS fallback mirror every declaration in the explicit dark block (or generate both from a shared CSS custom-property layer). Do not duplicate only a subset. Also verify `tokens-v2.css`'s OS fallback order after `tokens.css`'s own OS fallback; later declarations win, but missing declarations fall through to light values. Add a test that removes `data-theme` and toggles `prefers-color-scheme: dark` and checks brand/glass/data tokens.

### DS-20 · Page chrome and heading hierarchy are inconsistent across routes

- **Category:** Page-level consistency
- **Severity:** Medium
- **Affected files:** `frontend/components/layout/AppHeader.tsx:18`; `frontend/features/project-shell/components/ProjectSubNav.tsx:18`; `frontend/features/pillar-discovery/components/PillarSubNav.tsx:19`; `frontend/app/(app)/(main)/layout.tsx:16`; `frontend/app/(app)/(project)/projects/[projectId]/layout.tsx:32`; `frontend/app/(app)/(focus)/projects/[projectId]/layout.tsx`; `frontend/features/dashboard/components/DashboardHeading.tsx:14`; `frontend/features/project-overview/components/ProjectSummaryCard.tsx:18`; `frontend/features/artifact-studio/components/ArtifactStudioView.tsx:68`; `frontend/features/mom-assistant/components/MomAssistantView.tsx:234`; `frontend/features/styleguide/components/StyleGuideView.tsx:75`; auth pages under `app/(landing)` vs `app/(auth)`
- **Description:**
  - `AppHeader` uses `glass-1`; `ProjectSubNav` and `PillarSubNav` use opaque `bg-surface`. All are sticky `top-0` (with different z-index 30/10).
  - These subnavs have no shared component; their layout (`grid h-14 grid-cols-[1fr_auto_1fr] gap-4 px-4 sm:px-6 lg:px-8`) is copy-pasted between `ProjectSubNav.tsx:19` and `PillarSubNav.tsx:20`.
  - Main content width is `max-w-5xl` on dashboard/standard pages, `max-w-6xl` on project pages, full width on focus pillar pages. Some variation is intentional (per `(focus)` layout comment), but it is not documented in the design system.
  - Page h1 scale varies from `title-large` (20px) to `heading-6` (26px) to `heading-4` (32px) to `heading-3` (36px) to a custom 38.4px in auth landing. There is no shared `PageHeader`/`PageTitle` component.
  - `/login`/`/signup` use the landing visual language; `/forgot-password`/`/reset-password` use `AuthShell`'s `bg-panel` split layout and `text-heading-5` heading. This is a clear cross-page inconsistency in the auth flow.
  - Breadcrumb markup is duplicated with different classes in `ProjectDocumentView.tsx:81-94` and `DraftEditorView.tsx:138-155`.
- **Existing design system to use:** v2 §6 "App shell: glass-1 sticky header over the Horizon field; content on solid surfaces" and "Page header: eyebrow → display title → one-line description → primary action on the right". Use `GlassPanel tier={1}`/`.glass-1` for sticky chrome if appropriate, and define a `PageHeader` pattern.
- **Recommended correction:**
  1. Create a shared `PageHeader` (eyebrow + display title + description + action) and use it on every top-level page.
  2. Extract a shared `ProjectSubNav` layout that accepts a title/back link/tabs, and use `glass-1` for all sticky chrome (or document why subnavs are solid).
  3. Add a shared `Breadcrumb` component (or `.breadcrumb` utility) for document/studio pages.
  4. Decide the auth flow: either make `/forgot-password`/`/reset-password` use the same landing shell as `/login`/`/signup`, or move `/login`/`/signup` to `AuthShell`. Do not leave two auth languages unintentionally.
  5. Document the intentional width differences (`max-w-5xl` standard, `max-w-6xl` project, full-width focus) in `design-system-v2.md`.

### DS-21 · Loading and error states use three different patterns

- **Category:** Page-level consistency / feedback components
- **Severity:** Medium
- **Affected files:** `frontend/features/discovery/components/PageStatus.tsx:3-28`; `frontend/features/project-overview/components/DiscoveryCard.tsx:60`; `frontend/features/user-discovery/components/UserDiscoveryChecklist.tsx:158`; `frontend/features/context/components/ContextLibrary.tsx:106`; `frontend/features/context/components/NoteDetailDialog.tsx:83`; `frontend/features/user-discovery/components/CheckpointEvidenceSection.tsx:82`; `frontend/components/feedback/ErrorState.tsx`; `frontend/components/feedback/FullPageLoader.tsx`; raw `role="alert"` paragraphs listed in §3.2
- **Description:**
  - Loading: `DashboardSkeleton`/`ProjectOverviewLoading` use `Skeleton`; `PageLoading` uses `Spinner` + message; several components show plain text ("Loading discovery…", "Loading note...", "Loading evidence…", "Loading...", "Loading discovery score…"). `FullPageLoader` exists for full-page session loading.
  - Errors: `ErrorState` card (route boundaries), `PageError` centred with `PageLoading` layout (`PageStatus.tsx:21-28`), `Alert` component (forms), and 26 raw `role="alert"` paragraphs (some are justified inline field errors, but typography/colour vary between `text-caption text-error`, `text-body-small text-error`, and arbitrary `text-(length:--font-size-body-small) text-(--color-status-error)`).
- **Existing design system to use:** `Skeleton`, `Spinner`, `FullPageLoader`, `ErrorState`, `Alert`, `EmptyState`.
- **Recommended correction:** Standardise:
  - Route/section loading: `Skeleton` skeletons mirroring layout; full-page session: `FullPageLoader`; inline/section: `Spinner` with `label` or `PageLoading`.
  - Route/section errors: `ErrorState` with retry; form-level errors: `Alert`; field errors: `FormField`'s `error` prop (not raw paragraphs). For standalone inline notices use `Alert` or a documented `text-error text-caption` pattern, not arbitrary values.
  - Remove plain "Loading..." strings.

### DS-22 · Control typography and sizing differ between shared primitives and custom fields

- **Category:** Page-level consistency / component variants
- **Severity:** Medium
- **Affected files:** `frontend/components/ui/Input.tsx:14`; `frontend/components/ui/Select.tsx:16`; `frontend/components/ui/Textarea.tsx:14`; `frontend/features/artifact-studio/components/DraftConfigForm.tsx:15-19`; `ClarifyDialog.tsx:9-11`; `DraftSectionContent.tsx:12-27`; `frontend/features/project-documents/components/ProjectDocumentEditor.tsx:3-6`; `frontend/features/user-discovery/components/CheckpointReviewPanel.tsx:133`; `frontend/components/ui/Button.tsx:32-36`
- **Description:**
  - `Input` and `Textarea` use `text-body-large` (16px/24), while `Select` uses `text-body-medium` (14px/20). Hand-built fields in Artifact Studio and Project documents use `body-medium` or `body-small`, with their own heights/padding (`px-(--space-3)`, `p-(--space-3)` etc.).
  - `Input`/`Select` height is `h-11` (44px); custom fields vary (`h-9`, natural height, `min-h-[32rem]`).
  - `Button` `md` is `h-11 px-5 text-body-large`; `sm` is `h-9 px-3 text-body-medium`; custom buttons use different padding and font sizes (Artifact Studio primary px-4 py-2 text-body-medium; `lib/ui-class-names` base px-4 py-2 text-body-medium).
  - Result: text inputs and selects look different in the same form (e.g., Artifact Studio's draft config has custom body-medium fields; CheckpointReviewPanel's Textarea is body-large). This is a visual inconsistency even where tokens are used.
- **Existing design system to use:** `Input`, `Select`, `Textarea`, `FormField`, `Button` sizes; v1 component tokens `Input/Text/Value`, `Dropdown/Option/Text/*`.
- **Recommended correction:** Decide and document one control text style (likely `text-body-large` for inputs per v1 Input text value style, or `text-body-medium` for compact app UI; apply consistently). Add a `size` prop to `Input`/`Select`/`Textarea` if compact variants are genuinely needed, and use it everywhere. Replace custom fields with the shared components.

### DS-23 · Duplicated checklist, segmented-control, shimmer and eyebrow implementations

- **Category:** Duplication / CSS
- **Severity:** Medium
- **Affected files:**
  - `frontend/features/user-discovery/components/UserDiscoveryChecklist.tsx:79-85`
  - `frontend/features/pillar-discovery/components/ChecklistCard.tsx:38-44`
  - `frontend/features/pillar-discovery/components/PillarChecklist.tsx:31-37`
  - `frontend/features/mom-assistant/components/MomAssistantView.tsx:69-75`
  - `frontend/features/user-discovery/components/CheckpointReviewPanel.tsx:92`; `frontend/features/user-discovery/components/ProposedAnswersDialog.tsx:92`; `frontend/features/auth/components/AuthHeading.tsx:10`; `AuthDivider.tsx:9`; `AuthBrandPanel.tsx:19`
  - `frontend/features/context/components/ProcessingIndicator.tsx:59-67` vs `frontend/components/ui/Skeleton.tsx` / `frontend/app/styles/motion.css:57-75`
- **Description:**
  - The same `toggleClass`/`segmentClass` string (`h-9 rounded-control px-4 text-body-medium font-semibold transition-colors … active ? "bg-surface text-fg-brand" : "text-fg hover:text-fg-muted"`) is copied in four components; the active/inactive styles are visually identical to the segment track in `ContextFilters.tsx:26-41`, `ThemeToggle.tsx:53-74`, and `ProjectSubNav.tsx:27-48`.
  - `UserDiscoveryChecklist`, `ChecklistCard` and `PillarChecklist` are three near-identical checklist card implementations (same title/badges/Open-All toggle/horizontal list/article structure) that have already drifted: `UserDiscoveryChecklist.tsx:189` uses `bg-(--color-bg-default-secondary)` and `border-l-4` with critical accent, while `PillarChecklist.tsx:112` uses `bg-surface` without left border; `ChecklistCard` uses `QuestionCard` with yet another layout. `ChecklistCard` and `PillarChecklist` are unreachable/dead (DS-24).
  - `ProcessingIndicator.tsx` `ShimmerBar` duplicates the Skeleton shimmer concept with a different implementation (`animate-context-shimmer`, `via-accent`), while `motion.css` has `.skeleton-shimmer`.
  - Eyebrows: `.eyebrow` utility (`effects.css:302-310`) and `EyebrowLabel` component exist, but auth headings, auth divider, brand panel and CheckpointReviewPanel/ProposedAnswersDialog hand-write `text-caption font-semibold uppercase tracking-wide/wider text-fg-muted`.
- **Existing design system to use:** New shared `Tabs`/`SegmentedControl` (see §3.5), `EyebrowLabel`/`.eyebrow`, `Skeleton`/`.skeleton-shimmer`.
- **Recommended correction:**
  1. Create `SegmentedControl` (or `Tabs` with `variant="segmented"`) from v1 Nav Aids/Tab tokens and replace all seven implementations, including `MomAssistantView` input/output mode and `ThemeToggle` segmented variant.
  2. Consolidate the three checklists into one component driven by data/pillar; delete the other two.
  3. Replace the hand-written eyebrow class string with `EyebrowLabel` or `.eyebrow` (for auth heading variant, add a `size`/`tone` prop if needed rather than duplicating).
  4. Replace `ShimmerBar` with `Skeleton` or move `.skeleton-shimmer` to a shared class; do not keep two shimmer keyframes.

### DS-24 · Duplicate and unreferenced components remain in the tree

- **Category:** Duplication / maintenance
- **Severity:** Medium
- **Affected files:**
  - `frontend/features/project-overview/components/YetToBeDone.tsx` — byte-identical to `frontend/components/ui/YetToBeDone.tsx` (verified SHA-256 equal). `frontend/features/project-overview/components/ArtifactsCard.tsx:3` imports the local copy; all other overview cards import `@/components/ui/YetToBeDone` (`EndUsersCard.tsx:3`, `ObjectivesCard.tsx:3`, `ProblemStatementCard.tsx:3`, `StakeholdersCard.tsx:3`).
  - `frontend/features/pillar-discovery/components/PillarChecklist.tsx` — no importers.
  - `frontend/features/pillar-discovery/components/PillarContextLibrary.tsx` — no importers.
  - `frontend/features/pillar-discovery/components/ChecklistCard.tsx` — imported only by `PillarDiscoveryView.tsx:14`, but rendered only in the `else` branch at `PillarDiscoveryView.tsx:60` when `pillarId` is not USER/TECH/DATA. `PillarId` is `"USER" | "DATA" | "TECH"` (`features/discovery/types/discovery.types.ts:1`), so the branch is unreachable.
  - `frontend/features/pillar-discovery/components/QuestionCard.tsx` — imported only by `ChecklistCard.tsx:9`.
  - `frontend/features/user-discovery/components/UserDiscoveryReviewModal.tsx` — no importers.
  - `frontend/features/project-overview/components/ReviewLink.tsx` — no importers.
  - `frontend/features/project-overview/components/ArtifactItem.tsx` — no importers.
  - `frontend/features/auth/components/LoginForm.tsx` and `SignUpForm.tsx` — not rendered by any route (routes use landing variants); `SocialAuthButton` is used only by `LoginForm`.
- **Description:** Duplicate/dead UI increases audit surface and creates the risk that future changes are made in the wrong copy. The identical `YetToBeDone` copy is a clear defect; the unreferenced checklists/modal are legacy paths that should be removed or intentionally re-routed.
- **Existing design system to use:** `components/ui/YetToBeDone.tsx`, shared checklist pattern (to be consolidated per DS-23).
- **Recommended correction:** Change `ArtifactsCard.tsx:3` to import from `@/components/ui/YetToBeDone` and delete the local copy. Remove or wire up the unreferenced components; if `ChecklistCard`/`PillarChecklist`/`PillarContextLibrary`/`UserDiscoveryReviewModal` are planned for future pillars, either connect them or move to a clearly marked archive branch. Remove `LoginForm`/`SignUpForm` only after DS-03's product decision.

### DS-25 · Pill/extra radius tokens are defined but not exposed; `rounded-full` and arbitrary radii are used instead

- **Category:** Design tokens / CSS
- **Severity:** Low
- **Affected files:** `frontend/app/styles/tokens-v2.css:59-61`; `frontend/components/ui/GlassPanel.tsx:26-30`; `frontend/components/ui/ThemeToggle.tsx:67`; `frontend/components/ui/ProgressBar.tsx:20,22`; `frontend/components/ui/Avatar.tsx:16`; 17 files with `rounded-full` (52 occurrences); `frontend/docs/design-system.md` §1.6.
- **Description:** v2 defines `--radius-2xl: 24px`, `--radius-3xl: 32px`, `--radius-pill: 9999px`. None are mapped in `@theme inline`; `GlassPanel` writes `rounded-[var(--radius-md)]` etc.; `rounded-full` is used 52 times; ThemeToggle computes `rounded-[calc(var(--radius-md)-2px)]`. v1 doc says there is no pill token (outdated relative to v2), so documentation should be updated.
- **Existing design system to use:** `rounded-control` (8px), `rounded-card` (12px), `rounded-panel` (16px), `rounded-modal` (24px), and new `rounded-pill` if mapped.
- **Recommended correction:** Add `--radius-pill: var(--radius-pill);` (or use `rounded-full` as the standard pill alias if Tailwind's default is acceptable) and consider aliases for `2xl`/`3xl`; change `GlassPanel` radius map to the named aliases; update v1 doc note about pill radius. Replace `rounded-[calc(var(--radius-md)-2px)]` with a documented token or `rounded-control` with visual review.

### DS-26 · `.tabular` utility is unused in data-dense UI

- **Category:** Design tokens / typography
- **Severity:** Low
- **Affected files:** `frontend/app/styles/effects.css:298-300`; `frontend/features/styleguide/components/StyleGuideView.tsx:115,251`; numeric displays in `frontend/features/discovery/components/DiscoverySummary.tsx:35-43,61`, `frontend/features/discovery/components/PillarCard.tsx:46-53`, `frontend/features/artifact-studio/components/EvidenceReadiness.tsx:24-26,54-56`, `frontend/features/dashboard/components/ProjectCard.tsx:72`, `frontend/components/ui/ProgressRing.tsx` etc.
- **Description:** v2 §1.4 says "Numerals: `.tabular` utility (`font-variant-numeric: tabular-nums lining-nums`) for all data." It is used only twice, both in the style guide. Percentages, counts and dates in product UI can jitter when values change.
- **Existing design system to use:** `.tabular` utility.
- **Recommended correction:** Apply `tabular` to numeric values in badges, percentages, progress rings, counts, dates and table cells; keep it off prose. Add to `ProgressRing` value children or document that callers pass `tabular`.

### DS-27 · Inline styles: mostly dynamic, but illustration uses static inline heights

- **Category:** CSS class usage
- **Severity:** Low
- **Affected files:** `frontend/features/auth/components/landing/WorkspaceIllustration.tsx:35-38`; `frontend/features/context/components/ProcessingIndicator.tsx:33`; `frontend/components/ui/ProgressBar.tsx:22`; `frontend/components/ui/ExpandableContent.tsx:45`; `frontend/features/project-overview/components/GeneratingPlaceholder.tsx:25`
- **Description:** 8 inline style expressions in 5 files. Six are runtime data (width/height/animation delay) and acceptable. `WorkspaceIllustration.tsx:35-38` has four static percentage heights (`18%`, `45%`, `36%`, `76%`) that belong in `auth-landing.css`. `ProcessingIndicator.tsx:33` hardcodes `dot * 150ms`, which duplicates motion timing outside tokens (`--motion-stagger` is 40ms) and should be a CSS variable or token-derived value.
- **Existing design system to use:** CSS classes in `auth-landing.css`; `--motion-stagger` / `.motion-stagger` for stagger.
- **Recommended correction:** Move illustration bar heights to CSS classes (`.dhl-velocity-chart span:nth-child(1) { height: 18%; }` etc.); use `.motion-stagger` or a `--stagger-step` variable for the processing dots. Keep dynamic width/max-height styles (they are appropriate).

### DS-28 · Native `window.confirm` used for confirmation flows instead of `Modal`

- **Category:** Shared components / UX consistency
- **Severity:** Low
- **Affected files:** `frontend/features/user-discovery/components/UserDiscoveryChecklist.tsx:69`; `frontend/features/project-documents/components/ProjectDocumentView.tsx:58`
- **Description:** `window.confirm("Approve all …?")` and `window.confirm("Rebuild the document …?")` open the browser's native modal, which ignores the design system, cannot be styled/themed, and is inconsistent with confirmation dialogs that use `Modal` (`DeleteProjectButton.tsx:58-88`, `ProjectFormModal`, `NoteDetailDialog`). Note `window.confirm` also blocks the main thread and has different keyboard/screen-reader behaviour.
- **Existing design system to use:** `Modal` + `Button` (danger/primary) + `Alert` for inline error feedback.
- **Recommended correction:** Create a small shared `ConfirmDialog` built on `Modal` (title, description, confirm/cancel labels, `loading` state) and replace both `window.confirm` calls.

### DS-29 · Eyebrow styling bypasses `EyebrowLabel`/`.eyebrow`

- **Category:** Shared components / typography
- **Severity:** Low
- **Affected files:** `frontend/features/auth/components/AuthHeading.tsx:10`; `frontend/features/auth/components/AuthDivider.tsx:9`; `frontend/features/auth/components/AuthBrandPanel.tsx:19`; `frontend/features/user-discovery/components/CheckpointReviewPanel.tsx:92`; `frontend/features/user-discovery/components/ProposedAnswersDialog.tsx:92`; compare `frontend/components/ui/EyebrowLabel.tsx:11-18`, `frontend/app/styles/effects.css:302-310`, `frontend/features/dashboard/components/DashboardHeading.tsx:13`
- **Description:** `.eyebrow` sets `font-family: var(--font-family-display); font-size: var(--font-size-caption); line-height: var(--line-height-caption); font-weight: 600; letter-spacing: var(--tracking-eyebrow); text-transform: uppercase; color: var(--color-text-default-subtle)`. Five places re-create this with Tailwind classes (`text-caption font-semibold uppercase tracking-wide/wider text-fg-muted`), using Tailwind's `tracking-wide`/`tracking-wider` instead of `--tracking-eyebrow` (0.14em) and `text-fg-muted` instead of `--color-text-default-subtle` (same semantic value but different utility). The result is slightly different letter-spacing.
- **Existing design system to use:** `EyebrowLabel` or `.eyebrow`.
- **Recommended correction:** Use `<EyebrowLabel>` for section eyebrows and add a `variant`/`className` only if needed; for auth headings use the component (or a documented `size="lg"` variant). Remove hand-written uppercase tracking classes.

### DS-30 · Small documentation/API drift in shared components

- **Category:** Shared components / documentation
- **Severity:** Low
- **Affected files:** `frontend/components/ui/Button.tsx:7-14` (variant comment lists only primary, secondary, outline, subtle, link but variants also include `brand` and `glass`); `frontend/components/ui/Button.tsx:83-90` (loading renders `Spinner` with no accessible label; `aria-busy` is set, good); `frontend/docs/design-system.md:1-3` (says v2 is current, but §1.6 still says no pill token exists, while v2 defines `--radius-pill`); `frontend/components/ui/Modal.tsx:84-91` duplicates icon-button styling.
- **Description:** Documentation and comments lag behind the v2 implementation. `Button`'s comment mapping omits `brand` and `glass` variants; `design-system.md` §1.6 contradicts v2's `--radius-pill`; `Modal`'s close button duplicates `Button size="icon"`.
- **Existing design system to use:** `Button` variants as implemented; v2 docs as source of truth.
- **Recommended correction:** Update the `Button` variant comment and v1 doc note; swap Modal's close button to `Button variant="subtle" size="icon"`; add a short `Badge`/`Button` API table to `design-system-v2.md` so future code uses the documented props rather than ad hoc classes.

---

## 7. Compliance metrics

### 7.1 Scope counts

| Metric | Count | Method / notes |
|---|---:|---|
| Route pages reviewed | **16** route `page.tsx` files (15 rendered screens + 1 redirect) | `frontend/app/**/page.tsx` |
| Layouts / error / loading boundaries reviewed | **6** layouts, **2** error boundaries, **2** loading boundaries | `frontend/app/**/layout.tsx`, `error.tsx`, `loading.tsx` |
| Shared UI primitives (`components/ui`) | **25** | All 25 inspected |
| Other shared components | **9** (plus `theme-script.ts`) | `brand/Logo`, `feedback/EmptyState`, `feedback/ErrorState`, `feedback/FullPageLoader`, `icons/index`, `layout/AppHeader`, `markdown/MermaidDiagram`, `theme/ThemeProvider`, `theme/ThemeToggle` |
| Feature component files | **106** | `frontend/features/*/components/**/*.tsx` |
| **Total components reviewed** | **140** | 25 + 9 + 106 |
| Stylesheets reviewed | **6** (2,962 lines) | `globals.css`, `tokens.css`, `tokens-v2.css`, `effects.css`, `motion.css`, `auth-landing.css` |
| Design-system docs / token mirror reviewed | **5** | v2, v1, tokens.json, contrast-report, motion.md |

### 7.2 Compliance counts

| Metric | Result | Method / notes |
|---|---:|---|
| Feature components that use at least one shared UI primitive | **63 / 106 (59%)** | Files under `features/*/components` importing from `@/components/ui/*` |
| Feature components with **zero** shared UI imports | **43 / 106** | Of these, 22 are in the three non-compliant areas (Artifact Studio 12, Project documents 3, Auth landing 7); 21 are layout/container/decorative/legacy files (e.g. `ProjectOverview`, `DiscoveryHubView`, `ProjectDocumentsField`, `MarkdownPreview`, `AuthShell`, `QuestionSidePanel`) |
| Components in Artifact Studio using shared UI | **1 / 13** (`ExpandableContent` only) | `DraftSectionContent.tsx:5` |
| Components in Project documents using shared UI | **0 / 3** | `ProjectDocumentView`, `ProjectDocumentSidebar`, `ProjectDocumentEditor` |
| Components in Auth landing using shared UI | **0 / 7** | `AuthLanding`, `LandingHero`, `LandingSignInPanel`, `LandingSignUpPanel`, `LandingBrand`, `LandingArrow`, `WorkspaceIllustration` |
| **Custom implementations where a shared component exists** | **22 direct-bypass components** (12 Artifact Studio + 3 Project documents + 7 Auth landing) **+ 17 partial-bypass components** | 20 feature files import shared UI *and* render raw controls; 3 of those are only legitimate file inputs (`ContextActions`, `FileDropzone`, `PillarContextLibrary`), leaving 17 with bypasses or genuine component gaps (`DraftSectionContent`, `ContextFilters`, `ContextLibrary`, `NoteRow`, `ProjectCard`, `GapCard`, `AttachToProjects`, `MomAssistantView`, `ChecklistCard`, `PhaseArtifactCard`, `PhasePanel`, `PillarChecklist`, `QuestionCard`, `DiscoveryReadinessCard`, `CheckpointReviewPanel`, `ProposedAnswersDialog`, `UserDiscoveryChecklist`). By control: 64 raw `<button>`, 8 raw text inputs, 3 raw `<select>`, 3 raw `<textarea>`, 2 raw `<dialog>`, 1 custom `role="dialog"` aside |
| Raw HTML controls in features (all) | 64 `<button>`, 17 `<input>` (8 text + 4 checkbox/radio + 5 file), 3 `<select>`, 3 `<textarea>`, 2 `<dialog>`, 2 `<table>` | Regex scan of `frontend/features/**/*.tsx`, excluding comments for dialog (comments mention the tag) |
| Shared component usage counts | `Button` 83 openings in 41 files; `Badge` 50 in 22 files; `Card` 14 in 12 files; `Modal` 9 in 9 files; `Input` 14 in 10 files; `Select` 4 in 2 files; `Textarea` 6 in 5 files; `Alert` 18 in 14 files; `Spinner` 9 in 8 files; `Skeleton` 17 in 4 files; `ProgressBar` 2; `ProgressRing` 4; `FormField` 15 in 6 files; `PasswordInput` 5 in 3 files; `GlassPanel` 3 (all styleguide); `AuroraBackground` 2; `SignalMark` 4; `AIGlow` 1; `EyebrowLabel` 3; `SectionCard` 1; `ExpandableContent` 2; `Avatar` 1; `FloatingObjects` 0 | Opening-tag counts from TSX |
| Badge pill/size overrides | **24 of 50** `<Badge>` usages pass `rounded-full` plus custom padding/text size | Regex scan |
| **Hardcoded styling values identified** | **12 hex literals in TSX** (3 files: `app/layout.tsx` 2, `ShaderSurface.tsx` 6, `LandingSignInPanel.tsx` 4) + **auth-landing.css: 140 color literals** (45 hex + 95 rgb/rgba), 31 `font-size`, 34 `border-radius`, 19 `box-shadow`, 41 `--dhl-c-*` palette vars, 285 `dhl-*` selectors + **33 arbitrary bracket utilities** (20 TSX files) + **≈854 numeric-scale utilities** (115 TSX files; includes zero/reset values) | See §4 for exact definitions |
| **Inline styling instances** | **8** (7 `style={{…}}` + 1 conditional `style={…}`) in 5 files; 6 data-driven acceptable, 4 static heights in `WorkspaceIllustration.tsx` avoidable | See §4.2 |
| **Design token violations / defects** | **11 findings** in token categories (DS-02, DS-04, DS-13, DS-14, DS-15, DS-16, DS-17, DS-18, DS-19, DS-25, DS-26): 1 Critical, 1 High, 7 Medium, 2 Low. Key exact defects: 3 Badge token pairs failing dark contrast; 1 unmapped `tracking-title` utility (2 usages); 1 unmapped `--spacing` scale (≈854 raw numeric utilities); 1 incomplete OS dark fallback; 3 hardcoded CSS motion durations + 15 auth-landing transitions; 86 custom focus-outline utilities across 28 files | See §4 and §6 |
| **Other design inconsistencies** | **19 findings** outside the token category: shared component usage 10 (DS-01, DS-03, DS-05, DS-06, DS-07, DS-08, DS-09, DS-10, DS-11, DS-12), page-level 3 (DS-20, DS-21, DS-22), duplication 2 (DS-23, DS-24), misc 4 (DS-27, DS-28, DS-29, DS-30) | Findings list §6 |
| Raw `role="alert"` paragraphs | 26 across 20 files (including 2 in shared `ErrorState`/`MermaidDiagram`, 4 auth landing `dhl-alert`, and 20 feature inline alerts) | Regex scan |

### 7.3 Findings by severity

| Severity | Count | Finding IDs |
|---|---:|---|
| Critical | **3** | DS-01, DS-02, DS-03 |
| High | **6** | DS-04, DS-05, DS-06, DS-07, DS-08, DS-09 |
| Medium | **15** | DS-10, DS-11, DS-12, DS-13, DS-14, DS-15, DS-16, DS-17, DS-18, DS-19, DS-20, DS-21, DS-22, DS-23, DS-24 |
| Low | **6** | DS-25, DS-26, DS-27, DS-28, DS-29, DS-30 |
| **Total** | **30** | — |

### 7.4 Findings by category

| Category | Count | Finding IDs |
|---|---:|---|
| Shared component usage / variants | 10 | DS-01, DS-03, DS-05, DS-06, DS-07, DS-08, DS-09, DS-10, DS-11, DS-12 |
| CSS & design tokens | 11 | DS-02, DS-04, DS-13, DS-14, DS-15, DS-16, DS-17, DS-18, DS-19, DS-25, DS-26 |
| Page-level consistency | 3 | DS-20, DS-21, DS-22 |
| Duplication / dead code | 2 | DS-23, DS-24 |
| Misc / docs / inline style | 4 | DS-27, DS-28, DS-29, DS-30 |

---

## 8. Prioritised remediation plan

### 8.1 Guiding rules (from the brief)

- Do not introduce new dependencies or libraries.
- Do not create alternative implementations of existing shared components.
- Do not introduce new design tokens unless a genuine gap is identified.
- Do not change the CSS architecture; continue using Tailwind + the existing token CSS files + named utilities.
- Preserve existing functionality and behaviour.

### 8.2 Dependency graph

```mermaid
flowchart TD
    A[Phase 0: token mappings and Badge contrast fix] --> B[Phase 1: extend shared components]
    B --> C[Phase 2: Artifact Studio migration]
    B --> D[Phase 3: Project documents migration]
    B --> E[Phase 4: Context and discovery controls]
    C --> F[Phase 5: delete lib/ui-class-names and duplicate helpers]
    D --> F
    E --> G[Phase 6: page consistency and cleanup]
    F --> G
    H[Product decision on auth landing] --> I[Phase 7: Auth landing consolidation]
    I --> G
    A --> J[Phase 8: verification and regression]
    B --> J
    C --> J
    D --> J
    E --> J
    G --> J
```

### 8.3 Phase 0 — Token foundation (do first; low effort, highest leverage)

| Order | Finding | Change | Files | Acceptance criteria |
|---|---|---|---|---|
| 0.1 | DS-04 | Fix badge foreground mappings to semantic status tokens | `frontend/app/globals.css:68,70,72` | Dark-mode Badge success/warning/error computed contrast ≥ 4.5:1; add pairs to contrast-check |
| 0.2 | DS-02 | Add `--spacing: var(--space-1);` to `@theme inline` | `frontend/app/globals.css` | Generated spacing utilities resolve to `var(--space-1) * n`; visual regression snapshot identical at 4px grid |
| 0.3 | DS-14 | Map `--tracking-title`/`--tracking-display`/`--tracking-eyebrow` to Tailwind tracking utilities (or a named utility) | `frontend/app/globals.css:13-141` | `tracking-title` computed `letter-spacing` is `-0.015em` on DashboardHeading and StyleGuide h2 |
| 0.4 | DS-25 | Map `--radius-pill` (and optionally 2xl/3xl) and update `GlassPanel` radius map | `globals.css`, `GlassPanel.tsx:26-30` | `GlassPanel` uses named aliases; no grep hits for `rounded-[var(--radius-` in `components/ui` |
| 0.5 | DS-19 | Complete OS dark fallback to mirror explicit dark block | `frontend/app/styles/tokens-v2.css:338-388` | With JS disabled + `prefers-color-scheme: dark`, brand/glass/data/elevation tokens match explicit dark values |
| 0.6 | DS-15 | Replace hardcoded durations in `globals.css:121`, `effects.css:179`, `motion.css:73` with motion tokens; add utility for interactive transitions if needed | 3 CSS files | No literal `1.6s`/`6s` in component CSS; reduced-motion still works |

**Risk:** 0.1 changes visible colours (fixes contrast); 0.2 changes all Tailwind spacing classes technically but should be visually identical (Tailwind default is 0.25rem = 4px). Verify with visual snapshots and both themes.

### 8.4 Phase 1 — Extend shared components (must precede migrations)

| Order | Finding | Change | Files | Acceptance criteria |
|---|---|---|---|---|
| 1.1 | DS-10 | Add `Badge` props: `size?: "sm" \| "md"`, `shape?: "chip" \| "pill"`, optional `dot?: boolean`; keep existing tones | `frontend/components/ui/Badge.tsx` | Existing `<Badge tone>` output unchanged by default; style guide showcases all combinations; 24 override call sites can be simplified |
| 1.2 | DS-11 | Use `Button variant="subtle" size="icon"` in `Modal` close and document it; add `pointer-coarse:size-11` consistency | `Modal.tsx:84-91`, docs | Style guide includes icon button; raw duplicate icon button classes reduced |
| 1.3 | DS-08 | Add `Card` variant/elevation prop if flat cards are required; document in v2 | `frontend/components/ui/Card.tsx` | No feature needs hand-written card classes |
| 1.4 | DS-05 | Add `Modal` `size?: "sm" \| "md" \| "lg"` prop if needed for artifact dialogs | `frontend/components/ui/Modal.tsx` | Clarify/Generate dialogs can use Modal without custom radius |
| 1.5 | §3.5 | Create `Tabs` / `SegmentedControl` from v1 Nav Aids/Tab tokens; create `Table` (from v1 Table tokens); create `Drawer`/`SidePanel` (glass-3/elevation-3) for CheckpointReviewPanel; create `Checkbox`/`Radio`/`Switch` from v1 Control tokens only if these controls remain in product; create `Tooltip` only if info hints need real tooltip behaviour | `frontend/components/ui/` | New components documented in `design-system-v2.md` and demonstrated in `/styleguide`; no duplicated toggle strings remain |

Do not add these until the product confirms the need: UI suffers from over-proliferation otherwise. For example, `Tabs` can be a single component with `variant="underline" | "segmented"`.

### 8.5 Phase 2 — Artifact Studio migration (Critical; highest visible payoff)

| Order | Finding | Work | Files | Acceptance criteria |
|---|---|---|---|---|
| 2.1 | DS-05 | Replace both native dialogs with `Modal` + `Button` + `FormField`/`Textarea` | `ClarifyDialog.tsx`, `GenerateConfirmDialog.tsx` | No `<dialog>` in `features/artifact-studio`; dialogs use `glass-3`/`rounded-modal`; Esc/backdrop/dismissible behaviour preserved |
| 2.2 | DS-01 | Replace `buttonClass` with `<Button>`; `badgeClass` with `<Badge tone>`; `cardClass` with `<Card>`/`SectionCard` | all 13 studio components + `section-status.ts` | `grep` for `lib/ui-class-names` in artifact-studio returns 0 |
| 2.3 | DS-01 | Replace local `fieldClass` + raw `<input>/<select>/<textarea>` with `FormField` + `Input`/`Select`/`Textarea` | `DraftConfigForm.tsx`, `DraftSectionContent.tsx`, `ClarifyDialog.tsx`, `DraftExportBar.tsx`, `ArtifactTypePicker.tsx` (radio → future Radio; currently native is acceptable if no component) | No raw text/select/textarea in artifact-studio except native radio/checkbox/file inputs (documented gap) |
| 2.4 | DS-13/DS-17 | Replace arbitrary `text-(length:--font-size-*)`, `text-(--color-*)`, `gap-(--space-*)` with theme aliases; replace over-long padding overrides with Button/Badge size props | all studio components | No arbitrary `-(--` utilities remain in artifact-studio |
| 2.5 | DS-11 | Replace icon-only buttons with `Button size="icon"` | `GenerateConfirmDialog.tsx:62`, `DraftSectionNav`, etc. | Consistency with Modal close |

### 8.6 Phase 3 — Project documents migration (High)

| Order | Finding | Work | Files | Acceptance criteria |
|---|---|---|---|---|
| 3.1 | DS-06 | Replace `buttonClass.*` with `Button`, `cardClass` with `Card`, `badgeClass` with `Badge`, raw textarea with `Textarea`, raw alerts with `Alert` | `ProjectDocumentView.tsx`, `ProjectDocumentSidebar.tsx`, `ProjectDocumentEditor.tsx`, `utils/status.ts` | 3 files import shared UI; no `buttonClass`/`cardClass` |
| 3.2 | DS-20 | Extract shared `Breadcrumb` and document header used by `ProjectDocumentView` and `DraftEditorView` | new `components/ui/Breadcrumb.tsx` or feature-shared component | Both pages render the same component with same tokens/type scale |
| 3.3 | DS-25/DS-13 | Replace arbitrary classes with theme aliases | project-documents | No arbitrary `-(--` utilities |

### 8.7 Phase 4 — Remaining feature bypasses (Medium/High)

| Order | Finding | Work | Files | Acceptance criteria |
|---|---|---|---|---|
| 4.1 | DS-09 | Replace custom `CheckpointReviewPanel` overlay with shared `Drawer`/`SidePanel` (or Modal side variant); use `Button size="icon"` for close; replace `shadow-xl` with elevation token | `CheckpointReviewPanel.tsx` | Esc, focus, backdrop, scroll behaviour preserved; no `shadow-xl` |
| 4.2 | DS-12 | Replace `ContextFilters` raw select with `Select`; `ProcessingBadge` with `Badge`; icon buttons with `Button size="icon"`; use new `SegmentedControl` | `ContextFilters.tsx`, `ProcessingIndicator.tsx`, `ContextLibrary.tsx`, `NoteRow.tsx` | No raw `<select>` in context; no duplicate badge markup |
| 4.3 | DS-11 | Replace `UserDiscoveryChecklist` raw icon button (size-8) with `Button size="icon"`; use `ConfirmDialog` for approve-all | `UserDiscoveryChecklist.tsx`, new `ConfirmDialog` | Touch target 44px on touch; no `window.confirm` |
| 4.4 | DS-28 | Create shared `ConfirmDialog` on `Modal`; replace `window.confirm` in `UserDiscoveryChecklist.tsx:69` and `ProjectDocumentView.tsx:58` | 2 files + new component | No `window.confirm` in frontend |
| 4.5 | DS-29 | Replace hand-written eyebrows with `EyebrowLabel`/`.eyebrow` | `AuthHeading.tsx`, `AuthDivider.tsx`, `AuthBrandPanel.tsx`, `CheckpointReviewPanel.tsx`, `ProposedAnswersDialog.tsx` | Consistent `--tracking-eyebrow` |

### 8.8 Phase 5 — Remove duplicate class API and duplicate components

| Order | Finding | Work | Files | Acceptance criteria |
|---|---|---|---|---|
| 5.1 | DS-07 | Delete `frontend/lib/ui-class-names.ts` after all imports are migrated | — | `grep` returns 0 references |
| 5.2 | DS-24 | Update `ArtifactsCard.tsx:3` to `@/components/ui/YetToBeDone`; delete `features/project-overview/components/YetToBeDone.tsx`; remove or wire unreferenced `UserDiscoveryReviewModal`, `PillarChecklist`, `PillarContextLibrary`, `ChecklistCard`, `QuestionCard`, `ReviewLink`, `ArtifactItem` | listed paths | No unreferenced UI components; no duplicate `YetToBeDone` |
| 5.3 | DS-23 | Consolidate `UserDiscoveryChecklist`/`ChecklistCard`/`PillarChecklist` into one checklist; replace 7 segmented controls with shared `SegmentedControl`; unify shimmer; unify eyebrows | feature files | One checklist implementation; one segmented control |

### 8.9 Phase 6 — Auth landing consolidation (Critical, requires product decision)

| Order | Finding | Work | Files | Acceptance criteria |
|---|---|---|---|---|
| 6.1 | DS-03 | Product/design decision: keep landing visual (tokenise) or replace with `AuthShell` + `LoginForm`/`SignUpForm` | `app/(landing)/*`, `features/auth/components/landing/*`, `features/auth/styles/auth-landing.css` | Decision recorded in `design-system-v2.md` |
| 6.2a | DS-03 | If keep: map 41 `--dhl-c-*` colours to semantic tokens, replace inputs/buttons/alert/eyebrow/hint with shared components, remove duplicate font imports | landing files + CSS | `auth-landing.css` uses only semantic tokens for form/chrome; only illustration-specific hex values remain, documented; no raw input/button in `LandingSignInPanel`/`LandingSignUpPanel` |
| 6.2b | DS-03 | If replace: point routes to `AuthShell` + existing forms, delete landing files/CSS, remove unused legacy forms if superseded | routes + files | `/login`, `/signup`, `/welcome` share one visual language with `/forgot-password`/`/reset-password`; dead files removed |
| 6.3 | DS-03/DS-27 | Move `WorkspaceIllustration` inline heights to CSS; align motion with tokens | `WorkspaceIllustration.tsx`, `auth-landing.css` | No static inline styles in TSX |

### 8.10 Phase 7 — Page consistency and cleanup

| Order | Finding | Work | Files | Acceptance criteria |
|---|---|---|---|---|
| 7.1 | DS-20 | Create `PageHeader` + shared project subnav layout; standardise sticky chrome glass tier; unify auth flow visual language; unify breadcrumbs | layouts, subnavs, page components | All top-level pages share heading scale/chrome; no duplicated subnav grid markup |
| 7.2 | DS-21 | Standardise loading/error patterns (Skeleton for pages, Spinner/PageLoading for sections, ErrorState for routes, Alert/FormField for forms); remove plain text loading and ad hoc error paragraphs | listed files | No plain-text loading states; raw role=alert reduced to justified cases |
| 7.3 | DS-22 | Align Input/Select/Textarea type size and heights; optionally add `size` prop; remove custom field classes | `Input.tsx`, `Select.tsx`, `Textarea.tsx`, feature forms | Same control family looks identical; forms across app consistent |
| 7.4 | DS-26 | Apply `.tabular` to all data numerals | components/pages | Visual check; no jitter in ProgressRing/Badge counts |
| 7.5 | DS-30 | Update docs and Button comment; use Button in Modal | docs, `Button.tsx`, `Modal.tsx` | Docs match implementation |

### 8.11 Phase 8 — Verification and guardrails

1. **Visual regression:** screenshot every route in light and dark (including auth landing, error/loading boundaries, modals/drawers, focus states) before/after Phases 0–7. Pay special attention to Badge dark colours and global spacing change.
2. **Token guard:** add a lint/script check that fails if:
   - raw hex/rgb literals appear in `frontend/**/*.tsx` (allow-list: `app/layout.tsx` themeColor, `ShaderSurface` fallback, third-party logo hex);
   - `text-(length:--font-size-*`/`text-(--color-`/`gap-(--space-` appear in product code outside the style guide;
   - `lib/ui-class-names.ts` re-appears;
   - raw `<button>`, `<input>` (non-file/checkbox/radio), `<select>`, `<textarea>`, `<dialog>` appear in feature components without an approved gap;
   - `window.confirm` appears in frontend.
3. **Contrast check:** extend `design-v2/contrast-check.mjs` / `contrast-report.md` to include Badge tokens and dark-theme glass combinations after DS-04/DS-19.
4. **Keyboard and reduced-motion:** verify all interactive controls have visible `--focus-ring-color` focus, modals trap focus, Esc works, touch targets ≥44px on coarse pointers, animations respect `prefers-reduced-motion`, forced colors and reduced transparency.
5. **Theme:** verify explicit `data-theme="light"`, `data-theme="dark"`, system preference and no-JS fallback for tokens listed in DS-19.
6. **Build/lint/tests:** run the existing frontend lint/build and the `frontend/tests/theme.test.mts` test (theme behaviour) after every phase.

### 8.12 Recommended implementation sequence (summary)

1. **Immediate (hours):** DS-04 badge token fix; DS-02 `--spacing`; DS-14 `tracking-title`; DS-25 pill radius; DS-19 OS fallback completion; DS-15 CSS motion literals.
2. **Next (1–2 sprints):** DS-10 Badge API; DS-11 icon button; DS-08 Card variant; DS-05 Modal size; create `SegmentedControl`/`Tabs`, `Table`, `Drawer`, optional `ConfirmDialog`.
3. **Then:** DS-01/DS-05 Artifact Studio migration → DS-06 Project documents → delete `lib/ui-class-names.ts` (DS-07) → DS-12 Context/DS-09 Drawer → DS-23/DS-24 consolidation.
4. **Then:** DS-20/21/22 page consistency; DS-13/17/18 token/arbitrary cleanup; DS-26/27/28/29/30 polish.
5. **Last (requires product decision):** DS-03 auth landing consolidation.
6. **Throughout:** Phase 8 verification and guardrails.

---

## Appendix A — Quick reference: shared component usage rules for the remediation team

- Use `Button` (`variant`: `primary`, `secondary`, `outline`, `subtle`, `brand`, `link`, `glass`; `size`: `xs`, `sm`, `md`, `lg`, `icon`; `loading`, `fullWidth`) for all actions. Use `<Link className={buttonStyles({ variant, size })}>` only for navigation styled as a button.
- Use `Button size="icon" variant="subtle"` for icon-only buttons and add `aria-label`.
- Use `Input`, `PasswordInput`, `Textarea`, `Select`, `FormField` for every form control. Do not hand-write `fieldClass`.
- Use `Badge` tones (`brand`, `neutral`, `success`, `warning`, `error`, `violet`, `signal`) for all status pills; request/extend `size`/`shape`/`dot` props instead of overriding geometry.
- Use `Card` (with `SectionCard` for title/action headers) for surfaces; use `GlassPanel` only for chrome/overlays above atmosphere and respect the two-blur-layer limit.
- Use `Modal` for dialogs; use `Alert` for form/page messages; `FormField`'s `error` for field errors; `Skeleton`/`Spinner`/`FullPageLoader` for loading; `ErrorState`/`EmptyState` for page-level states.
- Use semantic tokens only: `text-fg`, `text-fg-muted`, `bg-surface`, `border-border-subtle`, `text-error`, `bg-success-subtle`, etc. Never raw hex/rgb or primitive token names in UI.
- Use type aliases (`text-caption`, `text-body-medium`, `text-title-small`, `text-heading-4`, …), `rounded-control`/`rounded-card`/`rounded-panel`/`rounded-modal`, and token-mapped spacing utilities. Add `.tabular` to data numerals.
- Use motion utilities/tokens (`--motion-duration-*`, `--motion-ease-*`, `.motion-*`) and keep reduced-motion alternatives.
- Verify both light and dark themes, focus-visible, disabled, loading, error and empty states for every change.

## Appendix B — Files inspected

All files under `frontend/app`, `frontend/components`, `frontend/features`, `frontend/lib`, `frontend/types`, `frontend/hooks`, plus `design-v2/*` and `frontend/docs/*` as listed in the inventory. Paths in findings are repository-relative to `D:\Projects\XE Hubs\Code\DiscoveryHub`.
