import fs from "node:fs";
import { request } from "@playwright/test";
import { AUTH_STATE_PATH, env, hasCredentials } from "../helpers/env";
import { BackendApi } from "../helpers/backend-api";

/**
 * Runs once after all tests. Removes QA projects left behind by runs that crashed before their
 * fixture teardown ran. Only projects whose name starts with "[QA-AUTO]" are deleted.
 */
export default async function globalTeardown(): Promise<void> {
  if (!hasCredentials() || !fs.existsSync(AUTH_STATE_PATH)) return;

  const context = await request.newContext({ baseURL: env.apiURL, storageState: AUTH_STATE_PATH });
  try {
    const removed = await new BackendApi(context).deleteQaProjects();
    console.log(`[teardown] removed ${removed} leftover QA project(s)`);
  } catch (error) {
    console.warn(`[teardown] could not clean up QA projects: ${(error as Error).message}`);
  } finally {
    await context.dispose();
  }
}
