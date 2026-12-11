# 01 · Reference analysis (the C5i sign-in screenshot)

The screenshot is direction, not spec. This analysis extracts intent, not values.

## What the direction communicates

| Idea in the screenshot | What it does for the user |
|---|---|
| Translucent frosted panel floating over an atmospheric gradient field | Establishes depth and calm; the form feels like an object in space, not a form on a page |
| Soft directional light from the upper left, wide diffuse falloff | Suggests an intelligent, quiet environment; reduces the "enterprise form" tension |
| Large corner radii and generous inner padding | Feels premium and contemporary; lowers visual noise |
| Layered depth: background wash → illustration → glass panel → form controls | Creates a clear reading order without heavy borders |
| Floating tilted glass objects with a glowing focal sparkle | Signals "AI-assisted", playful and intelligent, without literal iconography |
| Tracked uppercase eyebrow ("WELCOME BACK") | Editorial hierarchy; a quiet stage label before the display headline |
| Tightly tracked, large display type | Confidence and clarity; the headline is the loudest element, not the chrome |
| A single confident gradient primary action | Unambiguous next step; everything else is quiet |
| Generous whitespace | Slows the eye down; makes a short form feel effortless |

## Keep (as ideas)

1. **Atmospheric depth behind a calm foreground.** One gradient field, one focal light.
2. **Glass as hierarchy**, not decoration: only a few surfaces are translucent, and the form
   itself sits on the most opaque tier.
3. **A single accent action.** Primary is a filled, gradient-lit shape; secondary actions are
   quiet outlines or text.
4. **Editorial eyebrows + display headline** as a content pattern.
5. **A floating-object illustration world** that can be reused for empty and success states.
6. **Soft, wide radii and airy spacing.**

## Evolve

1. **The sparkle becomes a system motif.** The four-point spark becomes *The Signal*, used for
   AI/generating states, discovery progress and success. It should be a shape family, not one SVG.
2. **Glass gets named tiers.** The screenshot has one glass quality. v2 defines page wash,
   card, raised, overlay and inset tiers with per-theme recipes.
3. **The illustration becomes theme-aware.** Light and dark variants, and a compact set for
   empty states, not only the hero.
4. **Motion becomes part of the identity.** Slow ambient drift plus precise, short interface
   transitions ("weighted clarity").
5. **The type system becomes real.** Manrope for display, DM Sans for body/UI (both already in
   the repo), with tabular numerals for data.

## Replace / improve

1. **The single-hue violet world.** Violet remains the brand anchor, but v2 adds a cool cyan
   *signal* hue for AI and data, plus tuned success/warning/danger ramps. A monochrome world is
   beautiful but cannot carry dense status information.
2. **The flat, diagrammatic illustration.** v2 builds a layered, edge-lit object kit with
   per-theme lighting instead of a flat vector scene.
3. **The uniform glass tier.** Data-dense screens must not sit on decorative blur. v2's rule:
   atmosphere at the edges, opaque-enough surfaces under text.
4. **The absence of dark mode.** Dark mode is a first-class atmosphere in v2, not an inversion.
5. **The absence of a data-dense context.** The direction must survive tables, forms, long
   documents and streaming generation. v2 proves it on working screens, not only on sign-in.
6. **The absence of motion.** v2 adds purposeful motion with reduced-motion alternatives.
7. **The absence of a signature.** The spark is kept but made ours: a "discovery signal" whose
   four points map to the discovery stages, used as progress, AI and success motif.

## Keep · Evolve · Replace summary

- **Keep:** atmosphere, glass hierarchy, one accent action, editorial eyebrow, airy spacing.
- **Evolve:** spark → Signal system, one glass → glass tiers, illustration → theme-aware kit,
  static → purposeful motion, violet-only → violet + signal hue.
- **Replace:** flat illustration, monochrome-only palette, light-only theming, decorative-only
  glass on dense screens.
