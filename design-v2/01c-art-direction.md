# 01c · Art direction

This is the creative heart of v2. It is deliberately not a copy of the screenshot and not a
generic "glassmorphism" theme.

---

## 1. Three candidates

### Candidate A: Porcelain Atlas

- **World:** warm porcelain paper, ink typography, violet used only as an editorial accent,
  hairline rules, almost no blur. A consultant's field notebook.
- **Type:** Manrope display at generous sizes, DM Sans body, strong italic accents.
- **Light:** flat, honest, high contrast.
- **Dark:** deep warm charcoal with paper-grey text.
- **Strength:** excellent legibility, cheap, timeless.
- **Weakness:** not distinctive; loses the screenshot's atmosphere entirely; hard to express
  "AI" without becoming flat.

### Candidate B: Signal Glass

- **World:** smoked and luminous glass floating over a slow aurora field, with a single
  four-point "Signal" light marking what was discovered or generated. C5i violet is the anchor;
  a cool cyan is the second, functional voice (AI, data, progress).
- **Type:** Manrope for display, DM Sans for UI, tabular numerals for data.
- **Light:** warm porcelain wash, violet-tinted ambient shadow, crisp white bevels, cyan-violet
  aurora at the edges only.
- **Dark:** deep ink-violet field, luminous rim-light instead of drop shadows, smoked glass,
  re-tuned brand ramps so violet glows without vibrating.
- **Strength:** distinct, premium, legible if glass is rationed; carries both themes; connects
  the sign-in mood to the working tool.
- **Weakness:** blur is expensive and can hurt dense screens if overused.

### Candidate C: Deep Field

- **World:** cosmic dark-first instrument panel; thin luminous lines, star-map constellation
  motif, near-black surfaces, violet/cyan points of light.
- **Type:** condensed display face, small mono labels.
- **Strength:** very distinctive in dark mode; great for a discovery map.
- **Weakness:** dark-first makes the light theme an afterthought; risks illegibility in long
  document sessions; heavy atmosphere in dense views.

## 2. Evaluation

| Criterion | A · Porcelain Atlas | B · Signal Glass | C · Deep Field |
|---|---|---|---|
| Distinctiveness | Low | **High** | High |
| C5i brand fit | Medium | **High** | Medium |
| Premium / intelligent / trustworthy | Medium | **High** | High |
| Fit with long consultant sessions | **High** | High | Low |
| Legibility in dense screens | **High** | High (with rules) | Medium |
| Accessibility headroom | **High** | High | Medium |
| Performance cost | **Low** | Medium (CSS tiers) | High |
| Feasibility | **High** | High | Medium |
| Light + dark parity | Medium | **High** | Low |

## 3. Decision

**Choose B (Signal Glass), absorbing A's editorial restraint and C's dark-mode lighting
discipline.**

Why: it keeps the brand's premium register and the screenshot's atmosphere, but adds a
functional second hue and a strong signature. Its weakness (blur) is controlled by explicit
rules: atmosphere at the edges, opaque-enough surfaces under text, and a hard cap of two blur
layers.

---

## 4. The art direction, as a team could use it

### One-sentence concept

> **Signal Glass: a calm, precision instrument made of edge-lit glass, where a single Signal
> light marks everything discovered or generated.**

### Guiding principles

1. **Atmosphere at the edges, clarity in the middle.** The aurora lives behind chrome, heroes
   and empty states. Working content sits on calm surfaces.
2. **Glass is hierarchy, not wallpaper.** Five named tiers. A surface earns blur only by being
   above something worth seeing.
3. **One Signal.** A four-point light marks AI, discovery and completion. It is the only
   decorative motif allowed to repeat.
4. **Two atmospheres, one direction.** Light is porcelain-and-bevel; dark is ink-and-rim-light.
   Neither is an inversion of the other.
5. **Weighted clarity.** Motion is short and decisive in the interface, slow and ambient only
   in backgrounds.
6. **Editorial voice.** Eyebrows, measured display type and generous rhythm make long sessions
   feel composed rather than cramped.
7. **Earn every accent.** Violet is the brand; cyan is functional (AI/data); amber and rose are
   reserved for status.

### Signature elements

1. **The Signal** — a four-point spark whose points map to the four discovery stages. Used as:
   AI/generating indicator, stage progress, success mark, and the landing illustration's focal
   light. It is drawn as an original SVG geometry.
2. **Edge-lit glass** — every raised surface has a 1px top-light highlight, a soft inner glow
   and a tinted shadow (light) or luminous rim (dark). This one recipe repeated is what makes
   the product recognisable.
3. **The Horizon field** — a slow, low-frequency aurora gradient with grain, confined to page
   edges, heroes and empty states. It never sits behind body text.

### What this style will never do

- Never stack more than two blur layers.
- Never place body text directly on a raw shader or an unbounded gradient.
- Never use glass to separate two pieces of text from each other (only content from atmosphere).
- Never animate without a functional purpose.
- Never ship a component designed in only one theme.
- Never use more than one accent hue in a single component (status colours excepted).
- Never use drop shadows in dark mode; use rim-light and glow.
- Never sacrifice contrast for mood.
- Never use a third-party illustration or logo as decoration.

### Brand relationship

- **Carried over:** the C5i violet ramps, the C5i logo and its usage rules (logo only where it
  already appears), the rounded-geometric tone.
- **Extended:** a cyan "signal" hue for AI/data, a tinted ink neutral ramp, and a warm porcelain
  light field. The product palette extends beyond the brand palette only for functional
  (status/data) colours and atmosphere.
- The result should feel like the same company as the C5i sign-in screen without repeating its
  composition.

### Rejected candidates

Kept above for reference: Porcelain Atlas (too quiet) and Deep Field (dark-first, too heavy).
