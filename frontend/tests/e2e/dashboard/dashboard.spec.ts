import { expect, test } from "../../fixtures";
import { AUTH_STATE_PATH, hasCredentials, MISSING_CREDENTIALS_REASON } from "../../helpers/env";
import { uniqueName } from "../../utils/names";

/** Longer than the 150-character preview on a project card, so "Read more" appears. */
const LONG_DESCRIPTION =
  "This is an automated test project with a deliberately long description. It is long enough that the dashboard " +
  "card has to cut it short, which makes the Read more action appear. The final sentence ends with a marker: " +
  "END-OF-FULL-DESCRIPTION.";

test.describe("dashboard", () => {
  test.skip(!hasCredentials(), MISSING_CREDENTIALS_REASON);
  test.use({ storageState: AUTH_STATE_PATH });

  // Migrated from the original authentication.spec.ts. Login now comes from the shared setup project.
  test("Dashboard displays recent projects", async ({ dashboardPage, seededProject, page }) => {
    await dashboardPage.goto();

    await expect(dashboardPage.greeting).toBeVisible();
    await expect(page.getByText("Recent projects", { exact: true })).toBeVisible();

    await expect(dashboardPage.openWorkspaceLinks.first()).toBeVisible();
    expect(await dashboardPage.openWorkspaceLinks.count()).toBeGreaterThan(0);
    await expect(dashboardPage.projectCard(seededProject.name)).toBeVisible();

    await expect(dashboardPage.createProjectButton).toBeVisible();
  });

  test("the greeting uses the signed-in user's first name", async ({ dashboardPage, api }) => {
    const user = await api.currentUser();
    const firstName = user.name.split(" ")[0];

    await dashboardPage.goto();

    await expect(dashboardPage.greeting).toHaveText(`Welcome back, ${firstName}.`);
  });

  test("a project card shows the name, description and last-updated date", async ({
    dashboardPage,
    seededProject,
  }) => {
    await dashboardPage.goto();

    const card = dashboardPage.projectCard(seededProject.name);
    await expect(card).toContainText("Automated test project. Safe to delete.");
    await expect(card).toContainText(/Updated /);
    await expect(card.getByRole("link", { name: "Open workspace" })).toHaveAttribute(
      "href",
      `/projects/${seededProject.id}/overview`,
    );
  });

  test("a long description is cut short and Read more opens the full text", async ({
    page,
    api,
    trackProject,
    dashboardPage,
  }) => {
    const project = await api.createProject({ name: uniqueName("Long description"), description: LONG_DESCRIPTION });
    trackProject(project.id);
    await dashboardPage.goto();

    const card = dashboardPage.projectCard(project.name);
    await expect(card).not.toContainText("END-OF-FULL-DESCRIPTION");
    await card.getByRole("button", { name: "Read more" }).click();

    const dialog = page.getByRole("dialog", { name: project.name });
    await expect(dialog).toContainText("END-OF-FULL-DESCRIPTION");
    await dialog.getByRole("button", { name: "Close", exact: true }).click();
    await expect(dialog).toBeHidden();
  });

  test("Quick Access offers the Exports and MoM assistant cards", async ({ dashboardPage }) => {
    await dashboardPage.goto();

    await expect(dashboardPage.quickAccess.getByRole("heading", { name: "Quick Access" })).toBeVisible();
    await expect(dashboardPage.quickAccessLink("Exports")).toHaveAttribute("href", "/exports");
    await expect(dashboardPage.quickAccessLink("MoM assistant")).toHaveAttribute("href", "/mom-assistant");
  });

  test("the dashboard lists no more than five recent projects", async ({ dashboardPage }) => {
    await dashboardPage.goto();

    const shown = await dashboardPage.openWorkspaceLinks.count();
    expect(shown).toBeLessThanOrEqual(5);
  });
});
