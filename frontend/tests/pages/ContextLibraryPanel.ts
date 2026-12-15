import { expect, type Locator, type Page } from "@playwright/test";
import type { UploadPayload } from "../utils/files";

/**
 * The "Context library" on a project workspace: Add Files, Add Note, the source search box and
 * the "Project sources" list. Uploads and notes go to the real backend.
 */
export class ContextLibraryPanel {
  readonly page: Page;
  readonly root: Locator;
  readonly addFilesButton: Locator;
  readonly addNoteButton: Locator;
  readonly fileInput: Locator;
  readonly searchInput: Locator;
  readonly alert: Locator;

  constructor(page: Page) {
    this.page = page;
    this.root = page.getByLabel("Context library");
    this.addFilesButton = this.root.getByRole("button", { name: "Add Files", exact: true });
    this.addNoteButton = this.root.getByRole("button", { name: "Add Note", exact: true });
    this.fileInput = this.root.locator('input[type="file"]');
    this.searchInput = this.root.getByRole("searchbox", { name: "Search sources" });
    this.alert = this.root.getByRole("alert");
  }

  /** The list row for one source, found by its title. */
  source(title: string): Locator {
    return this.root.getByRole("listitem").filter({ hasText: title });
  }

  async expectSourceVisible(title: string): Promise<void> {
    await expect(this.source(title).first()).toBeVisible({ timeout: 30_000 });
  }

  /** Chooses files through the hidden file input, as the Add Files button does. Paths or in-memory payloads. */
  async uploadFiles(files: string | string[] | UploadPayload | UploadPayload[]): Promise<void> {
    await this.fileInput.setInputFiles(files);
  }
}
