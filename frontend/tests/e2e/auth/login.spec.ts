import { expect, test } from "../../fixtures";
import { env, hasCredentials, MISSING_CREDENTIALS_REASON } from "../../helpers/env";
import { recordWriteRequests } from "../../helpers/requests";
import { unknownEmail } from "../../utils/names";

const ANONYMOUS = { cookies: [], origins: [] };

test.describe("sign-in page (anonymous visitor)", () => {
  test.use({ storageState: ANONYMOUS });

  test("opens on the welcome hero and reveals the sign-in form", async ({ page, loginPage }) => {
    await loginPage.goto();

    await expect(page.getByRole("heading", { name: "From discovery to delivery, powered by AI." })).toBeVisible();
    await expect(loginPage.getStartedButton).toBeVisible();

    await loginPage.openSignIn();

    await expect(page.getByRole("heading", { name: "Sign in to your AI workspace" })).toBeVisible();
    await expect(loginPage.emailInput).toBeVisible();
    await expect(loginPage.passwordInput).toBeVisible();
    await expect(loginPage.signInButton).toBeVisible();
    await expect(loginPage.forgotPasswordLink).toBeVisible();
    await expect(loginPage.microsoftButton).toBeVisible();
  });

  test("root path redirects to the sign-in page", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/login$/);
  });

  test("submitting an empty form shows both required-field errors and sends no request", async ({
    page,
    loginPage,
  }) => {
    const loginRequests = recordWriteRequests(page, /\/api\/auth\/login/);
    await loginPage.goto();
    await loginPage.openSignIn();

    await loginPage.submit();

    await expect(loginPage.fieldError("Enter your email address.")).toBeVisible();
    await expect(loginPage.fieldError("Enter your password.")).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
    expect(loginRequests).toEqual([]);
  });

  test("a malformed email is rejected before any request is sent", async ({ page, loginPage }) => {
    const loginRequests = recordWriteRequests(page, /\/api\/auth\/login/);
    await loginPage.goto();
    await loginPage.openSignIn();

    await loginPage.fillCredentials("not-an-email", "SomePassword1");
    await loginPage.submit();

    await expect(loginPage.fieldError("Enter a valid email address.")).toBeVisible();
    expect(loginRequests).toEqual([]);
  });

  test("the show/hide password button toggles the password's visibility", async ({ loginPage }) => {
    await loginPage.goto();
    await loginPage.openSignIn();
    await loginPage.passwordInput.fill("VisibleCheck1");

    await expect(loginPage.passwordInput).toHaveAttribute("type", "password");
    // Retry the click until the toggle has taken effect. A click can land before React attaches its handler.
    await expect(async () => {
      await loginPage.showPasswordButton.click();
      await expect(loginPage.passwordInput).toHaveAttribute("type", "text", { timeout: 1_000 });
    }).toPass();
    await expect(loginPage.showPasswordButton).toHaveAttribute("aria-pressed", "true");

    await loginPage.showPasswordButton.click();
    await expect(loginPage.passwordInput).toHaveAttribute("type", "password");
  });

  test("the Forgot password link opens the reset request page", async ({ page, loginPage }) => {
    await loginPage.goto();
    await loginPage.openSignIn();
    // A valid email first: leaving an empty focused field would show an error that shifts the link while clicking.
    await loginPage.emailInput.fill("qa-reset@example.com");

    await Promise.all([page.waitForURL(/\/forgot-password$/, { timeout: 45_000 }), loginPage.forgotPasswordLink.click()]);

    await expect(page).toHaveURL(/\/forgot-password$/);
    await expect(page.getByRole("heading", { name: "Forgot your password?" })).toBeVisible();
  });
});

test.describe("sign-up page (anonymous visitor)", () => {
  test.use({ storageState: ANONYMOUS });

  test("renders the name, email and password fields", async ({ page }) => {
    await page.goto("/signup");

    await expect(page.getByRole("heading", { name: "Create your account" })).toBeVisible();
    await expect(page.getByLabel("Full name")).toBeVisible();
    await expect(page.getByLabel("Email address")).toBeVisible();
    await expect(page.getByLabel("Password", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Confirm password")).toBeVisible();
  });

  test("submitting an empty sign-up form shows field errors and sends no request", async ({ page }) => {
    const signUpRequests = recordWriteRequests(page, /\/api\/auth\/signup/);
    await page.goto("/signup");

    await page.getByRole("button", { name: "Create Account", exact: true }).click();

    await expect(page.getByText("Enter your name.", { exact: true })).toBeVisible();
    await expect(page.getByText("Enter your email address.", { exact: true })).toBeVisible();
    await expect(page.getByText("Create a password.", { exact: true })).toBeVisible();
    await expect(page.getByText("Confirm your password.", { exact: true })).toBeVisible();
    expect(signUpRequests).toEqual([]);
  });

  test("mismatched passwords are rejected before any request is sent", async ({ page }) => {
    const signUpRequests = recordWriteRequests(page, /\/api\/auth\/signup/);
    await page.goto("/signup");

    await page.getByLabel("Full name").fill("QA Validation");
    await page.getByLabel("Email address").fill("qa-validation@example.com");
    await page.getByLabel("Password", { exact: true }).fill("Abcdef12");
    await page.getByLabel("Confirm password").fill("Abcdef13");
    await page.getByRole("button", { name: "Create Account", exact: true }).click();

    await expect(page.getByText("Passwords do not match.", { exact: true })).toBeVisible();
    expect(signUpRequests).toEqual([]);
  });
});

test.describe("protected pages and unknown routes (anonymous visitor)", () => {
  test.use({ storageState: ANONYMOUS });

  for (const path of ["/dashboard", "/mom-assistant", "/projects/1/overview"]) {
    test(`${path} redirects to the sign-in page without a session`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveURL(/\/login$/);
      await expect(page.getByRole("button", { name: "Get Started", exact: true })).toBeVisible();
    });
  }

  test("an unknown route shows the not-found page", async ({ page }) => {
    const response = await page.goto("/this-route-does-not-exist-qa");

    expect(response?.status()).toBe(404);
    await expect(page.getByText("This page could not be found.")).toBeVisible();
  });
});

test.describe("sign-in against the real backend", () => {
  test.use({ storageState: ANONYMOUS });
  // Each test below sends a real login request. The backend allows 5 per minute per IP, so these
  // are tagged @login-attempt and run only in Chromium (see playwright.config.ts).

  test("@login-attempt an unknown email offers to create an account", async ({ page, loginPage }) => {
    const email = unknownEmail();
    await loginPage.goto();
    await loginPage.openSignIn();

    await loginPage.signIn(email, "NotARealPassword1");

    await expect(loginPage.alert).toContainText(`No account exists for ${email}.`);
    await loginPage.alert.getByRole("button", { name: "Create an account" }).click();

    // The sign-up panel opens with the address already filled in.
    await expect(page.getByRole("heading", { name: "Create your account" })).toBeVisible();
    await expect(page.getByLabel("Email address")).toHaveValue(email);
  });

  test("@login-attempt a wrong password shows the backend message and stays on sign-in", async ({
    page,
    loginPage,
    startChoice,
  }) => {
    test.skip(!hasCredentials(), MISSING_CREDENTIALS_REASON);
    await loginPage.goto();
    await loginPage.openSignIn();

    await loginPage.signIn(env.email, "WrongPassword-QA-1");

    await expect(loginPage.alert).toContainText("Incorrect email or password");
    await expect(page).toHaveURL(/\/login$/);
    await expect(startChoice.dialog).toHaveCount(0);
  });
});
