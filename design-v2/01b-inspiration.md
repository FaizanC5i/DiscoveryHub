# 01b · Inspiration research

## Environment limitation (recorded honestly)

The brief asks for live browser visits with devtools inspection of:

`linear.app`, `stripe.com/in`, `raycast.com`, `tempo.new`, `sunflower.me`,
`craft.gustavofior.com`, `shaderui.com`.

In this session:

- `web_fetch` to `linear.app` and `raycast.com` failed at the transport level (DNS/connection).
- `shaderui.com` was denied by the environment's external-fetch policy.
- The remaining sites were not attempted after those failures, to avoid repeating a denied or
  failing effect.
- No interactive browser was available for devtools inspection.

The principles below therefore come from the author's working knowledge of these products'
public design languages, **not** from a live inspection. They are treated as hypotheses and are
kept deliberately conservative. Nothing was copied: no layout, branding, copy, code or assets.

## Transferable principles (hypotheses, not measurements)

### Linear

- **Restraint as hierarchy.** Almost no shadows; hierarchy comes from type weight, spacing and
  two neutral surfaces. Interaction feedback is fast and subtle.
- **Keyboard-first.** Focus rings are consistent and visible; command palette is a first-class
  surface.
- **Density with air.** Tight line-heights in lists, generous page gutters. Tables feel calm
  because borders are hairlines, not boxes.
- **Dark mode is the primary atmosphere**, with light mode equally tuned.
- **Transfer:** yes for app chrome, lists, tables, focus treatment. No for marketing-page
  theatrics.

### Stripe

- **Gradient light used as brand, not wallpaper.** Large soft color fields behind crisp content.
- **Typographic confidence:** one display face, careful tracking, short lines.
- **Data-viz discipline:** one accent hue plus neutral ramps, never rainbow noise.
- **Transfer:** the idea that atmosphere belongs to the edges and the content stays crisp.

### Raycast

- **Command surface as product.** A single elevated panel with a strong blur, a crisp 1px
  border and a soft shadow; content inside is flat and fast.
- **Icon + label rhythm** and compact rows.
- **Instant feedback:** transitions are short enough to feel like state changes, not animation.
- **Transfer:** the "one elevated layer, everything inside flat" rule; short durations.

### Tempo

- **Composer-centric AI workflow.** The generating state is the hero: a soft glow that resolves
  into content, with the action always interruptible.
- **Transfer:** the AI glow/streaming pattern and the "always show what is happening" rule.

### Sunflower / Craft (Gustavo Fior)

- **Editorial playfulness:** oversized display type, warm neutrals, generous whitespace, one
  saturated accent.
- **Craft details:** optical alignment, custom illustration, motion that feels hand-made.
- **Transfer:** the discipline of a single signature detail and the warmth of the light theme.
  Not the whimsy or the marketing scale.

### ShaderUI

- **Shader as atmosphere, not content.** Low-frequency gradients, grain and slow motion behind
  readable text.
- **Transfer:** the technical pattern of layered gradients + grain + slow drift; no shader code
  or look copied. v2 writes its own dependency-free ambient shader.

## What does not transfer

- Marketing-page scroll theatrics (pinned scenes, long reveals) in a working tool.
- Huge display type inside data-dense screens.
- Low-contrast "aesthetic" text over busy shader fields.
- Heavy WebGL on every surface; shaders must be edge atmosphere only.
- Novel navigation that breaks learned enterprise patterns.

## Working conclusions for v2

1. Atmosphere at the edges; flat, fast, legible content in the middle.
2. One elevated glass family with named tiers, not blur everywhere.
3. Short interface motion (120–240 ms), long ambient motion only in backgrounds.
4. Two themes designed as two atmospheres, both fully legible.
5. One signature motif (The Signal) repeated with discipline.
