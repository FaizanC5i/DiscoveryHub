import { expect, type Locator, type Page } from "@playwright/test";

/**
 * "Where would you like to start?" dialog. It appears after a successful sign-in and
 * offers two platforms. Discover goes to /dashboard. Build is shown but does not navigate
 * yet (see features/onboarding/components/StartChoiceModal.tsx).
 */
export class StartChoiceModal {
  readonly dialog: Locator;
  readonly discoverButton: Locator;
  readonly buildCard: Locator;
  readonly closeButton: Locator;

  constructor(page: Page) {
    this.dialog = page.getByRole("dialog", { name: "Where would you like to start?" });
    this.discoverButton = this.dialog.getByRole("button", { name: /Discover/ });
    this.buildCard = this.dialog.getByText("Build", { exact: true });
    this.closeButton = this.dialog.getByRole("button", { name: "Close", exact: true });
  }

  async expectOpen(): Promise<void> {
    await expect(this.dialog).toBeVisible();
  }

  async chooseDiscover(): Promise<void> {
    await this.discoverButton.click();
  }
}
