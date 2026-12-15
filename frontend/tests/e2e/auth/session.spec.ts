import type { Page } from "@playwright/test";
import { expect, test } from "../../fixtures";
import { AUTH_STATE_PATH, hasCredentials, MISSING_CREDENTIALS_REASON, env } from "../../helpers/env";
import type { LoginPage } from "../../pages/LoginPage";
import { StartChoiceModal } from "../../pages/StartChoiceModal";

const ANONYMOUS = { cookies: [], origins: [] };
const SESSION_COOKIES = ["access_token", "refresh_token"];

/** Signs in through the real form in a fresh browser context, for tests that change the session. */
async function signInFresh(page: Page, loginPage: LoginPage): Promise<void> {
  await loginPage.goto();
  await loginPage.openSignIn();
  await loginPage.signIn(env.email, env.password);
  const startChoice = new StartChoiceModal(page);
  await startChoice.expectOpen();
  await startChoice.chooseDiscover();
  await expect(page).toHaveURL(/\/dashboard$/);
}

test.describe("signed-in session (shared session)", () => {
  test.skip(!hasCredentials(), MISSING_CREDENTIALS_REASON);
  test.use({ storageState: AUTH_STATE_PATH });

  test("the session survives a full page reload", async ({ page, dashboardPage }) => {
    await dashboardPage.goto();

    await page.reload();

    await expect(dashboardPage.greeting).toBeVisible();
    await expect(page).toHaveURL(/\/dashboard$/);
  });

  test("the session is shared with a new tab in the same browser", async ({ page, dashboardPage }) => {
    await dashboardPage.goto();

    const newTab = await page.context().newPage();
    await newTab.goto("/dashboard");

    await expect(newTab.getByRole("heading", { level: 1, name: /Welcome back/ })).toBeVisible();
    await newTab.close();
  });

  test("a signed-in user's name is shown in the header", async ({ dashboardPage, appHeader, api }) => {
    const user = await api.currentUser();
    await dashboardPage.goto();

    await expect(appHeader.userName(user.name)).toBeVisible();
  });

});

test.describe("sign-out and token refresh (own session, @login-attempt)", () => {
  test.skip(!hasCredentials(), MISSING_CREDENTIALS_REASON);
  // These tests log in themselves. Signing out or rotating the token here would otherwise invalidate
  // the session shared by the other tests, so they must not use the shared storage state.
  test.use({ storageState: ANONYMOUS });

  test("@login-attempt an expired access token is refreshed without signing in again", async ({
    page,
    context,
    loginPage,
    dashboardPage,
  }) => {
    await signInFresh(page, loginPage);
    await dashboardPage.goto();

    // The access token lasts 15 minutes. Removing it simulates expiry, while the refresh token stays valid.
    await context.clearCookies({ name: "access_token" });
    await page.goto("/dashboard");

    await expect(dashboardPage.greeting).toBeVisible();
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect
      .poll(async () => (await context.cookies()).some((cookie) => cookie.name === "access_token"))
      .toBe(true);
  });

  test("@login-attempt signing out ends the session and blocks protected pages", async ({
    page,
    context,
    loginPage,
    dashboardPage,
    appHeader,
  }) => {
    await signInFresh(page, loginPage);
    await dashboardPage.goto();

    await appHeader.signOut();

    await expect(page).toHaveURL(/\/login$/);
    await expect
      .poll(async () => (await context.cookies()).map((cookie) => cookie.name).filter((name) => SESSION_COOKIES.includes(name)))
      .toEqual([]);

    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login$/);
  });
});
