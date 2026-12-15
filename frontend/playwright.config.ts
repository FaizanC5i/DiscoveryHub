import path from "node:path";
import { config as loadDotenv } from "dotenv";
import { defineConfig, devices } from "@playwright/test";

// Test-only settings (backend URL, test account). The file is git-ignored; see .env.test.example.
loadDotenv({ path: path.resolve(__dirname, ".env.test"), quiet: true });

const BASE_URL = process.env.TEST_BASE_URL ?? "http://localhost:3001";
const isCI = !!process.env.CI;
const isLocalUrl = /localhost|127\.0\.0\.1/.test(BASE_URL);

export default defineConfig({
  testDir: "./tests",
  // Only *.spec.ts files are end-to-end tests. tests/theme.test.mts is a node:test unit test
  // (run by `npm test`), so Playwright must not load it.
  testMatch: "**/*.spec.ts",
  fullyParallel: true,
  forbidOnly: isCI,
  // One retry locally so a flaky failure leaves a trace; two in CI.
  retries: isCI ? 2 : 1,
  workers: isCI ? 2 : 3,
  timeout: 90_000,
  expect: { timeout: 15_000 },

  reporter: [["list"], ["html", { open: "never", outputFolder: "playwright-report" }]],
  outputDir: "test-results",

  globalSetup: "./tests/setup/global-setup.ts",
  globalTeardown: "./tests/teardown/global-teardown.ts",

  use: {
    baseURL: BASE_URL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
    actionTimeout: 15_000,
    navigationTimeout: 60_000,
  },

  projects: [
    // Signs in once and saves the session. The browser projects below depend on it.
    {
      name: "setup",
      testMatch: /.*\.setup\.ts/,
    },
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
      dependencies: ["setup"],
    },
    {
      // Tests tagged @login-attempt submit real login requests. The backend allows 5 per
      // minute per IP, so they run only in Chromium.
      name: "firefox",
      use: { ...devices["Desktop Firefox"] },
      dependencies: ["setup"],
      grepInvert: /@login-attempt/,
    },
    {
      name: "webkit",
      use: { ...devices["Desktop Safari"] },
      dependencies: ["setup"],
      grepInvert: /@login-attempt/,
    },
  ],

  // Starts this repo's dev server when the tests need one. An already-running server is reused.
  webServer: isLocalUrl
    ? {
        command: `npm run dev -- --port ${new URL(BASE_URL).port || "3001"}`,
        url: BASE_URL,
        reuseExistingServer: !isCI,
        timeout: 180_000,
        stdout: "ignore",
        stderr: "pipe",
      }
    : undefined,
});
