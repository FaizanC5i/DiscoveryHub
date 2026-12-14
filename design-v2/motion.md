# Motion spec · "Weighted clarity"

Motion in v2 explains cause and effect, confirms actions, preserves spatial continuity and
guides attention. It never blocks an expert user. Tokens live in
`frontend/app/styles/tokens-v2.css`; utilities in `frontend/app/styles/motion.css`.

## 1. Personality

Calm, decisive, slightly springy. Interface motion is short (80–320ms) with a strong
fast-out/slow-in feel. Ambient motion is slow (18s+) and confined to backgrounds.

## 2. Tokens

| Token | Value | Use |
|---|---|---|
| `--motion-duration-instant` | 80ms | press feedback, checkbox tick |
| `--motion-duration-fast` | 120ms | hover, focus, small fades |
| `--motion-duration-base` | 180ms | default enter, popover, tooltip |
| `--motion-duration-moderate` | 240ms | modal, drawer, page section |
| `--motion-duration-slow` | 320ms | route transitions, large reveals |
| `--motion-duration-deliberate` | 480ms | completion moments only |
| `--motion-duration-ambient` | 18s | aurora drift, illustration float |
| `--motion-ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` | most UI |
| `--motion-ease-emphasized` | `cubic-bezier(0.16, 1, 0.3, 1)` | entrances, reveals |
| `--motion-ease-exit` | `cubic-bezier(0.4, 0, 1, 1)` | dismissals |
| `--motion-ease-spring-soft` | `cubic-bezier(0.34, 1.4, 0.64, 1)` | scale-in, toggles |
| `--motion-ease-spring-snappy` | `cubic-bezier(0.22, 1.6, 0.36, 1)` | press release, chips |
| `--motion-stagger` | 40ms | list/grid cascade |
| `--motion-distance-sm/md/lg` | 4 / 8 / 12px | translate distances |
| `--motion-scale-enter` | 0.98 | dialog/popover entry |
| `--motion-scale-press` | 0.985 | press depression |

No component may hardcode a duration or easing. CSS classes (`motion-rise-in`,
`motion-scale-in`, `motion-fade-in`, `motion-slide-in`, `motion-stagger`, `pressable`,
`liftable`, `skeleton-shimmer`) consume the tokens.

## 3. Choreography

| Moment | Spec |
|---|---|
| Route/page transition | Content fades + rises 8px, 240ms emphasized. Shared-element and View Transitions are a progressive enhancement, not a requirement. |
| Stage-to-stage (discovery) | Outgoing stage fades 120ms; incoming stage rises 8px over 240ms; the Signal moves to the new stage with a 320ms emphasized travel. |
| Modal enter | Backdrop fades 180ms; panel scale 0.98→1 + fade, 240ms emphasized. Exit: fade only, 120ms. |
| Drawer enter | Slide 12px + fade, 240ms emphasized; exit 120ms. |
| Popover/tooltip | Fade + 4px rise, 180ms; exit 120ms. |
| List/table row insert | Fade + 4px rise, 180ms, staggered 40ms (max 6 items). Removal: fade 120ms; layout reflow without animation. |
| Tabs / segmented indicator | The indicator animates its layout (transform only) over 240ms emphasized. |
| Button hover | Background/border 120ms; primary edge-light opacity 180ms. |
| Button press | Scale to 0.985 in 80ms standard; release with spring-snappy 180ms. |
| Input focus | Border 120ms; focus ring appears without transition (instant, for accessibility). |
| Validation | Error text fades in 120ms; the control shakes 0 (no shake: motion must not be the only signal). |
| Toast | Slide 8px + fade in 180ms; auto-dismiss 5s; exit 120ms. |
| Skeleton → content | Cross-fade 180ms; the skeleton shimmer stops before the content appears. |
| Progress/completion | The Signal pulses once (480ms deliberate) then rests; no looping celebration. |
| AI generation | AIGlow shifts continuously (6s loop) while active; streaming text reveals per chunk with a 120ms fade. On completion the glow stops and the Signal success mark fades in 240ms. |
| Theme toggle | Cross-fade of colors 240ms; View Transitions reveal when supported; instant under reduced motion. |
| Sign-in idle motion | The floating objects drift on an 18s ambient loop; pointer tilt is disabled under reduced motion and on touch. |

## 4. Implementation rules

- CSS and WAAPI only. No animation dependency was added.
- Animate transform and opacity; never height/top/left in loops.
- `will-change` only on continuously animated layers, removed on unmount.
- Every animation cleans up (rAF cancelled, observers disconnected).

## 5. Accessibility

- `prefers-reduced-motion: reduce` reduces all motion to a fade or an instant state, stops
  ambient loops and parallax, and disables hover lifts.
- Nothing flashes more than three times per second.
- Ambient motion is decorative (`aria-hidden`) and can be stopped by reduced motion.
- Motion is never the only carrier of meaning: state changes also change text, colour or
  `aria-live` content.

## 6. Reference clips

`design-v2/motion/` is reserved for recorded clips. No capture tool was available in this
session; the choreography above is implemented in CSS/WAAPI and can be recorded later from the
`/styleguide` route.
