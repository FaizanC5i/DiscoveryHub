import { expect, test } from "../../fixtures";
import { AI_DISABLED_REASON, AUTH_STATE_PATH, env, hasCredentials, MISSING_CREDENTIALS_REASON } from "../../helpers/env";
import { recordWriteRequests } from "../../helpers/requests";
import { oversizedTranscript, SAMPLE_TRANSCRIPT_PATH, unsupportedFile } from "../../utils/files";

test.describe("MOM assistant (input checks, no AI call)", () => {
  test.skip(!hasCredentials(), MISSING_CREDENTIALS_REASON);
  test.use({ storageState: AUTH_STATE_PATH });

  test("renders the transcript input modes, with Generate disabled until input is given", async ({ momPage }) => {
    await momPage.goto();

    await expect(momPage.uploadModeButton).toHaveAttribute("aria-pressed", "true");
    await expect(momPage.pasteModeButton).toHaveAttribute("aria-pressed", "false");
    await expect(momPage.generateButton).toBeDisabled();
  });

  test("Paste text enables Generate only when the text is not blank", async ({ momPage }) => {
    await momPage.goto();
    await momPage.pasteModeButton.click();
    await expect(momPage.transcriptTextarea).toBeVisible();

    await momPage.transcriptTextarea.fill("   \n  ");
    await expect(momPage.generateButton).toBeDisabled();

    await momPage.transcriptTextarea.fill("Decision: ship the automated suite on Friday.");
    await expect(momPage.generateButton).toBeEnabled();
  });

  test("a transcript in an unsupported format is refused and not uploaded", async ({ page, momPage }) => {
    const uploads = recordWriteRequests(page, /\/api\/mom\//);
    await momPage.goto();

    await momPage.fileInput.setInputFiles(unsupportedFile("transcript.exe"));

    await expect(momPage.notice).toContainText("transcript.exe is not a supported transcript.");
    await expect(momPage.generateButton).toBeDisabled();
    expect(uploads).toEqual([]);
  });

  test("an empty transcript file is refused", async ({ momPage }) => {
    await momPage.goto();

    await momPage.fileInput.setInputFiles({ name: "empty.txt", mimeType: "text/plain", buffer: Buffer.alloc(0) });

    await expect(momPage.notice).toContainText("empty.txt is empty.");
    await expect(momPage.generateButton).toBeDisabled();
  });

  test("a transcript over 25 MB is refused", async ({ momPage }) => {
    await momPage.goto();

    await momPage.fileInput.setInputFiles(oversizedTranscript());

    await expect(momPage.notice).toContainText("larger than 25 MB.");
    await expect(momPage.generateButton).toBeDisabled();
  });

  test("removing the selected transcript disables Generate again", async ({ momPage }) => {
    await momPage.goto();
    await momPage.fileInput.setInputFiles(SAMPLE_TRANSCRIPT_PATH);
    await expect(momPage.generateButton).toBeEnabled();

    await momPage.removeFileButton().click();

    await expect(momPage.generateButton).toBeDisabled();
  });
});

test.describe("MOM assistant (AI agent, opt-in)", () => {
  test.skip(!hasCredentials(), MISSING_CREDENTIALS_REASON);
  test.skip(!env.runAi, AI_DISABLED_REASON);
  test.use({ storageState: AUTH_STATE_PATH });
  // Generation calls the external agent, which can take several minutes.
  test.setTimeout(300_000);

  test("pasted text produces Minutes of Meeting and a detailed summary that can be downloaded", async ({
    page,
    momPage,
  }) => {
    await momPage.goto();
    await momPage.pasteModeButton.click();
    await momPage.transcriptTextarea.fill(
      "Alex: We agreed the login flow is covered. Sam: I will fix the stale selector by Friday.",
    );

    await momPage.generateButton.click();

    await expect(momPage.notice).toContainText("Minutes of Meeting and detailed summary generated.", { timeout: 280_000 });
    await expect(momPage.outputTab("Minutes of Meeting")).toHaveAttribute("aria-pressed", "true");

    const downloadPromise = page.waitForEvent("download");
    await momPage.downloadButton("Word (.docx)").click();
    const download = await downloadPromise;
    expect(download.suggestedFilename().endsWith(".docx")).toBe(true);
  });

  test("an uploaded transcript also produces the detailed summary tab", async ({ momPage }) => {
    await momPage.goto();
    await momPage.fileInput.setInputFiles(SAMPLE_TRANSCRIPT_PATH);

    await momPage.generateButton.click();

    await expect(momPage.notice).toContainText("Minutes of Meeting and detailed summary generated.", { timeout: 280_000 });
    await momPage.outputTab("Detailed Meeting Summary").click();
    await expect(momPage.outputTab("Detailed Meeting Summary")).toHaveAttribute("aria-pressed", "true");
  });
});
