# C5i Design System · v2 "Signal Glass"

The v2 of the C5i design system for Discovery Hub, built on the v1
(`frontend/docs/design-system.md`). v1 names are preserved: v2 changes values and adds a
surface, motion, atmosphere and focus layer. Runtime source: `frontend/app/styles/tokens.css`
(v1) + `frontend/app/styles/tokens-v2.css` (v2).

Art direction: **Signal Glass** — a calm, precision instrument made of edge-lit glass, where a
single Signal light marks everything discovered or generated (§1).

---

## 1. Foundations

### 1.1 Color

**Brand (carried from v1):** C5i violet, `--color-brand-50 … 950`.

**Signal (new):** a cool teal, `--color-signal-50 … 950`. Functional only: AI and generating
states, data visualisation, progress and success. It is never used as a second brand colour.

**Ink (new):** a violet-tinted neutral ramp, `--color-ink-0 … 1000`. It replaces the flat grey
neutral for all v2 surfaces and text. The v1 neutral ramp is kept for legacy component tokens.

**Semantic tokens** (light / dark) are the only tokens used by UI code:

| Role | Light | Dark |
|---|---|---|
| Background/Default/Primary | `#fdfcff` | `#17121f` |
| Background/Default/Secondary | `#f8f6fc` | `#0a0710` |
| Text/Default/Primary | `#17121f` | `#f4f1fa` |
| Text/Default/Secondary | `#3f384b` | `#d4cde2` |
| Text/Default/Subtle | `#554d63` | `#a9a1bb` |
| Primary/Default | `#5b0bc4` | `#a07dff` |
| Signal/Default | `#0a6b67` | `#6fe3da` |
| Status/Success | `#067647` | `#6ee7a0` |
| Status/Warning | `#b45309` | `#ffd27a` |
| Status/Error | `#b42318` | `#ff9b95` |

Status colours were darkened in light mode and lightened in dark mode to meet AA as text; the
v1 values did not.

**Data visualisation:** `--color-data-1 … 6`, ordered violet → teal → amber → blue → magenta →
green. The order keeps adjacent series distinguishable for the common colour-vision
deficiencies (violet/teal/amber differ in both hue and luminance).

### 1.2 Light and dark are two atmospheres

- **Light:** warm porcelain (`ink-25` page), crisp white surfaces, violet-tinted ambient
  shadows, bright bevels, pastel aurora.
- **Dark:** deep ink-violet (`ink-1000` page), smoked glass, rim-light and glow instead of drop
  shadows, luminous brand ramps, darker aurora with a teal counterpoint.
- **Settings:** light / dark / system, persisted in `localStorage` under
  `discovery-hub-theme`, with a pre-hydration inline script (no flash) and `color-scheme`
  plus `theme-color` kept in sync. `prefers-color-scheme` remains the no-JS fallback.
- **Coverage:** every page, layout, component and state. The auth landing was light-only and
  is re-lit in dark by an override block in `auth-landing.css`. Exported documents stay
  print-safe (see §6).

### 1.3 Glass tiers

Each tier has, per theme: background alpha, backdrop blur, saturation boost, border, inner
highlight, shadow/glow and grain. Use the `GlassPanel` component or the `.glass-*` utility.

| Tier | Use | Light blur | Dark blur |
|---|---|---|---|
| `glass-0` | page wash, atmosphere only | 0 | 0 |
| `glass-1` | cards, app chrome, header | 16px | 16px |
| `glass-2` | raised cards, popovers | 24px | 24px |
| `glass-3` | modals, overlays | 32px | 32px |
| `glass-inset` | inputs, wells, segmented tracks | 0 | 0 |

Rules: **never stack more than two blur layers**; never place body text directly on a shader;
never use glass to separate two pieces of text (only content from atmosphere).

### 1.4 Typography

