import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  isThemePreference,
  resolveTheme,
  THEME_COLORS,
  THEME_LABELS,
  type ThemePreference,
} from "../lib/theme.ts";

describe("theme preference", () => {
  it("accepts only the three valid preferences", () => {
    for (const value of ["light", "dark", "system"]) {
      assert.equal(isThemePreference(value), true);
    }
    for (const value of ["", "Light", "auto", null, undefined, 1]) {
      assert.equal(isThemePreference(value), false);
    }
  });

  it("resolves an explicit preference regardless of the system theme", () => {
    assert.equal(resolveTheme("light", "dark"), "light");
    assert.equal(resolveTheme("dark", "light"), "dark");
  });

  it("follows the system theme while 'system' is selected", () => {
    assert.equal(resolveTheme("system", "dark"), "dark");
    assert.equal(resolveTheme("system", "light"), "light");
  });

  it("has a label and a theme-color for every option", () => {
    const preferences: ThemePreference[] = ["light", "dark", "system"];
    for (const preference of preferences) {
      assert.ok(THEME_LABELS[preference]);
    }
    assert.match(THEME_COLORS.light, /^#[0-9a-f]{6}$/i);
    assert.match(THEME_COLORS.dark, /^#[0-9a-f]{6}$/i);
  });
});
