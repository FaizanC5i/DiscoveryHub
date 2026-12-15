import { expect, type Locator, type Page } from "@playwright/test";

/**
 * A project's workspace. Shell: Home link, the "Project sections" tabs (Overview, Discovery Hub,
 * Artifact Studio), then the project's own content. Edit and Delete live on the overview.
 */
export class ProjectOverviewPage {
  readonly page: Page;
  readonly homeLink: Locator;
  readonly sectionTabs: Locator;
  readonly editButton: Locator;
  readonly deleteButton: Locator;
  readonly deleteDialog: Locator;
  readonly confirmDeleteButton: Locator;
  readonly cancelDeleteButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.homeLink = page.getByRole("link", { name: "Home", exact: true });
    this.sectionTabs = page.getByRole("navigation", { name: "Project sections" });
    this.editButton = page.getByRole("button", { name: "Edit", exact: true });
    this.deleteButton = page.getByRole("button", { name: "Delete", exact: true });
    this.deleteDialog = page.getByRole("dialog", { name: "Delete this project?" });
    this.confirmDeleteButton = this.deleteDialog.getByRole("button", { name: "Delete project", exact: true });
    this.cancelDeleteButton = this.deleteDialog.getByRole("button", { name: "Cancel", exact: true });
  }

  async goto(projectId: number, section: "overview" | "discovery" | "studio" = "overview"): Promise<void> {
    await this.page.goto(`/projects/${projectId}/${section}`);
  }

  tab(label: "Overview" | "Discovery Hub" | "Artifact Studio"): Locator {
    return this.sectionTabs.getByRole("link", { name: label, exact: true });
  }

  /** The project name appears in the page header and summary card. Any visible match is enough. */
  async expectProjectNamed(name: string): Promise<void> {
    await expect(this.page.getByText(name, { exact: true }).first()).toBeVisible();
  }

  async openDelete(): Promise<void> {
    await this.deleteButton.click();
    await expect(this.deleteDialog).toBeVisible();
  }
}
