import { THEME_STORAGE_KEY } from "@/lib/theme";

/**
 * Runs before first paint to set the theme attribute, so there is no flash of the wrong theme.
 * Kept tiny and fail-safe: any error leaves the OS preference (the CSS media fallback).
 */
export const themeScript = `(function(){try{var k="${THEME_STORAGE_KEY}";var p=localStorage.getItem(k);var d=window.matchMedia("(prefers-color-scheme: dark)").matches;var t=(p==="light"||p==="dark")?p:(d?"dark":"light");document.documentElement.setAttribute("data-theme",t);document.documentElement.style.colorScheme=t;}catch(e){}})();`;
