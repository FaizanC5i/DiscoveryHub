"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore, type ReactNode } from "react";
import {
  readStoredPreference,
  resolveTheme,
  systemTheme,
  THEME_CHANGE_EVENT,
  THEME_COLORS,
  THEME_STORAGE_KEY,
  type ResolvedTheme,
  type ThemePreference,
} from "@/lib/theme";

interface ThemeContextValue {
  /** What the user chose: light, dark, or follow the system. */
  preference: ThemePreference;
  /** What is actually displayed. */
  resolved: ResolvedTheme;
  setPreference: (preference: ThemePreference) => void;
  /** True once the client has read the stored preference (avoids SSR mismatch). */
  mounted: boolean;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

const emptySubscribe = () => () => {};

function subscribePreference(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(THEME_CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(THEME_CHANGE_EVENT, callback);
  };
}

function subscribeSystem(callback: () => void) {
  const query = window.matchMedia("(prefers-color-scheme: dark)");
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

function applyTheme(resolved: ResolvedTheme) {
  const root = document.documentElement;
  root.setAttribute("data-theme", resolved);
  root.style.colorScheme = resolved;

  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) meta.content = THEME_COLORS[resolved];
}

/**
 * Holds the theme preference, persists it, follows the OS while "system" is selected and
 * updates the document. The pre-hydration script in the root layout has already set the
 * attribute, so this only takes over afterwards. External state is read through
 * useSyncExternalStore so server and client render consistently.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const preference = useSyncExternalStore<ThemePreference>(subscribePreference, readStoredPreference, () => "system");
  const system = useSyncExternalStore<ResolvedTheme>(subscribeSystem, systemTheme, () => "light");
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);

  const resolved = resolveTheme(preference, system);

  useEffect(() => {
    if (mounted) applyTheme(resolved);
  }, [mounted, resolved]);

  const setPreference = useCallback((next: ThemePreference) => {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Storage can be unavailable (private mode); the choice still applies for this page.
    }
    window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
  }, []);

  const value = useMemo(
    () => ({ preference, resolved, setPreference, mounted }),
    [preference, resolved, setPreference, mounted],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used within a ThemeProvider");
  return context;
}
