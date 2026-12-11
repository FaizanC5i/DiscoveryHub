# Journey → design map

For every significant journey issue found in recon, this is how v2 addresses it. Statuses:
**addressed** (solved in the interface layer), **improved** (materially better, follow-up
remains), **deferred** (needs product/behaviour work or was out of reach in this pass).

| # | Journey / friction | v2 response | Status |
|---|---|---|---|
| 1 | No theme choice; dark mode untested and unreachable | `ThemeProvider` (light/dark/system), persisted preference, pre-hydration script (no flash), `ThemeToggle` in the app header and style guide, dark landing atmosphere, `color-scheme` + `theme-color` | addressed |
| 2 | Inconsistent typography (Degular never shipped; Segoe UI Windows-only) | Manrope (display) + DM Sans (body) loaded globally; tracking tokens; tabular numerals for data | addressed |
| 3 | Inconsistent focus rings | One focus recipe: 2px ring at `--focus-ring-color`, 2px offset, applied globally and in all primitives | addressed |
| 4 | Weak "generating" feedback in overview cards | `AIGlow` + `SignalMark` + token shimmer in `GeneratingPlaceholder`; `SignalMark` success semantics documented | improved |
| 5 | No reduced-motion / reduced-transparency / forced-colors support | Motion tokens + full `prefers-reduced-motion` alternatives; Tier 3 flat surfaces; forced-colors overrides | addressed |
| 6 | Status colours failed text contrast (v1 values) | Re-tuned status ramps for both themes; contrast report has 0 failing pairs | addressed |
| 7 | Modal-heavy capture flows | Modal is now glass-3 with a blurred backdrop and scale-in; native `<dialog>` focus trapping kept | improved |
| 8 | Form feedback and invalid states were inconsistent | Input/Textarea/Select share invalid + focus-visible treatment; `Alert` gained tones and correct roles | improved |
| 9 | Stage progress is unclear | The Signal is defined as the stage-progress motif and documented, but it is not yet wired into the discovery progress components | deferred |
10 | Long, dense screens have no visual hierarchy relief | Glass is rationed (solid surfaces for data), elevation scale, hairline borders, atmosphere only at edges | improved |
| 11 | No frontend tests | `npm test` (node:test) covers theme resolution and preference validation | improved |
| 12 | Duplicate components (e.g. `YetToBeDone` twice) | Not consolidated in this pass; recorded in `found-issues.md` | deferred |
| 13 | Document generation has no visible AI state in the studio | `AIGlow` is available and used in overview; the artifact studio's generating state is not yet migrated | deferred |
| 14 | Landing is light-only and visually disconnected from the app | Dark atmosphere added; fonts and Signal direction shared with the app | improved |
| 15 | Performance of effects is unknown | Effects are CSS-first, the shader is optional and paused when hidden, DPR clamped; no throttle measurement was possible here | deferred |

## Not addressed and why

- **Behavioural/product changes** (information architecture, flow consolidation, copy):
  outside the brief's scope guardrail.
- **Full per-screen migration and measurement**: time/tooling limits of this session; the
  token layer restyles the whole app, but each screen still needs an individual visual audit.
- **3D/glTF pipeline**: no 3D dependency or renderer in the repo; the allowed SVG/CSS kit is
  delivered instead.
