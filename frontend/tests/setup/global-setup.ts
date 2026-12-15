import type { FullConfig } from "@playwright/test";
import { env } from "../helpers/env";

/** Pages that are public, so they can be warmed before any test is signed in. */
const PUBLIC_PAGES = ["/login", "/signup", "/forgot-password", "/reset-password"];

/**
 * Runs once before every project.
 *
 * 1. Fails fast with a clear message when the FastAPI backend is down, instead of letting dozens
 *    of tests time out one at a time. Any HTTP answer below 500 counts as "up" (/api/auth/me is
 *    expected to answer 401 to an anonymous caller).
 * 2. Requests the public pages once. The dev server compiles each route on its first request,
 *    which can take longer than an assertion timeout. Warming them here keeps that cost out of the tests.
 */
export default async function globalSetup(_config: FullConfig): Promise<void> {
  let status: number;
  try {
    const response = await fetch(`${env.apiURL}/api/auth/me`, { signal: AbortSignal.timeout(10_000) });
    status = response.status;
  } catch (error) {
    throw new Error(
      `The FastAPI backend is not reachable at ${env.apiURL} (${(error as Error).message}). ` +
        "Start it first, for example: cd backend && uvicorn app.main:app --port 8000. See TESTING_GUIDE.md.",
    );
  }
  if (status >= 500) {
    throw new Error(`The FastAPI backend at ${env.apiURL} answered with HTTP ${status}. Check its console output.`);
  }

  for (const path of PUBLIC_PAGES) {
    try {
      await fetch(`${env.baseURL}${path}`, { redirect: "manual", signal: AbortSignal.timeout(180_000) });
    } catch {
      // The frontend may not be ready yet. Playwright's webServer check reports that case clearly.
    }
  }
}
