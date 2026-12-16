import { expect, test } from "../../fixtures";
import { AUTH_STATE_PATH, hasCredentials, MISSING_CREDENTIALS_REASON } from "../../helpers/env";
import type { BackendApi } from "../../helpers/backend-api";
import { recordWriteRequests } from "../../helpers/requests";
import { uniqueName } from "../../utils/names";
import {
  emptyFile,
  oversizedDocument,
  sampleDocumentPayload,
  SAMPLE_DOCUMENT_PATH,
  unsupportedFile,
} from "../../utils/files";

const SOURCE_WRITE_URL = /\/api\/projects\/\d+\/sources/;

/**
 * Waits until the backend has saved the file. The UI shows a pending row while the upload request
 * is still in flight, so that row alone does not mean the file is stored.
 */
async function expectSavedSource(api: BackendApi, projectId: number, filename: string): Promise<void> {
  await expect
    .poll(async () => (await api.listSources(projectId)).map((source) => source.original_filename), { timeout: 60_000 })
    .toContain(filename);
}

test.describe("project documents and notes (context library)", () => {
  test.skip(!hasCredentials(), MISSING_CREDENTIALS_REASON);
  test.use({ storageState: AUTH_STATE_PATH });

  test.beforeEach(async ({ seededProject, projectOverview, contextLibrary }) => {
    await projectOverview.goto(seededProject.id);
    await expect(contextLibrary.addFilesButton).toBeVisible();
  });

  test("uploading a supported Markdown document lists it and the backend stores it", async ({
    seededProject,
    contextLibrary,
    api,
  }) => {
    await contextLibrary.uploadFiles(SAMPLE_DOCUMENT_PATH);

    // The file first appears as a pending row while the request is in flight. Wait until the
    // backend has saved it, instead of trusting the pending row.
    await expect
      .poll(async () => (await api.listSources(seededProject.id)).map((source) => source.original_filename), {
        timeout: 60_000,
      })
      .toContain("project-notes.md");

    // Once saved, the file is in the project's sources, and its status badge shows the processing state.
    await contextLibrary.expectSourceVisible("project-notes");
    await expect(contextLibrary.source("project-notes").first()).toContainText(
      /Processing|Uploaded|Processed|Failed/,
    );
  });

  test("an unsupported file type is refused and never sent to the backend", async ({
    page,
    seededProject,
    contextLibrary,
    api,
  }) => {
    const uploads = recordWriteRequests(page, SOURCE_WRITE_URL);

    await contextLibrary.uploadFiles(unsupportedFile());

    await expect(contextLibrary.alert).toContainText("malware-sample.exe is not a supported file type.");
    expect(uploads).toEqual([]);
    expect(await api.listSources(seededProject.id)).toHaveLength(0);
  });

  test("an empty file is refused and never sent to the backend", async ({ page, contextLibrary }) => {
    const uploads = recordWriteRequests(page, SOURCE_WRITE_URL);

    await contextLibrary.uploadFiles(emptyFile());

    await expect(contextLibrary.alert).toContainText("empty-notes.md is empty.");
    expect(uploads).toEqual([]);
  });

  test("a file over 20 MB is refused and never sent to the backend", async ({ page, contextLibrary }) => {
    const uploads = recordWriteRequests(page, SOURCE_WRITE_URL);

    await contextLibrary.uploadFiles(oversizedDocument());

    await expect(contextLibrary.alert).toContainText("too-large.pdf is larger than 20 MB.");
    expect(uploads).toEqual([]);
  });

  test("a mixed selection uploads the valid file and refuses the invalid one", async ({
    seededProject,
    contextLibrary,
    api,
  }) => {
    await contextLibrary.uploadFiles([unsupportedFile(), sampleDocumentPayload()]);

    await expect(contextLibrary.alert).toContainText("malware-sample.exe is not a supported file type.");
    await expectSavedSource(api, seededProject.id, "project-notes.md");
    await contextLibrary.expectSourceVisible("project-notes");
  });

  test("removing an uploaded document deletes it from the project", async ({
    seededProject,
    contextLibrary,
    api,
  }) => {
    await contextLibrary.uploadFiles(SAMPLE_DOCUMENT_PATH);
    await expectSavedSource(api, seededProject.id, "project-notes.md");
    await contextLibrary.expectSourceVisible("project-notes");

    await contextLibrary.source("project-notes").first().getByRole("button", { name: "Remove", exact: true }).click();

    await expect(contextLibrary.source("project-notes")).toHaveCount(0);
    const sources = await api.listSources(seededProject.id);
    expect(sources.some((source) => source.original_filename === "project-notes.md")).toBe(false);
  });

  test("search narrows the sources by title and an unmatched query shows none", async ({
    seededProject,
    contextLibrary,
    api,
  }) => {
    await contextLibrary.uploadFiles(SAMPLE_DOCUMENT_PATH);
    await expectSavedSource(api, seededProject.id, "project-notes.md");
    await contextLibrary.expectSourceVisible("project-notes");

    await contextLibrary.searchInput.fill("project-notes");
    await expect(contextLibrary.source("project-notes").first()).toBeVisible();

    await contextLibrary.searchInput.fill(`no-match-${Math.random().toString(36).slice(2, 8)}`);
    await expect(contextLibrary.source("project-notes")).toHaveCount(0);
  });

  test("a note needs a title and a body", async ({ page, contextLibrary }) => {
    const writes = recordWriteRequests(page, /\/api\/projects\/\d+\/notes/);

    await contextLibrary.addNoteButton.click();
    const dialog = page.getByRole("dialog", { name: "Add a note" });
    await dialog.getByRole("button", { name: "Save note", exact: true }).click();

    await expect(dialog.getByText("Give the note a title.", { exact: true })).toBeVisible();
    await expect(dialog.getByText("Write something in the note.", { exact: true })).toBeVisible();
    expect(writes).toEqual([]);
  });

  test("a saved note appears in the project's library", async ({ page, contextLibrary }) => {
    const title = uniqueName("Kick-off note");
    await contextLibrary.addNoteButton.click();
    const dialog = page.getByRole("dialog", { name: "Add a note" });

    await dialog.getByLabel("Title", { exact: true }).fill(title);
    await dialog.getByLabel("Note", { exact: true }).fill("A synthetic note written by the Playwright suite.");
    await dialog.getByRole("button", { name: "Save note", exact: true }).click();

    await expect(dialog).toBeHidden();
    await expect(contextLibrary.source(title).first()).toBeVisible();
  });

  test("error handling: a network failure during upload shows a clear message (simulated)", async ({
    page,
    contextLibrary,
  }) => {
    // Simulated network failure. This tests the frontend's error handling only. It does not prove
    // that the real backend works, which the other tests in this file cover.
    await page.route(/\/api\/projects\/\d+\/sources$/, (route) => route.abort("internetdisconnected"));

    await contextLibrary.uploadFiles(SAMPLE_DOCUMENT_PATH);

    await expect(page.getByText("Cannot reach the server. Please try again.").first()).toBeVisible();
  });
});
