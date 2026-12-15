import fs from "node:fs";
import path from "node:path";
import { expect, test as setup } from "@playwright/test";
import { LoginPage } from "../pages/LoginPage";
import { StartChoiceModal } from "../pages/StartChoiceModal";
import { AUTH_STATE_PATH, env, hasCredentials, MISSING_CREDENTIALS_REASON } from "../helpers/env";

/**
 * Signs in once, through the real login form, and saves the session cookies to
 * playwright/.auth/user.json. Every signed-in test reuses that file, so the suite makes a single
 * login request per run. The backend allows only 5 login attempts per minute per IP.
 *
 * Without credentials the file is written empty and the signed-in tests skip with a reason.
 */
setup("authenticate the test user", async ({ page }) => {
  fs.mkdirSync(path.dirname(AUTH_STATE_PATH), { recursive: true });

  if (!hasCredentials()) {
    fs.writeFileSync(AUTH_STATE_PATH, JSON.stringify({ cookies: [], origins: [] }, null, 2));
    console.warn(`[auth setup] ${MISSING_CREDENTIALS_REASON}`);
    return;
  }

  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.openSignIn();
  await loginPage.signIn(env.email, env.password);

  const startChoice = new StartChoiceModal(page);
  await startChoice.expectOpen();
  await startChoice.chooseDiscover();

  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("heading", { level: 1, name: /Welcome back/ })).toBeVisible();

  // Warm the other signed-in routes so the first test that opens them does not pay the dev-server compile cost.
  await page.goto("/mom-assistant");
  await expect(page.getByRole("heading", { level: 1, name: "MOM Assistant" })).toBeVisible();

  await page.context().storageState({ path: AUTH_STATE_PATH });
});
