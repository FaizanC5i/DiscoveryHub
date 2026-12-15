import { expect, type Locator, type Page } from "@playwright/test";

/**
 * Global header on every signed-in page: platform switcher, theme toggle, user name, Sign out.
 * Matches components/layout/AppHeader.tsx and PlatformSwitcher.tsx.
 */
export class AppHeader {
  readonly page: Page;
  readonly header: Locator;
  readonly platformSwitcher: Locator;
  readonly platformMenu: Locator;
  readonly signOutButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.header = page.getByRole("banner");
    this.platformSwitcher = this.header.getByRole("button", { name: "Discovery Platform" });
    this.platformMenu = page.getByRole("menu", { name: "Switch application" });
    this.signOutButton = this.header.getByRole("button", { name: "Sign out", exact: true });
  }

  async openPlatformMenu(): Promise<void> {
    await this.platformSwitcher.click();
    await expect(this.platformMenu).toBeVisible();
  }

  discoveryMenuItem(): Locator {
    return this.platformMenu.getByRole("menuitem", { name: "Discovery Platform" });
  }

  buildMenuItem(): Locator {
    return this.platformMenu.getByRole("menuitem", { name: "Build Platform" });
  }

  async signOut(): Promise<void> {
    await this.signOutButton.click();
  }

  userName(name: string): Locator {
    return this.header.getByText(name, { exact: true });
  }
}
