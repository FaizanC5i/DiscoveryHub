import path from "node:path";
import { config as loadDotenv } from "dotenv";

// Test-only settings live in frontend/.env.test (git-ignored). Loaded here so every
// worker process sees the same values as playwright.config.ts.
loadDotenv({ path: path.resolve(__dirname, "..", "..", ".env.test"), quiet: true });

export const env = {
  /** Frontend under test. */
  baseURL: process.env.TEST_BASE_URL ?? "http://localhost:3001",
  /** FastAPI backend, called directly by API tests and cleanup. */
  apiURL: process.env.TEST_API_URL ?? "http://localhost:8000",
  email: process.env.TEST_EMAIL ?? "",
  password: process.env.TEST_PASSWORD ?? "",
  /** Enables tests that call the external AI agent. */
  runAi: process.env.TEST_RUN_AI === "true",
};

export function hasCredentials(): boolean {
  return env.email.length > 0 && env.password.length > 0;
}

/** Storage state written by the auth setup project. Holds the session cookies only. */
export const AUTH_STATE_PATH = path.resolve(__dirname, "..", "..", "playwright", ".auth", "user.json");

export const MISSING_CREDENTIALS_REASON =
  "TEST_EMAIL and TEST_PASSWORD are not set in frontend/.env.test. This signed-in test was skipped. See TESTING_GUIDE.md.";

export const AI_DISABLED_REASON =
  "AI-agent test. Set TEST_RUN_AI=true in frontend/.env.test to run it (slow, uses the external agent).";
