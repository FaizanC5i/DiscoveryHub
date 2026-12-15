import { expect, type Locator, type Page } from "@playwright/test";

export interface ProjectFormValues {
  name?: string;
  description?: string;
  startDate?: string;
  endDate?: string;
}

/**
 * Create and edit dialog (features/projects/components/ProjectFormModal.tsx). Create mode is
 * titled "Create a new project" with a "Continue" button. Edit mode is titled "Edit project"
 * with "Save changes". Both share the same field labels, so each dialog is scoped separately.
 */
export class ProjectFormDialog {
  readonly page: Page;
  readonly createDialog: Locator;
  readonly editDialog: Locator;
  readonly continueButton: Locator;
  readonly saveChangesButton: Locator;
  readonly cancelButton: Locator;
  readonly browseFilesButton: Locator;
  readonly fileInput: Locator;

  constructor(page: Page) {
    this.page = page;
    this.createDialog = page.getByRole("dialog", { name: "Create a new project" });
    this.editDialog = page.getByRole("dialog", { name: "Edit project" });
    this.continueButton = this.createDialog.getByRole("button", { name: "Continue", exact: true });
    this.saveChangesButton = this.editDialog.getByRole("button", { name: "Save changes", exact: true });
    this.cancelButton = this.createDialog.getByRole("button", { name: "Cancel", exact: true });
    this.browseFilesButton = this.createDialog.getByRole("button", { name: "Browse Files", exact: true });
    this.fileInput = this.createDialog.locator('input[type="file"]');
  }

  /** Field locators for whichever dialog is open. */
  fields(mode: "create" | "edit") {
    const dialog = mode === "create" ? this.createDialog : this.editDialog;
    return {
      name: dialog.getByLabel("Project name"),
      description: dialog.getByLabel("Project description"),
      startDate: dialog.getByLabel("Start date"),
      endDate: dialog.getByLabel("End date"),
      error: (message: string) => dialog.getByText(message, { exact: true }),
    };
  }

  async expectCreateOpen(): Promise<void> {
    await expect(this.createDialog).toBeVisible();
  }

  async fillForm(mode: "create" | "edit", values: ProjectFormValues): Promise<void> {
    const fields = this.fields(mode);
    if (values.name !== undefined) await fields.name.fill(values.name);
    if (values.description !== undefined) await fields.description.fill(values.description);
    if (values.startDate !== undefined) await fields.startDate.fill(values.startDate);
    if (values.endDate !== undefined) await fields.endDate.fill(values.endDate);
  }
}
