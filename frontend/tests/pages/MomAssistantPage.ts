import { expect, type Locator, type Page } from "@playwright/test";

/** /mom-assistant: upload or paste a transcript, then generate the MOM and the detailed summary. */
export class MomAssistantPage {
  readonly page: Page;
  readonly heading: Locator;
  readonly inputModeGroup: Locator;
  readonly uploadModeButton: Locator;
  readonly pasteModeButton: Locator;
  readonly fileInput: Locator;
  readonly transcriptTextarea: Locator;
  readonly generateButton: Locator;
  readonly outputTabs: Locator;
  readonly backButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.heading = page.getByRole("heading", { level: 1, name: "MOM Assistant" });
    this.inputModeGroup = page.getByRole("group", { name: "Transcript input" });
    this.uploadModeButton = this.inputModeGroup.getByRole("button", { name: "Upload files", exact: true });
    this.pasteModeButton = this.inputModeGroup.getByRole("button", { name: "Paste text", exact: true });
    this.fileInput = page.getByLabel("Choose meeting transcript files");
    this.transcriptTextarea = page.getByLabel("Meeting transcript text");
    this.generateButton = page.getByRole("button", { name: "Generate Meeting Minutes", exact: true });
    this.outputTabs = page.getByRole("group", { name: "Meeting output" });
    this.backButton = page.getByRole("button", { name: "Back", exact: true });
  }

  async goto(): Promise<void> {
    await this.page.goto("/mom-assistant");
    await expect(this.heading).toBeVisible();
  }

  /**
   * Notice banner shown after success or failure. Scoped to <main>, because Next.js adds its own
   * empty role="alert" route announcer outside the page content.
   */
  get notice(): Locator {
    const main = this.page.getByRole("main");
    return main.getByRole("alert").or(main.getByRole("status"));
  }

  removeFileButton(): Locator {
    return this.page.getByRole("button", { name: "Remove", exact: true });
  }

  outputTab(label: "Minutes of Meeting" | "Detailed Meeting Summary"): Locator {
    return this.outputTabs.getByRole("button", { name: label, exact: true });
  }

  downloadButton(label: "Word (.docx)" | "Markdown (.md)" | "JSON (.json)"): Locator {
    return this.page.getByRole("button", { name: label, exact: true });
  }
}
