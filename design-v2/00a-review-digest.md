# Review digest (00a)

The **Review Document** named in the brief was not attached to this session. This digest is
therefore built from the equivalent ground truth available: the application source itself
(`design-v2/00-recon.md`).

## (a) Code and architecture

- Next.js 16 App Router + React 19 + Tailwind v4, TypeScript, in-house components.
- Clean feature-folder architecture (`features/<area>/components|hooks|services|types|utils`).
- Token discipline is strong: no stray hex outside the landing stylesheet.
- No frontend test infrastructure; no theme provider; no motion or effect layer.
- Duplication: `YetToBeDone` exists twice; some feature components re-implement card/badge
  patterns.

## (b) UI and visual design

- A complete light design system exists (v1), with a dark token block that nothing activates.
- The auth landing is a separate, light-only design world with its own palette and fonts.
- Typography is inconsistent between the documented system (Degular/Segoe UI) and what ships
  (Manrope/DM Sans on the landing, system stack elsewhere).
- No glass, elevation, motion or atmosphere system.
- Focus rings are inconsistent across components.

## (c) User journeys and UX

Inferred from the code's flows (no user research document was supplied):

- Sign in → dashboard → project → discovery pillars → context capture → checkpoints →
  artifact studio → BRD/PRD generation/export.
- Long, information-heavy sessions with many forms, tables and document previews.
- Friction candidates: unclear stage progress, weak generation feedback, modal-heavy capture,
  no theme choice, no reduced-motion support.

## (d) Recommendations adopted by v2

1. Build the theme system (light/dark/system, persisted, no flash).
2. Ration glass and add fallback tiers for performance and accessibility.
3. Introduce a motion system with reduced-motion alternatives.
4. Consolidate the primitive layer and extend the variant APIs.
5. Use Signal for AI/progress states so generation is visible.
6. Keep exported documents print-safe.
7. Document every deviation from v1.

Items that need product or behavioural change (rather than a visual one) are recorded in
`found-issues.md`.
