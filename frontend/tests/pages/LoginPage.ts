import { expect, type Locator, type Page } from "@playwright/test";

/**
 * The sign-in screen at /login. It opens on a welcome hero. "Get Started" reveals the
 * sign-in panel (region "Sign in to your AI workspace"). Everything is scoped to that
 * panel so hidden sign-up fields never match.
 */
export class LoginPage {
  readonly page: Page;
  readonly getStartedButton: Locator;
  readonly signInPanel: Locator;
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly signInButton: Locator;
  readonly showPasswordButton: Locator;
  readonly microsoftButton: Locator;
  readonly forgotPasswordLink: Locator;
  readonly alert: Locator;

  constructor(page: Page) {
    this.page = page;
    this.getStartedButton = page.getByRole("button", { name: "Get Started", exact: true });
    this.signInPanel = page.getByRole("region", { name: "Sign in to your AI workspace" });
    this.emailInput = this.signInPanel.getByLabel("Email address");
    this.passwordInput = this.signInPanel.getByLabel("Password", { exact: true });
    this.signInButton = this.signInPanel.getByRole("button", { name: "Sign in", exact: true });
    this.showPasswordButton = this.signInPanel.getByRole("button", { name: /^(Show|Hide) password$/ });
    this.microsoftButton = this.signInPanel.getByRole("button", { name: "Sign in with Microsoft" });
    this.forgotPasswordLink = this.signInPanel.getByRole("link", { name: "Forgot password?" });
    this.alert = this.signInPanel.getByRole("alert");
  }

  async goto(): Promise<void> {
    await this.page.goto("/login");
  }

  /** Opens the sign-in panel if the hero is still showing. Safe to call either way. */
  async openSignIn(): Promise<void> {
    if (await this.getStartedButton.isVisible()) {
      await this.getStartedButton.click();
    }
    await expect(this.emailInput).toBeVisible();
    // The panel slides in after "Get Started". Wait until it is fully on screen before typing.
    await expect(this.emailInput).toBeInViewport({ ratio: 1 });
    await expect(this.signInButton).toBeInViewport({ ratio: 1 });
  }

  /**
   * Fills both fields and checks the values stuck. The page hydrates after the panel opens, and a
   * field can lose input while React re-renders, so the fill is retried until both values match.
   */
  async fillCredentials(email: string, password: string): Promise<void> {
    await expect(async () => {
      await this.emailInput.fill(email);
      await this.passwordInput.fill(password);
      await expect(this.emailInput).toHaveValue(email);
      await expect(this.passwordInput).toHaveValue(password);
    }).toPass({ timeout: 30_000 });
  }

  async submit(): Promise<void> {
    await this.signInButton.click();
  }

  async signIn(email: string, password: string): Promise<void> {
    await this.fillCredentials(email, password);
    await this.submit();
  }

  fieldError(message: string): Locator {
    return this.signInPanel.getByText(message, { exact: true });
  }
}
