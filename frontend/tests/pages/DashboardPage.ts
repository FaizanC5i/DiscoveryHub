import { expect, type Locator, type Page } from "@playwright/test";

/** /dashboard: greeting, Recent projects list, Quick Access cards. */
export class DashboardPage {
  readonly page: Page;
  readonly greeting: Locator;
  readonly recentProjects: Locator;
  readonly openWorkspaceLinks: Locator;
  readonly createProjectButton: Locator;
  readonly quickAccess: Locator;

  constructor(page: Page) {
    this.page = page;
    this.greeting = page.getByRole("heading", { level: 1, name: /Welcome back/ });
    this.recentProjects = page.getByRole("region", { name: "Recent projects" });
    this.openWorkspaceLinks = this.recentProjects.getByRole("link", { name: "Open workspace" });
    this.createProjectButton = page.getByRole("button", { name: "Create New Project" });
    this.quickAccess = page.getByRole("region", { name: "Quick Access" });
  }

  async goto(): Promise<void> {
    await this.page.goto("/dashboard");
    await expect(this.greeting).toBeVisible();
  }

  /** The list item for one project card, found by its visible name. */
  projectCard(projectName: string): Locator {
    return this.recentProjects
      .getByRole("listitem")
      .filter({ has: this.page.getByRole("heading", { name: projectName, level: 3 }) });
  }

  quickAccessLink(title: string): Locator {
    return this.quickAccess.getByRole("link", { name: new RegExp(title) });
  }
}
