# 00 · Recon

Phase 0 of the Discovery Hub design-v2 brief. This document is the verified inventory of the
application as it exists on branch `feature/ui-updates-option-1` (commit `58e5dab`).

## Inputs and assumptions

- The **Review Document**, the UX glossary PDF and the `c5i-design-system.md` file named in the
  brief were **not attached to this session**. Per the brief's working rules, the code is the
  source of truth, so this recon was built directly from the application source.
- The current design system is `frontend/docs/design-system.md` (v1), mirrored in
  `frontend/app/styles/tokens.css`. It is treated as the v1 baseline.
- The attached screenshot (C5i "Discover and Build" sign-in) is used as **direction only**.

## 1. Stack

| Area | What is actually in the repo | Notes |
|---|---|---|
| Framework | Next.js `16.4.5` (App Router) | `frontend/app` |
| UI runtime | React `19.3.0` | Server Components by default, `"use client"` where interactive |
| Styling | Tailwind CSS `v4` via `@tailwindcss/turbopack` | `@import "tailwindcss"` + `@theme inline` mapping in `app/globals.css` |
| Design tokens | CSS custom properties in `app/styles/tokens.css` | Semantic C5i tokens, light + dark blocks |
| Component library | In-house `components/ui/*` | No shadcn, Radix, Headless UI or daisyUI installed |
| Primitives | Native HTML + a native `<dialog>` based `Modal` | No accessible primitive dependency exists |
| State | React state/hooks + server components | No Redux/Zustand/React Query |
| Data layer | `lib/api/client.ts`, feature services | fetch-based |
| Markdown/diagrams | `mermaid` `12.4.1` | `components/markdown/MermaidDiagram.tsx` |
| Fonts | `@fontsource-variable/manrope`, `@fontsource-variable/dm-sans` | Only imported by the auth landing; `Degular` from the design system is **not** shipped anywhere |
| Icons | In-house SVG set | `components/icons/index.tsx` |
| Lint | ESLint 9 + `eslint-config-next` | `npm run lint` |
| Type check | TypeScript 5 (`tsc --noEmit` via `next build`) | strict project settings |
| Tests | **None for the frontend** | No Jest/Vitest/Playwright setup exists |
| Build | `next build` | `npm run build` |

**Decision:** do not swap frameworks or add a component library. Keep Tailwind v4 and the
in-house component set, and extend them through the token layer.

## 2. Routes, layouts and surfaces

### App shell layouts

