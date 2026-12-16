import { request, type APIRequestContext, type APIResponse, type Cookie } from "@playwright/test";
import { env } from "./env";

/**
 * A saved session: the cookies the backend set (access_token, refresh_token). Same shape as
 * Playwright's storageState, so it can be passed to a browser context or an API context.
 */
export type SessionState = Awaited<ReturnType<APIRequestContext["storageState"]>>;

export const EMPTY_SESSION: SessionState = { cookies: [], origins: [] };

/** The backend allows 5 logins per minute per IP. A 429 means: wait for the window to reset. */
const LOGIN_WINDOW_MS = 65_000;
const LOGIN_ATTEMPTS = 4;

const REFRESH_COOKIE = "refresh_token";

/** The backend's error code only (for example REFRESH_REUSED). Never the token or the message body. */
async function errorCode(response: APIResponse): Promise<string> {
  try {
    const body = (await response.json()) as { detail?: { code?: unknown } };
    return typeof body.detail?.code === "string" ? body.detail.code : "no error code";
  } catch {
    return "no error code";
  }
}

export function refreshTokenOf(cookies: Cookie[]): string | undefined {
  return cookies.find((cookie) => cookie.name === REFRESH_COOKIE)?.value;
}

/**
 * Logs in through the real login endpoint. Waits out the rate-limit window on HTTP 429.
 */
export async function loginForSession(): Promise<SessionState> {
  const api = await request.newContext({ baseURL: env.apiURL });
  try {
    for (let attempt = 1; attempt <= LOGIN_ATTEMPTS; attempt++) {
      const response = await api.post("/api/auth/login", {
        data: { email: env.email, password: env.password },
      });
      if (response.ok()) {
        return await api.storageState();
      }
      if (response.status() !== 429) {
        // The body is not included: it must never reveal details of the account.
        throw new Error(`Test sign-in failed with HTTP ${response.status()}. Check TEST_EMAIL and TEST_PASSWORD.`);
      }
      await new Promise((resolve) => setTimeout(resolve, LOGIN_WINDOW_MS));
    }
    throw new Error("Test sign-in is still rate-limited after several attempts. See TESTING_GUIDE.md.");
  } finally {
    await api.dispose();
  }
}

/**
 * Rotates a session. The backend issues a new refresh token and invalidates the old one, and
 * reusing the old one revokes every session of the user. The caller must replace its copy with the
 * returned state and never send the old one again.
 */
export async function refreshSession(state: SessionState): Promise<SessionState> {
  const api = await request.newContext({ baseURL: env.apiURL, storageState: state });
  try {
    const response = await api.post("/api/auth/refresh");
    if (!response.ok()) {
      throw new Error(`Session refresh failed with HTTP ${response.status()} (${await errorCode(response)}).`);
    }
    return await api.storageState();
  } finally {
    await api.dispose();
  }
}

/**
 * Owns the one live session of a Playwright worker. Refresh tokens are single-use, so a worker
 * keeps exactly one token chain: each signed-in test rotates it before starting, and the browser's
 * rotated cookies are taken back at the end of the test. Tests in one worker run one at a time, so
 * the chain is never used from two places at once. Workers never share a chain.
 */
export class SessionHolder {
  private state: SessionState | undefined;

  /** The current session. Logs in the first time it is needed. */
  async current(): Promise<SessionState> {
    if (!this.state) {
      this.state = await loginForSession();
    }
    return this.state;
  }

  /** Rotates the session and returns the new one. Called before every signed-in test. */
  async rotate(): Promise<SessionState> {
    const state = await this.current();
    this.state = await refreshSession(state);
    return this.state;
  }

  /** Takes the cookies the browser holds at the end of a test, if they carry a refresh token. */
  adopt(cookies: Cookie[]): void {
    if (refreshTokenOf(cookies)) {
      this.state = { cookies, origins: [] };
    }
  }
}