- **Display:** Manrope Variable (headings, eyebrows, buttons).
- **Body/UI:** DM Sans Variable (body copy, labels, tables).
- Both are already dependencies (`@fontsource-variable/*`), loaded globally in the root layout.
  v1 specified Degular/Segoe UI, but Degular is not shipped anywhere in the repo and Segoe UI is
  not available outside Windows. Manrope/DM Sans are the closest available variable pairing and
  are documented as a deliberate deviation.
- The v1 type scale (Caption 12/16 → Heading-1 46/56) is preserved.
- Tracking: `--tracking-display: -0.03em`, `--tracking-title: -0.015em`,
  `--tracking-eyebrow: 0.14em`.
- Numerals: `.tabular` utility (`font-variant-numeric: tabular-nums lining-nums`) for all data.

### 1.5 Spacing, radius, elevation

- Spacing: the v1 4px grid is unchanged and is mapped into Tailwind via
  `@theme inline { --spacing: var(--space-1); }`.
- Radius: v1 `xs…xl` plus `--radius-2xl` (24px), `--radius-3xl` (32px) and `--radius-pill`.
  Tailwind aliases: `rounded-card` (12), `rounded-control` (8), `rounded-panel` (16),
  `rounded-modal` (24).
- Elevation: `--elevation-0 … 4`; light uses tinted shadows, dark uses rim-light + glow.

---

## 2. Component library

Every component is built from the v2 tokens and must be designed in both themes. The
in-house primitives follow shadcn/ui's composition discipline (single responsibility, variant
APIs, consistent states) and daisyUI's semantic naming, without reproducing either's look.

### Existing components re-specified in v2

| Component | v2 changes |
|---|---|
| `Button` | Added `xs`, `lg`, `icon` sizes and a `glass` variant; press-depression feedback; edge-light on primary; one focus-ring recipe. |
| `Input` / `Textarea` / `Select` | Consistent `focus-visible` ring, invalid state, disabled state; `Select` gained `invalid`. |
| `Card` | Now elevation-1; use `GlassPanel` when the card sits above atmosphere. |
| `Badge` | Added the `signal` tone, plus `size` (`sm` default, `md`), `shape` (`chip` default, `pill`) and `dot` for status dots. |
| `Alert` | Added `tone` (`error` default, `warning`, `success`, `info`) with correct roles. |
| `Modal` | glass-3 surface, blurred backdrop, scale-in entry; native `<dialog>` for focus trapping; `size` (`sm`, `md` default, `lg`). |
| `Skeleton` | Token-driven shimmer, disabled under reduced motion. |
| `AppHeader` | Glass-1 sticky chrome with the theme toggle. |

### New components

| Component | Purpose |
|---|---|
| `GlassPanel` | The named glass tiers with edge-light and grain options. |
| `AuroraBackground` | The Horizon field (edge aurora + optional shader + veil). |
| `ShaderSurface` | Dependency-free WebGL2 ambient shader with capability detection, pause-on-hidden, DPR clamp and context-loss handling. |
| `SignalMark` | The four-point Signal motif (SVG, currentColor). |
| `FloatingObjects` | Original layered glass-pane illustration kit with per-theme lighting. |
| `EyebrowLabel` | Tracked uppercase micro-label with optional rule. |
| `AIGlow` | The generating/thinking glow wrapper. |
| `ThemeToggle` | Segmented (settings) and icon (header) variants. |
| `Drawer` | Right-docked native `<dialog>` panel with `size` (`sm` 420px, `md` 520px default, `lg` 680px), elevated with `--elevation-3`. Used by the checkpoint review panel. |
| `SegmentedControl` | Mutually exclusive options on a shared track (filters, mode switches, tabs). Replaces hand-written segmented buttons. |
| `ConfirmDialog` | Confirmation dialog built on `Modal`, for actions that need an explicit yes/no. |
| `AgentActivity` | `InlineLoading` (spinner + label) and `AgentWorking` (Signal + label on the AI glow) for agent and section waits. |
| `PageHeader` | Standard page header: optional eyebrow, display title, description and trailing action. |
| `PageSubNav` / `BackLink` | Sticky glass-1 sub-navigation bar with a Back link and centred title, tabs or section switch. Used by project tabs, pillar discovery and document pages. |

