/*
 * Exports the design tokens from their single source of truth (the CSS custom properties in
 * frontend/app/styles/tokens.css + tokens-v2.css) to design-v2/tokens/tokens.json.
 *
 * Usage: node design-v2/tokens/export-tokens.mjs
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const frontend = resolve(here, "../../frontend/app/styles");
const files = ["tokens.css", "tokens-v2.css"];

/** Removes comments and the prefers-color-scheme fallback (duplicated dark values). */
function clean(source) {
  const withoutComments = source.replace(/\/\*[\s\S]*?\*\//g, "");
  let result = "";
  let index = 0;
  while (index < withoutComments.length) {
    const mediaStart = withoutComments.indexOf("@media (prefers-color-scheme: dark)", index);
    if (mediaStart === -1) {
      result += withoutComments.slice(index);
      break;
    }
    result += withoutComments.slice(index, mediaStart);
    let depth = 0;
    let cursor = withoutComments.indexOf("{", mediaStart);
    for (; cursor < withoutComments.length; cursor++) {
      if (withoutComments[cursor] === "{") depth++;
      if (withoutComments[cursor] === "}") {
        depth--;
        if (depth === 0) break;
      }
    }
    index = cursor + 1;
  }
  return result;
}

function parseBlocks(source) {
  const light = {};
  const dark = {};
  const blockPattern = /(:root(?:\[data-theme="dark"\])?)\s*\{([^}]*)\}/g;
  for (const match of source.matchAll(blockPattern)) {
    const selector = match[1];
    const target = selector.includes("dark") ? dark : light;
    for (const declaration of match[2].matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
      target[declaration[1]] = declaration[2].trim();
    }
  }
  return { light, dark };
}

const merged = { light: {}, dark: {} };
for (const file of files) {
  const { light, dark } = parseBlocks(clean(readFileSync(resolve(frontend, file), "utf8")));
  Object.assign(merged.light, light);
  Object.assign(merged.dark, dark);
}

const group = (tokens, prefix) =>
  Object.fromEntries(Object.entries(tokens).filter(([name]) => name.startsWith(prefix)));

const output = {
  $description:
    "Generated from frontend/app/styles/tokens.css + tokens-v2.css. Do not edit by hand; run node design-v2/tokens/export-tokens.mjs.",
  themes: {
    light: merged.light,
    dark: { ...merged.light, ...merged.dark },
  },
  groups: {
    glassLight: group(merged.light, "--glass-"),
    glassDark: group({ ...merged.light, ...merged.dark }, "--glass-"),
    motion: group(merged.light, "--motion-"),
    elevationLight: group(merged.light, "--elevation-"),
    elevationDark: group({ ...merged.light, ...merged.dark }, "--elevation-"),
  },
};

writeFileSync(resolve(here, "tokens.json"), `${JSON.stringify(output, null, 2)}\n`);
console.log(`Wrote tokens.json (${Object.keys(merged.light).length} light tokens).`);
