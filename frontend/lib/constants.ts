export const APP_NAME = "Discovery Hub";

/** Where "Contact your administrator" on the sign-in card points. Leave empty until the address is known; the text then shows without a link. */
export const ADMIN_CONTACT_EMAIL = "";

export const COPYRIGHT_TEXT = "© 2026 C5i (Course5 Intelligence)";

/**
 * Page routes. Components link through these constants so a route can be renamed
 * in one place. Add new routes here instead of writing path strings in components.
 */
export const ROUTES = {
  login: "/login",
  signup: "/signup",
  forgotPassword: "/forgot-password",
  resetPassword: "/reset-password",
  dashboard: "/dashboard",
  /** Every project of the signed-in user. */
  projects: "/projects",
  exports: "/exports",
  momAssistant: "/mom-assistant",
  /** Project overview page. Accepts the numeric project id from the API. */
  projectDetail: (projectId: number | string) => `/projects/${projectId}/overview`,
    /** A tab inside a project, such as "overview". */
  projectSection: (projectId: number | string, segment: string) =>
    `/projects/${projectId}/${segment}`,
} as const;

/**
 * Names of the session cookies set by the FastAPI backend.
 * Must match backend/app/core/cookies.py. The Next.js proxy and server code read
 * these names, so keep them identical on both sides.
 */
export const AUTH_COOKIES = {
  access: "access_token",
  refresh: "refresh_token",
} as const;

/**
 * Address of the Build platform, used by the app switcher in the header. Set NEXT_PUBLIC_BUILD_PLATFORM_URL
 * at build time (for example in the deploy workflow). Empty means Build is shown but unavailable.
 */
export const BUILD_PLATFORM_URL = process.env.NEXT_PUBLIC_BUILD_PLATFORM_URL ?? "";