### Theme mapping notes

- `@theme inline` in `app/globals.css` maps Tailwind's spacing multiplier to `--space-1`
  (`--spacing: var(--space-1)`), so numeric spacing utilities follow the 4px token grid.
- Tracking aliases: `tracking-brand` (`--tracking-display`), `tracking-heading`
  (`--tracking-title`), `tracking-label` (`--tracking-eyebrow`).
- Focus utilities use `outline-focus`, which resolves to `--focus-ring-color`.
- `PageSubNav` (sticky glass-1) is the shared chrome for nested pages; `ProjectSubNav` and `PillarSubNav` compose it.
- Standard content widths are `max-w-5xl` for standard pages, `max-w-6xl` for project pages, and full width for `(focus)` pillar/document pages.
- Badge tones map to the semantic `--color-status-*` tokens so both themes meet AA.

### Interaction states

Every interactive component specifies: default, hover, focus-visible, active, disabled,
loading, error, selected. Focus is always a 2px ring at `--focus-ring-color` with a 2px offset.
Touch targets are at least 44px on touch layouts (the `icon` button is 36px on pointer layouts
and is padded to 44px inside touch contexts).

---

## 3. Motion

See §4 of this document for the motion tokens. Summary:

- Personality: **weighted clarity** — calm, decisive, slightly springy.
- Interface motion 80–320ms; ambient motion 18s+.
- Tokens live in `tokens-v2.css` (`--motion-*`) and utilities in `app/styles/motion.css`.
- Every animation has a reduced-motion alternative.
- No component hardcodes a duration or easing.

---

## 4. Shader and atmosphere

- CSS-only Tier 2 atmosphere is always present (`.aurora-field`, grain via inline SVG
  turbulence).
- `ShaderSurface` adds an optional WebGL2 aurora (Tier 1) on top, with:
  one context per instance, half-resolution buffer, DPR clamp 1.5, pause when hidden or
  off-screen, reduced-motion static frame, theme-reactive uniforms, and context-loss handling.
- Tier 3 (no backdrop-filter, reduced transparency, forced colors) removes atmosphere and
  keeps flat, high-contrast surfaces.

## 5. 3D / illustration assets

`FloatingObjects` is an original SVG kit (glass panes, document plane, data chip, Signal) with
theme-aware fills. A procedural WebGL/glTF pipeline was **not** implemented in this session:
no 3D dependency exists in the repo and no Blender/headless renderer is available. The SVG kit
is the production fallback the brief allows ("layered SVG/CSS 3D transforms"). Documented in
`found-issues.md`.

---

## 6. Patterns

- **App shell:** glass-1 sticky header over the Horizon field; content on solid surfaces.
- **Page header:** eyebrow → display title → one-line description → primary action on the right.
- **Forms:** label above control, help text below, error in the control's own space, no layout
  shift on validation.
- **Data-dense screens:** solid surfaces; glass only for chrome. Hairline row borders, tabular
  numerals, hover row tint.
- **Discovery walkthrough:** stage progress uses the Signal as a progress motif; the active
  stage is the only one with the glow.
- **Document generation:** AIGlow around the live region + streaming text; completion replaces
  the glow with the Signal success mark.
- **Sign-in/marketing:** the atmosphere gets the largest share of the budget; the form is the
  most opaque surface on the page.
- **Print/export:** `@media print` forces white surfaces and ink text; no blur, shader or 3D.

## 7. Governance

- **Do:** use semantic tokens; design both themes; use the glass tier that matches hierarchy;
  prefer transform/opacity for motion; test reduced motion and forced colors.
- **Don't:** hardcode hex/rgb, stack two blur layers plus another, put body text on a raw
  shader, animate without a functional purpose, ship a one-theme component, use a third accent
  in one component.

Accessibility evidence: WCAG 2.2 AA verified programmatically for both themes (text, glass
composited over the worst-case background, status colours, data-viz series and focus rings).
