import { expect, test } from "../../fixtures";
import { AUTH_STATE_PATH, hasCredentials, MISSING_CREDENTIALS_REASON } from "../../helpers/env";

test.describe("signed-in navigation", () => {
  test.skip(!hasCredentials(), MISSING_CREDENTIALS_REASON);
  test.use({ storageState: AUTH_STATE_PATH });

  test("the platform switcher marks Discovery Platform as current and lists Build Platform", async ({
    page,
    appHeader,
    dashboardPage,
  }) => {
    await dashboardPage.goto();
    await appHeader.openPlatformMenu();

    await expect(appHeader.discoveryMenuItem()).toHaveAttribute("aria-current", "page");
    await expect(appHeader.buildMenuItem()).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(appHeader.platformMenu).toHaveCount(0);
  });

  test("the Discovery Platform menu item returns to the dashboard from another module", async ({
    page,
    appHeader,
    momPage,
  }) => {
    await momPage.goto();
    await appHeader.openPlatformMenu();

    await appHeader.discoveryMenuItem().click();

    await expect(page).toHaveURL(/\/dashboard$/);
  });

  test("Quick Access moves to the MoM assistant, and browser back and forward work", async ({
    page,
    dashboardPage,
    momPage,
  }) => {
    await dashboardPage.goto();

    await dashboardPage.quickAccessLink("MoM assistant").click();
    await expect(page).toHaveURL(/\/mom-assistant$/);
    await expect(momPage.heading).toBeVisible();

    await page.goBack();
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(dashboardPage.greeting).toBeVisible();

    await page.goForward();
    await expect(page).toHaveURL(/\/mom-assistant$/);
    await expect(momPage.heading).toBeVisible();
  });

  test("the MoM assistant Back button returns to the previous page", async ({ page, dashboardPage, momPage }) => {
    await dashboardPage.goto();
    await dashboardPage.quickAccessLink("MoM assistant").click();
    await expect(momPage.heading).toBeVisible();

    await momPage.backButton.click();

    await expect(page).toHaveURL(/\/dashboard$/);
  });

  test("the Quick Access Exports card opens the Exports page", async ({ page, dashboardPage }) => {
    // Known bug: ROUTES.exports is "/exports" but no app route exists for it, so the card leads to a 404.
    // Recorded as an expected failure until the page is built or the card is removed.
    test.fail(true, "Known application bug: /exports has no route, so the Exports card shows a 404.");

    await dashboardPage.goto();
    await dashboardPage.quickAccessLink("Exports").click();

    // Wait for the navigation to finish before judging the page, otherwise the check runs too early.
    await expect(page).toHaveURL(/\/exports$/);
    // Regex, not exact text: WebKit's text extraction joins "404" and the message without a space.
    await expect(page.getByText(/could not be found/i)).toHaveCount(0);
  });

  test("project tabs switch between Overview, Discovery Hub and Artifact Studio", async ({
    page,
    seededProject,
    projectOverview,
  }) => {
    await projectOverview.goto(seededProject.id, "overview");
    await expect(projectOverview.tab("Overview")).toHaveAttribute("aria-current", "page");

    await projectOverview.tab("Discovery Hub").click();
    await expect(page).toHaveURL(new RegExp(`/projects/${seededProject.id}/discovery$`));
    await expect(projectOverview.tab("Discovery Hub")).toHaveAttribute("aria-current", "page");

    await projectOverview.tab("Artifact Studio").click();
    await expect(page).toHaveURL(new RegExp(`/projects/${seededProject.id}/studio$`));
    await expect(projectOverview.tab("Artifact Studio")).toHaveAttribute("aria-current", "page");
  });

  test("the Home link inside a project returns to the dashboard", async ({
    page,
    seededProject,
    projectOverview,
    dashboardPage,
  }) => {
    await projectOverview.goto(seededProject.id);

    await projectOverview.homeLink.click();

    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(dashboardPage.greeting).toBeVisible();
  });

  test("opening a project URL directly shows that project", async ({ seededProject, projectOverview }) => {
    await projectOverview.goto(seededProject.id);

    await projectOverview.expectProjectNamed(seededProject.name);
  });

  test("refreshing a project page keeps the same project open", async ({ page, seededProject, projectOverview }) => {
    await projectOverview.goto(seededProject.id);
    await projectOverview.expectProjectNamed(seededProject.name);

    await page.reload();

    await expect(page).toHaveURL(new RegExp(`/projects/${seededProject.id}/overview$`));
    await projectOverview.expectProjectNamed(seededProject.name);
  });

  test("a project id that does not exist shows the not-found page", async ({ page, projectOverview }) => {
    await projectOverview.goto(999999999);

    await expect(page.getByText(/could not be found|couldn't load this project/i)).toBeVisible();
  });

  test("an unknown route inside the signed-in area shows the not-found page", async ({ page }) => {
    await page.goto("/dashboard/this-route-does-not-exist-qa");

    await expect(page.getByText("This page could not be found.")).toBeVisible();
  });
});
