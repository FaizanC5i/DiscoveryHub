/*
 * WCAG 2.2 contrast audit for the v2 token set, in both themes.
 *
 * Glass surfaces are transparent, so every pair is measured against the worst-case
 * composited background: the glass colour composited over the theme's page/surface.
 *
 * Usage: node design-v2/contrast-check.mjs
 * Writes design-v2/contrast-report.md
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const { themes } = JSON.parse(readFileSync(resolve(here, "tokens/tokens.json"), "utf8"));

const VAR = /var\(\s*(--[\w-]+)\s*(?:,\s*([^)]+))?\)/;

function resolveToken(name, theme, seen = new Set()) {
  if (seen.has(name)) return "transparent";
  seen.add(name);
  let value = theme[name];
  if (value === undefined) return undefined;
  let guard = 0;
  while (VAR.test(value) && guard++ < 20) {
    value = value.replace(VAR, (_, ref, fallback) => resolveToken(ref, theme, new Set(seen)) ?? fallback ?? "transparent");
  }
  return value.trim();
}

function parseColor(value) {
  if (!value) return null;
  const hex = value.match(/^#([0-9a-f]{3,8})$/i);
  if (hex) {
    const raw = hex[1];
    const full = raw.length === 3 ? raw.split("").map((c) => c + c).join("") : raw;
    return {
      r: parseInt(full.slice(0, 2), 16),
      g: parseInt(full.slice(2, 4), 16),
      b: parseInt(full.slice(4, 6), 16),
      a: full.length === 8 ? parseInt(full.slice(6, 8), 16) / 255 : 1,
    };
  }
  const rgba = value.match(/rgba?\(([^)]+)\)/i);
  if (rgba) {
    const parts = rgba[1].split(",").map((part) => parseFloat(part.trim()));
    return { r: parts[0], g: parts[1], b: parts[2], a: parts[3] ?? 1 };
  }
  if (value === "transparent") return { r: 0, g: 0, b: 0, a: 0 };
  return null;
}

const over = (fg, bg) => ({
  r: fg.r * fg.a + bg.r * (1 - fg.a),
  g: fg.g * fg.a + bg.g * (1 - fg.a),
  b: fg.b * fg.a + bg.b * (1 - fg.a),
  a: 1,
});

const channel = (value) => {
  const c = value / 255;
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
};

const luminance = (color) => 0.2126 * channel(color.r) + 0.7152 * channel(color.g) + 0.0722 * channel(color.b);

const contrast = (a, b) => {
  const l1 = luminance(a);
  const l2 = luminance(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
};

const PAIRS = [
  { fg: "--color-text-default-primary", bg: "--color-bg-default-primary", kind: "text" },
  { fg: "--color-text-default-secondary", bg: "--color-bg-default-primary", kind: "text" },
  { fg: "--color-text-default-subtle", bg: "--color-bg-default-primary", kind: "text" },
  { fg: "--color-text-brand-primary", bg: "--color-bg-default-primary", kind: "text" },
  { fg: "--color-text-brand-primary", bg: "--color-bg-brand-subtle", kind: "text" },
  { fg: "--color-text-on-brand", bg: "--color-bg-brand-primary", kind: "text" },
  { fg: "--color-text-default-inverse", bg: "--color-bg-default-inverse", kind: "text" },
  { fg: "--color-text-default-primary", bg: "--glass-1-bg", glass: true, kind: "text" },
  { fg: "--color-text-default-secondary", bg: "--glass-1-bg", glass: true, kind: "text" },
  { fg: "--color-text-default-subtle", bg: "--glass-1-bg", glass: true, kind: "text" },
  { fg: "--color-text-default-primary", bg: "--glass-2-bg", glass: true, kind: "text" },
  { fg: "--color-text-default-primary", bg: "--glass-3-bg", glass: true, kind: "text" },
  { fg: "--color-text-default-secondary", bg: "--glass-3-bg", glass: true, kind: "text" },
  { fg: "--color-status-success", bg: "--color-status-success-light", kind: "text" },
  { fg: "--color-status-warning", bg: "--color-status-warning-light", kind: "text" },
  { fg: "--color-status-error", bg: "--color-status-error-light", kind: "text" },
  { fg: "--color-status-error", bg: "--color-bg-default-primary", kind: "text" },
  { fg: "--color-signal-default", bg: "--color-bg-default-primary", kind: "text" },
  { fg: "--color-signal-strong", bg: "--color-signal-subtle", kind: "text" },
  { fg: "--color-data-1", bg: "--color-bg-default-primary", kind: "ui" },
  { fg: "--color-data-2", bg: "--color-bg-default-primary", kind: "ui" },
  { fg: "--color-data-3", bg: "--color-bg-default-primary", kind: "ui" },
  { fg: "--color-data-4", bg: "--color-bg-default-primary", kind: "ui" },
  { fg: "--color-data-5", bg: "--color-bg-default-primary", kind: "ui" },
  { fg: "--color-data-6", bg: "--color-bg-default-primary", kind: "ui" },
  { fg: "--focus-ring-color", bg: "--color-bg-default-primary", kind: "ui" },
  { fg: "--focus-ring-color", bg: "--glass-1-bg", glass: true, kind: "ui" },
  { fg: "--color-border-default-primary", bg: "--color-bg-default-primary", kind: "ui" },
  { fg: "--color-text-default-disabled", bg: "--color-bg-default-primary", kind: "exempt" },
];

const THRESHOLD = { text: 4.5, ui: 3, exempt: 0 };

const rows = [];
for (const themeName of ["light", "dark"]) {
  const theme = themes[themeName];
  const baseSurface = parseColor(resolveToken("--color-bg-default-primary", theme));
  for (const pair of PAIRS) {
    const fg = parseColor(resolveToken(pair.fg, theme));
    const bgRaw = parseColor(resolveToken(pair.bg, theme));
    if (!fg || !bgRaw) {
      rows.push({ theme: themeName, ...pair, ratio: "n/a", pass: "MISSING" });
      continue;
    }
    const bg = pair.glass ? over(bgRaw, baseSurface) : over(bgRaw, baseSurface);
    const fgComposited = over(fg, bg);
    const ratio = contrast(fgComposited, bg);
    const required = THRESHOLD[pair.kind];
    rows.push({
      theme: themeName,
      ...pair,
      ratio: ratio.toFixed(2),
      pass: pair.kind === "exempt" ? "exempt" : ratio >= required ? "PASS" : "FAIL",
      required,
    });
  }
}

const failing = rows.filter((row) => row.pass === "FAIL");
const lines = [
  "# Contrast report · WCAG 2.2",
  "",
  "Generated by `design-v2/contrast-check.mjs` from `design-v2/tokens/tokens.json`.",
  "Glass pairs are measured against the worst-case composited background (glass over the",
  "theme's base surface). Text requires 4.5:1, UI/graphical objects 3:1. Disabled text is",
  "exempt per WCAG.",
  "",
  `**Result:** ${rows.length} pairs checked · ${failing.length} failing.`,
  "",
  "| Theme | Foreground | Background | Ratio | Required | Result |",
  "|---|---|---|---|---|---|",
  ...rows.map(
    (row) =>
      `| ${row.theme} | \`${row.fg}\` | \`${row.bg}\`${row.glass ? " (glass)" : ""} | ${row.ratio}:1 | ${row.required ?? "—"} | ${row.pass} |`,
  ),
  "",
];

if (failing.length) {
  lines.push("## Failing pairs", "");
  for (const row of failing) {
    lines.push(`- **${row.theme}**: \`${row.fg}\` on \`${row.bg}\` is ${row.ratio}:1 (needs ${row.required}:1).`);
  }
  lines.push("");
}

lines.push(
  "## Notes",
  "",
  "- Non-text UI colours (data-viz series, borders, focus rings) are checked at 3:1.",
  "- Glass tiers are deliberately translucent; where a pair fails, raise the tier's background",
  "  alpha in `tokens-v2.css` rather than changing the text colour.",
  "- Exported BRD/PRD documents use the print stylesheet (solid white, dark ink) and are not",
  "  affected by the app theme.",
);

writeFileSync(resolve(here, "contrast-report.md"), lines.join("\n"));
console.log(`Contrast report written: ${rows.length} pairs, ${failing.length} failing.`);
for (const row of failing) console.log(`FAIL ${row.theme} ${row.fg} on ${row.bg}: ${row.ratio}`);
