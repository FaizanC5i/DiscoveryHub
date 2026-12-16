import fs from "node:fs";
import { request } from "@playwright/test";
import { AUTH_STATE_PATH, env, hasCredentials } from "../helpers/env";
import { BackendApi } from "../helpers/backend-api";
import { refreshSession, type SessionState } from "../helpers/session";

/**
 * Runs once after all tests. Removes QA projects left behind by runs that crashed before their
 * fixture teardown ran. Only projects whose name starts with "[QA-AUTO]" are deleted.
 */
export default async function globalTeardown(): Promise<void> {
  if (!hasCredentials() || !fs.existsSync(AUTH_STATE_PATH)) return;

  // The stored session was written by the setup project and no test has used its refresh token,
  // so rotating it once here is safe. No extra login is needed.
  let session: SessionState;
  try {
    const stored = JSON.parse(fs.readFileSync(AUTH_STATE_PATH, "utf8")) as SessionState;
    if (!stored.cookies?.length) return;
    session = await refreshSession(stored);
  } catch (error) {
    console.warn(`[teardown] could not refresh the test session, cleanup skipped: ${(error as Error).message}`);
    return;
  }

  const context = await request.newContext({ baseURL: env.apiURL, storageState: session });
  try {
    const removed = await new BackendApi(context).deleteQaProjects();
    console.log(`[teardown] removed ${removed} leftover QA project(s)`);
  } catch (error) {
    console.warn(`[teardown] could not clean up QA projects: ${(error as Error).message}`);
  } finally {
    await context.dispose();
  }
}
