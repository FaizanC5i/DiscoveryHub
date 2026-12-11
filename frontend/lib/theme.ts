/**
 * Theme model for Discovery Hub.
 *
 * The user's choice is one of three preferences; the resolved theme is always light or dark.
 * "system" follows prefers-color-scheme and keeps following it while selected.
 */

export type ThemePreference = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

export const THEME_STORAGE_KEY = "discovery-hub-theme";
/** Fired on window when the preference changes in this tab (the storage event covers others). */
export const THEME_CHANGE_EVENT = "discovery-hub-theme-change";

export const THEME_COLORS: Record<ResolvedTheme, string> = {
  light: "#f8f6fc",
  dark: "#0a0710",
};

export const THEME_LABELS: Record<ThemePreference, string> = {
  light: "Light",
  dark: "Dark",
  system: "System",
};

export function isThemePreference(value: unknown): value is ThemePreference {
  return value === "light" || value === "dark" || value === "system";
}

export function readStoredPreference(): ThemePreference {
  if (typeof window === "undefined") return "system";
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isThemePreference(stored) ? stored : "system";
  } catch {
    return "system";
  }
}

export function systemTheme(): ResolvedTheme {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function resolveTheme(preference: ThemePreference, system: ResolvedTheme): ResolvedTheme {
  return preference === "system" ? system : preference;
}