| Layout | Path | Visual role |
|---|---|---|
| Root layout | `app/layout.tsx` | `<html>`/`<body>` only. No theme attribute, no theme script, no font setup. |
| Main layout (auth'd) | `app/(app)/(main)/layout.tsx` | `AppHeader` + centred `max-w-5xl` content |
| Project layout | `app/(app)/(project)/projects/[projectId]/layout.tsx` | Project sub-navigation |
| Focus layout | `app/(app)/(focus)/projects/[projectId]/layout.tsx` | Distraction-free pillar discovery |
| Auth layout | `app/(auth)/layout.tsx` | Sign-up / forgot / reset shell |
| Landing layout | `app/(landing)/…` | `/login`, `/signup`, `/welcome` use the custom `dhl-*` landing |

### Pages

- `/login`, `/signup`, `/welcome` (auth landing), `/forgot-password`, `/reset-password`
- `/dashboard`
- `/projects/[projectId]` → `/overview`, `/discovery`, `/data-model`, `/solution-architecture`,
  `/studio`, `/studio/[artifact]`
- `/projects/[projectId]/discovery/[pillar]` (focus mode: data, tech, user discovery)
- `/mom-assistant`

### States that exist today

- Loading: `dashboard/loading.tsx`, `overview/loading.tsx`, `FullPageLoader`, `Skeleton`, `Spinner`
- Error: `dashboard/error.tsx`, `overview/error.tsx`, `ErrorState`
- Empty: `EmptyState`, `YetToBeDone`
- Modals: native `<dialog>` (`Modal`), `ClarifyDialog`, `GenerateConfirmDialog`, `AddNoteDialog`,
  `NoteDetailDialog`, `ProposedAnswersDialog`, `UserDiscoveryReviewModal`, `ProjectFormModal`
- Feedback: `Alert`, inline form errors, `ProcessingIndicator`, `ProgressBar`, `ProgressRing`
- Streams/artifacts: `ArtifactStudioView`, draft editor, export bar, markdown preview + Mermaid

## 3. Component inventory (current)

`components/ui`: Alert, Avatar, Badge, Button, Card, ExpandableContent, FormField, Input, Modal,
PasswordInput, ProgressBar, ProgressRing, SectionCard, Select, Skeleton, Spinner, Textarea,
YetToBeDone.

`components/feedback`: EmptyState, ErrorState, FullPageLoader.
`components/layout`: AppHeader. `components/brand`: Logo. `components/markdown`: MermaidDiagram.

Feature areas (each with its own components): artifact-studio, auth (incl. the `dhl-*` landing
design), context, dashboard, discovery, mom-assistant, pillar-discovery, project-documents,
project-overview, projects, project-shell, user-discovery.

**Duplication found:** `YetToBeDone` exists twice (`components/ui/YetToBeDone.tsx` and
`features/project-overview/components/YetToBeDone.tsx`). Several feature components re-implement
card/badge/status patterns instead of composing `ui/Card` and `ui/Badge`.

## 4. Hard-coded visual values

A hex-value scan of the frontend (`*.tsx, *.ts, *.css`) returns only three files:

| File | Count | Assessment |
|---|---|---|
| `app/styles/tokens.css` | 130 | Correct: primitives live here. |
| `features/auth/styles/auth-landing.css` | 42 | **Orphans.** A private `--dhl-c-*` palette for the landing illustration. Commented as "not design-system tokens yet". |
| `features/auth/components/landing/LandingSignInPanel.tsx` | 4 | Microsoft logo brand colours. Legitimate brand asset colours. |

No stray hex values elsewhere: the rest of the app is commendably token-driven. The remaining
off-system values are the `9999px` pill radii and the landing's custom animation timings.

## 5. Theming status today

- Token layer supports `:root[data-theme="dark"]` **and** `prefers-color-scheme: dark`.
- **Nothing ever sets `data-theme`**: no theme provider, no toggle, no persistence, no
  pre-hydration script. Dark mode is therefore only reachable through the OS setting.
- No `color-scheme`, no `theme-color` meta, no `View Transitions`.
- The auth landing (`dhl-*`, 1 578 lines) is **light-only**; it uses its own fixed palette and
  ignores the theme entirely.
- `Background/Default/Inverse` is white in both themes and `Border/Default/Subtle` is `#f6f6f6`
  in both themes (flagged in the v1 doc as suspicious).
- Charts/Mermaid: Mermaid renders with its own theme; no dark-mode wiring.
- Exported documents: generated server-side; no theme coupling.
- `prefers-reduced-motion`, `prefers-contrast`, `forced-colors` and `prefers-reduced-transparency`
  are not handled anywhere.
- Focus rings exist in some components (`focus-visible:outline-*`) but are inconsistent.

## 6. Other verified weaknesses (baseline checklist)

1. No theme control for the user; dark mode is unmaintained and untested.
2. No motion system: a single `context-shimmer` keyframe, plus landing-specific animations.
3. No glass/atmosphere layer, no shader, no 3D/illustration system beyond the landing SVG.
4. Typography is inconsistent: design system says Degular/Segoe UI; the app actually renders
   Manrope/DM Sans on the landing and the system stack everywhere else.
5. Component variants are limited (Button has no size beyond sm/md, no icon-only variant;
   Inputs have no shared invalid/focus-within treatment).
6. No frontend test infrastructure (no unit, visual or accessibility tests).
7. Modals use the native `<dialog>` (good for focus trapping) but have no enter/exit motion and
   a plain backdrop.
8. `Modal` renders nothing until `open`, and the backdrop has no blur.
9. Dashboard/project cards are flat surfaces with no elevation or interaction feedback.

## 7. Baseline build

`npm run build` was executed on the untouched branch before any change. Result recorded in
`design-v2/00-recon-build.log`.

## 8. Verified against the Review Document

Not possible: the Review Document was not provided. This section will be completed if it is
supplied. Everything above was verified directly against the source.
