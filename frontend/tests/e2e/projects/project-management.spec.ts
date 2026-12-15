import { expect, test } from "../../fixtures";
import { AUTH_STATE_PATH, hasCredentials, MISSING_CREDENTIALS_REASON } from "../../helpers/env";
import { recordWriteRequests } from "../../helpers/requests";
import { uniqueName } from "../../utils/names";
import { unsupportedFile } from "../../utils/files";

const PROJECT_WRITE_URL = /\/api\/projects(\/\d+)?$/;

test.describe("create project form", () => {
  test.skip(!hasCredentials(), MISSING_CREDENTIALS_REASON);
  test.use({ storageState: AUTH_STATE_PATH });

  // Migrated from the original authentication.spec.ts.
  test("Create New Project form displays all required fields", async ({ dashboardPage, projectForm, page }) => {
    await dashboardPage.goto();
    await dashboardPage.createProjectButton.click();
    await projectForm.expectCreateOpen();

    const fields = projectForm.fields("create");
    await expect(fields.name).toBeVisible();
    await expect(fields.description).toBeVisible();
    await expect(fields.startDate).toBeVisible();
    await expect(fields.endDate).toBeVisible();
    await expect(page.getByRole("heading", { name: "Project documents", exact: true })).toBeVisible();
    await expect(page.getByText("Drag and drop your files here", { exact: true })).toBeVisible();
    await expect(projectForm.browseFilesButton).toBeVisible();
    await expect(projectForm.continueButton).toBeVisible();
    await expect(projectForm.cancelButton).toBeVisible();
  });

  test("submitting without a name shows the required-name error and creates nothing", async ({
    page,
    dashboardPage,
    projectForm,
  }) => {
    const writes = recordWriteRequests(page, PROJECT_WRITE_URL);
    await dashboardPage.goto();
    await dashboardPage.createProjectButton.click();

    await projectForm.continueButton.click();

    await expect(projectForm.fields("create").error("Enter a project name.")).toBeVisible();
    await expect(projectForm.createDialog).toBeVisible();
    expect(writes).toEqual([]);
  });

  test("a project name over 255 characters is rejected", async ({ page, dashboardPage, projectForm }) => {
    const writes = recordWriteRequests(page, PROJECT_WRITE_URL);
    await dashboardPage.goto();
    await dashboardPage.createProjectButton.click();

    await projectForm.fillForm("create", { name: "a".repeat(256) });
    await projectForm.continueButton.click();

    await expect(projectForm.fields("create").error("Project name must be at most 255 characters.")).toBeVisible();
    expect(writes).toEqual([]);
  });

  test("a description over 12,000 characters is rejected", async ({ page, dashboardPage, projectForm }) => {
    const writes = recordWriteRequests(page, PROJECT_WRITE_URL);
    await dashboardPage.goto();
    await dashboardPage.createProjectButton.click();

    await projectForm.fillForm("create", { name: uniqueName("Too long"), description: "d".repeat(12_001) });
    await projectForm.continueButton.click();

    await expect(projectForm.fields("create").error("Description must be at most 12,000 characters.")).toBeVisible();
    expect(writes).toEqual([]);
  });

  test("an end date before the start date is rejected", async ({ page, dashboardPage, projectForm }) => {
    const writes = recordWriteRequests(page, PROJECT_WRITE_URL);
    await dashboardPage.goto();
    await dashboardPage.createProjectButton.click();

    await projectForm.fillForm("create", {
      name: uniqueName("Bad dates"),
      startDate: "2030-06-10",
      endDate: "2030-06-01",
    });
    await projectForm.continueButton.click();

    await expect(projectForm.fields("create").error("End date cannot be before the start date.")).toBeVisible();
    expect(writes).toEqual([]);
  });

  test("an unsupported file dropped into the documents step is refused", async ({
    page,
    dashboardPage,
    projectForm,
  }) => {
    await dashboardPage.goto();
    await dashboardPage.createProjectButton.click();

    await projectForm.fileInput.setInputFiles(unsupportedFile());

    await expect(page.getByText("malware-sample.exe is not a supported file type.")).toBeVisible();
  });

  test("Cancel closes the form without creating a project", async ({ page, dashboardPage, projectForm }) => {
    const writes = recordWriteRequests(page, PROJECT_WRITE_URL);
    await dashboardPage.goto();
    await dashboardPage.createProjectButton.click();
    await projectForm.fillForm("create", { name: uniqueName("Cancelled") });

    await projectForm.cancelButton.click();

    await expect(projectForm.createDialog).toBeHidden();
    await expect(dashboardPage.greeting).toBeVisible();
    expect(writes).toEqual([]);
  });

  test("creating a project opens its overview page", async ({ page, dashboardPage, projectForm, trackProject }) => {
    const name = uniqueName("Created via UI");
    await dashboardPage.goto();
    await dashboardPage.createProjectButton.click();
    await projectForm.fillForm("create", { name, description: "Created by the Playwright suite. Safe to delete." });

    await projectForm.continueButton.click();

    await expect(page).toHaveURL(/\/projects\/\d+\/overview$/);
    const projectId = Number(new URL(page.url()).pathname.split("/")[2]);
    trackProject(projectId);
    await expect(page.getByText(name, { exact: true }).first()).toBeVisible();
  });
});

