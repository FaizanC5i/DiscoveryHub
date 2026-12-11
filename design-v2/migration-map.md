# v1 → v2 token migration map

v2 preserves every v1 token name, so the migration is value-only for existing tokens. This map
is therefore grouped by role; the exact resolved values are in `tokens/tokens.json` and
`frontend/app/styles/tokens.css` + `tokens-v2.css`.

## Semantic tokens (same name, re-tuned)

| v1 token | v2 equivalent | Action |
|---|---|---|
| `--color-bg-default-primary` | same | value re-tuned (ink-0 / ink-900) |
| `--color-bg-default-secondary` | same | value re-tuned (ink-25 / ink-1000) |
| `--color-bg-default-subtle` | same | value re-tuned (ink-75 / ink-850) |
| `--color-bg-default-disabled` | same | value re-tuned |
| `--color-bg-default-inverse` | same | now truly inverts |
| `--color-bg-brand-primary` | same | value re-tuned |
| `--color-bg-brand-secondary` | same | value re-tuned |
| `--color-bg-brand-strong` | same | value re-tuned |
| `--color-bg-brand-subtle` | same | value re-tuned |
| `--color-text-default-primary` | same | value re-tuned |
| `--color-text-default-secondary` | same | value re-tuned |
| `--color-text-default-subtle` | same | value re-tuned |
| `--color-text-default-disabled` | same | value re-tuned |
| `--color-text-default-inverse` | same | value re-tuned |
| `--color-text-brand-primary` | same | value re-tuned |
| `--color-text-brand-secondary` | same | value re-tuned |
| `--color-text-brand-strong` | same | value re-tuned |
| `--color-text-brand-subtle` | same | value re-tuned |
| `--color-border-default-primary` | same | value re-tuned |
| `--color-border-default-strong` | same | value re-tuned |
| `--color-border-default-subtle` | same | value re-tuned |
| `--color-border-default-disabled` | same | value re-tuned |
| `--color-border-brand-primary` | same | value re-tuned |
| `--color-border-brand-strong` | same | value re-tuned |
| `--color-border-brand-subtle` | same | value re-tuned |
| `--color-icon-primary/secondary/disabled/inverse` | same | value re-tuned |
| `--color-primary-default/hover/selected/light/subtle` | same | value re-tuned |
| `--color-status-success/warning/error/info` | same | value re-tuned for AA |
| `--color-status-*-light` | same | value re-tuned |
| `--font-family-primary` | same | now Manrope stack |
| `--font-family-secondary` | same | now DM Sans stack |
| `--radius-xs/sm/md/lg/xl` | same | unchanged |
| `--space-*` | same | unchanged |
| `--font-size-*`, `--line-height-*` | same | unchanged |

## New tokens (no v1 equivalent)

`--color-signal-*`, `--color-ink-*`, `--color-data-*`, `--glass-*`, `--elevation-*`,
`--atmosphere-*`, `--motion-*`, `--focus-ring-*`, `--radius-2xl/3xl/pill`,
`--tracking-display/title/eyebrow`, `--color-text-on-brand`.

## Tailwind aliases

Existing aliases (`bg-surface`, `text-fg`, `border-border`, `bg-page`, …) are unchanged. New
aliases: `bg-signal`, `text-signal-emphasis`, `bg-signal-muted`, `bg-chart-1…6`,
`rounded-panel`, `rounded-modal`, `ease-standard`, `ease-emphasized`, `ease-spring-soft`,
`ease-spring-snappy`.

## Verification

`grep` for deprecated v1 hex values in components returns nothing outside the token files and
the landing's documented private palette. See the final verification notes.
