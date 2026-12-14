# Discovery Hub · Design System v2 ("Signal Glass")

Developer guide for the v2 design foundation. Full spec: `design-system-v2.md`. Art
direction: `01c-art-direction.md`.

## Where things live

| What | Where |
|---|---|
| v1 tokens (primitives, legacy semantics) | `frontend/app/styles/tokens.css` |
| v2 tokens (values, glass, motion, atmosphere) | `frontend/app/styles/tokens-v2.css` |
| Glass / atmosphere / base utilities | `frontend/app/styles/effects.css` |
| Motion utilities | `frontend/app/styles/motion.css` |
| Tailwind theme mapping | `frontend/app/globals.css` (`@theme inline`) |
| Generated token mirror | `design-v2/tokens/tokens.json` |
| Living style guide | `/styleguide` (`frontend/app/styleguide/page.tsx`) |
| Contrast evidence | `design-v2/contrast-report.md` |

## Using tokens

Use Tailwind utilities that resolve to semantic tokens, or the CSS variables directly.

```tsx
<div className="bg-surface text-fg border border-border-subtle rounded-card">
  <p className="text-body-medium text-fg-muted">Secondary text</p>
  <span className="tabular text-caption">1,204</span>
</div>
```

Never hardcode hex/rgb, shadows, radii or durations. If a value is missing, use the nearest
token and document the gap in `found-issues.md`.

## Themes

- Three settings: `light`, `dark`, `system` (`components/theme/ThemeToggle.tsx`).
- Persisted under `discovery-hub-theme`; applied by the inline script in `app/layout.tsx`
  before first paint (no flash).
- Use `useTheme()` from `components/theme/ThemeProvider.tsx` in client components.
- CSS: `:root[data-theme="dark"]` for explicit dark, plus a `prefers-color-scheme` fallback.
- Design both themes. There is no "dark mode later".

## Glass tiers

Use `GlassPanel` (or `.glass-*`):

| Tier | Use |
|---|---|
| 0 | page wash / atmosphere only |
| 1 | cards, header chrome |
| 2 | raised cards, popovers |
| 3 | modals, overlays |
| inset | inputs, wells, segmented tracks |

Rules: max two blur layers, never body text on a raw shader, never glass between two pieces of
text. Under `prefers-reduced-transparency`, no backdrop-filter and forced-colors the tiers
collapse to opaque surfaces automatically.

## Motion

Tokens are `--motion-*`; classes are in `app/styles/motion.css`
(`motion-rise-in`, `motion-scale-in`, `motion-fade-in`, `motion-slide-in`, `motion-stagger`,
`pressable`, `liftable`, `skeleton-shimmer`). Keep interface motion 80–320ms. Respect
`prefers-reduced-motion` (already handled globally). No animation library is installed.

## Atmosphere and shader

```tsx
<AuroraBackground />            // CSS-only (Tier 2)
<AuroraBackground shader />     // + WebGL2 aurora when supported (Tier 1)
```

`ShaderSurface` is decorative (`aria-hidden`), pauses when hidden or off-screen, clamps DPR,
handles context loss and respects reduced motion. Tiers: 1 = full shader; 2 = CSS gradients +
grain; 3 = flat opaque surfaces (no backdrop-filter / reduced transparency / forced colors).
The app stays usable at every tier.

## Signature components

- `SignalMark` — the four-point discovery light (AI, progress, success). Use `glow` only for
  active or completed states.
- `AIGlow` — wraps a generating region; static under reduced motion.
- `FloatingObjects` — original SVG illustration kit for hero/empty states.
- `EyebrowLabel` — tracked uppercase label.

## Adding a component

1. Check `components/ui` for an existing component; extend it with a variant instead of
   copying.
2. Use semantic tokens only; include default/hover/focus-visible/active/disabled/loading/error.
3. Design both themes; check glass legibility (contrast report script).
4. Keep the file focused; move logic to hooks/utilities.
5. Add it to `/styleguide` if it is a shared primitive.

## Commands

```powershell
cd frontend
npm run dev        # app + /styleguide
npm run build      # type-check + production build
npm run lint       # eslint
npm test           # node:test unit tests

# from the repo root
node design-v2/tokens/export-tokens.mjs   # regenerate tokens.json from the CSS
node design-v2/contrast-check.mjs         # regenerate contrast-report.md
```