test.describe("existing project", () => {
  test.skip(!hasCredentials(), MISSING_CREDENTIALS_REASON);
  test.use({ storageState: AUTH_STATE_PATH });

  test("the overview shows the project's name and description", async ({
    page,
    seededProject,
    projectOverview,
  }) => {
    await projectOverview.goto(seededProject.id);

    await projectOverview.expectProjectNamed(seededProject.name);
    await expect(page.getByText("Automated test project. Safe to delete.").first()).toBeVisible();
  });

  test("Edit saves a new project name", async ({ page, seededProject, projectOverview, projectForm, api }) => {
    const newName = uniqueName("Renamed");
    await projectOverview.goto(seededProject.id);

    await projectOverview.editButton.click();
    await expect(projectForm.editDialog).toBeVisible();
    await projectForm.fillForm("edit", { name: newName });
    await projectForm.saveChangesButton.click();

    await expect(projectForm.editDialog).toBeHidden();
    await projectOverview.expectProjectNamed(newName);
    const saved = await api.getProject(seededProject.id);
    expect((await saved.json()).name).toBe(newName);
    expect(page.url()).toContain(`/projects/${seededProject.id}/overview`);
  });

  test("Edit refuses an empty name and keeps the dialog open", async ({
    page,
    seededProject,
    projectOverview,
    projectForm,
  }) => {
    const writes = recordWriteRequests(page, PROJECT_WRITE_URL);
    await projectOverview.goto(seededProject.id);
    await projectOverview.editButton.click();

    await projectForm.fillForm("edit", { name: "   " });
    await projectForm.saveChangesButton.click();

    await expect(projectForm.fields("edit").error("Enter a project name.")).toBeVisible();
    await expect(projectForm.editDialog).toBeVisible();
    expect(writes).toEqual([]);
  });

  test("Edit refuses an end date before the start date", async ({
    page,
    seededProject,
    projectOverview,
    projectForm,
  }) => {
    const writes = recordWriteRequests(page, PROJECT_WRITE_URL);
    await projectOverview.goto(seededProject.id);
    await projectOverview.editButton.click();

    await projectForm.fillForm("edit", { startDate: "2030-06-10", endDate: "2030-06-01" });
    await projectForm.saveChangesButton.click();

    await expect(projectForm.fields("edit").error("End date cannot be before the start date.")).toBeVisible();
    expect(writes).toEqual([]);
  });

  test("the delete dialog's Cancel keeps the project", async ({ page, seededProject, projectOverview }) => {
    await projectOverview.goto(seededProject.id);

    await projectOverview.openDelete();
    await projectOverview.cancelDeleteButton.click();

    await expect(projectOverview.deleteDialog).toBeHidden();
    await expect(page).toHaveURL(new RegExp(`/projects/${seededProject.id}/overview$`));
  });

  test("deleting a project removes it from the dashboard and from the API", async ({
    page,
    seededProject,
    projectOverview,
    dashboardPage,
    api,
  }) => {
    await projectOverview.goto(seededProject.id);

    await projectOverview.openDelete();
    await projectOverview.confirmDeleteButton.click();

    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(dashboardPage.projectCard(seededProject.name)).toHaveCount(0);
    const gone = await api.getProject(seededProject.id);
    expect(gone.status()).toBe(404);
  });
});
