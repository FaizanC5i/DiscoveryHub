# Changelog · v1 → v2

## Kept

- The C5i brand violet primitives and the C5i logo usage.
- Every v1 semantic token **name** (`--color-bg-*`, `--color-text-*`, `--color-border-*`,
  `--color-icon-*`, `--color-primary-*`, `--color-status-*`), so no call site had to change.
- The 4px spacing grid, the v1 type scale, and the light/dark `data-theme` + media-query model.
- The in-house component architecture and the native `<dialog>` modal.

## Changed

| Area | v1 | v2 | Why |
|---|---|---|---|
| Neutral surfaces | flat grey (`#f6f6f6`…`#0c0c0c`) | violet-tinted ink ramp | Cohesion with the brand and softer dark mode |
| Brand action | `#5500ba` / hover `#6800e0` | `#5b0bc4` / hover `#6d16e6` | Slightly more luminous on the ink surfaces while keeping AA |
| Dark mode primary | `#8647ff` | `#a07dff` | Vibrant without vibrating against dark ink |
| Status colours | same in both themes | darkened (light) / lightened (dark) | AA text contrast |
| Text/Brand/Primary (light) | `#5500ba` | `#5200b3` | AA on subtle brand surfaces |
| Background/Default/Inverse | white in both themes | ink-900 (light) / ink-0 (dark) | It was flagged as suspicious in v1; inverse must invert |
| Border/Default/Subtle | `#f6f6f6` in both themes | ink-100 / ink-850 | Same issue; hairlines must follow the theme |
| Border/Default/Primary (dark) | `#444444` | `#6f6781` | 3:1 against the dark page |
| Typography | Degular / Segoe UI | Manrope / DM Sans | Degular is not shipped; Segoe UI is Windows-only |
| Primary button text | `Text/Default/Inverse` | new `--color-text-on-brand` (white) | Inverse text on a brand fill failed in dark mode |

## Added

- Signal hue ramp + semantic signal tokens; ink neutral ramp.
- Glass tiers (`glass-0/1/2/3/inset`) with per-theme blur, saturation, border, highlight,
  shadow and grain.
- Elevation 0–4 (shadow in light, rim-light/glow in dark).
- Atmosphere tokens, grain utility, aurora field.
- Motion duration/easing/stagger/distance/scale tokens and utilities.
- Focus-ring tokens.
- Data-visualisation palette.
- Radius `2xl`, `3xl`, `pill`; `rounded-panel`, `rounded-modal`.
- Components: `GlassPanel`, `AuroraBackground`, `ShaderSurface`, `SignalMark`,
  `FloatingObjects`, `EyebrowLabel`, `AIGlow`, `ThemeToggle`.
- Theme system: `ThemeProvider`, `lib/theme.ts`, pre-hydration script, persistence.
- `/styleguide` living style guide.
- `npm test` (node:test) with the theme unit tests.

## Removed / deprecated

- Nothing was deleted. The v1 neutral primitives remain for legacy component tokens.
- `Degular` and `Segoe UI` are no longer the primary/secondary families; the fallback stack
  still contains `Segoe UI` for Windows users.
- The landing's private palette is retained for the illustration but the shell, panel and form
  are re-lit from tokens in dark mode.

## Deliberate deviations from the brief

- No 3D/glTF asset pipeline: no 3D dependency or renderer exists in the repo. The allowed
  layered SVG/CSS kit was delivered instead.
- No live-browser inspiration research: external fetches failed or were denied.
- No before/after screenshot matrix: no capture tool was available in this session.
These are recorded in `found-issues.md`.
