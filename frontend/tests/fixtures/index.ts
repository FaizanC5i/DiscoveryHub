import { test as base, expect } from "@playwright/test";
import { authenticatedApi, BackendApi, type ProjectRecord } from "../helpers/backend-api";
import { hasCredentials } from "../helpers/env";
import { refreshTokenOf, SessionHolder } from "../helpers/session";
import { uniqueName } from "../utils/names";
import { AppHeader } from "../pages/AppHeader";
import { ContextLibraryPanel } from "../pages/ContextLibraryPanel";
import { DashboardPage } from "../pages/DashboardPage";
import { LoginPage } from "../pages/LoginPage";
import { MomAssistantPage } from "../pages/MomAssistantPage";
import { ProjectFormDialog } from "../pages/ProjectFormDialog";
import { ProjectOverviewPage } from "../pages/ProjectOverviewPage";
import { StartChoiceModal } from "../pages/StartChoiceModal";

interface PageObjects {
  loginPage: LoginPage;
  startChoice: StartChoiceModal;
  appHeader: AppHeader;
  dashboardPage: DashboardPage;
  projectForm: ProjectFormDialog;
  projectOverview: ProjectOverviewPage;
  contextLibrary: ContextLibraryPanel;
  momPage: MomAssistantPage;
}

interface Helpers {
  /** Authenticated backend client. Requires TEST_EMAIL and TEST_PASSWORD. */
  api: BackendApi;
  /** Registers a project id for deletion after the test, even if the test fails. */
  trackProject: (projectId: number) => void;
  /** A project created through the real API before the test, deleted afterwards. */
  seededProject: ProjectRecord;
}

interface WorkerFixtures {
  /** The worker's one live session. See helpers/session.ts for why it is not shared. */
  sessionHolder: SessionHolder;
}

interface AutoFixtures {
  /**
   * Before a signed-in test: rotates the worker's session and gives the browser context the new
   * cookies. After the test: keeps the browser's cookies if the page refreshed the session itself.
   * Anonymous contexts (no refresh token) are left alone.
   */
  signedInSession: void;
}

/**
 * Shared test fixtures. Specs ask for page objects and seeded data by name, so they don't build
 * them by hand. Anything a test creates is removed in teardown, including when the test fails.
 */
export const test = base.extend<PageObjects & Helpers & AutoFixtures, WorkerFixtures>({
  sessionHolder: [
    async ({}, use) => {
      await use(new SessionHolder());
    },
    { scope: "worker" },
  ],

  signedInSession: [
    async ({ context, sessionHolder }, use) => {
      const isSignedIn = refreshTokenOf(await context.cookies()) !== undefined;
      if (!isSignedIn || !hasCredentials()) {
        await use();
        return;
      }

      const session = await sessionHolder.rotate();
      const injected = refreshTokenOf(session.cookies);
      await context.clearCookies();
      await context.addCookies(session.cookies);

      await use();

      const afterTest = await context.cookies();
      const refreshed = refreshTokenOf(afterTest);
      if (refreshed && refreshed !== injected) {
        sessionHolder.adopt(afterTest);
      }
    },
    { auto: true },
  ],

  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  startChoice: async ({ page }, use) => use(new StartChoiceModal(page)),
  appHeader: async ({ page }, use) => use(new AppHeader(page)),
  dashboardPage: async ({ page }, use) => use(new DashboardPage(page)),
  projectForm: async ({ page }, use) => use(new ProjectFormDialog(page)),
  projectOverview: async ({ page }, use) => use(new ProjectOverviewPage(page)),
  contextLibrary: async ({ page }, use) => use(new ContextLibraryPanel(page)),
  momPage: async ({ page }, use) => use(new MomAssistantPage(page)),

  api: async ({ sessionHolder }, use) => {
    // The signedInSession fixture has already rotated the session for this test, so this is the fresh one.
    const context = await authenticatedApi(await sessionHolder.current());
    await use(new BackendApi(context));
    await context.dispose();
  },

  trackProject: async ({ api }, use) => {
    const ids = new Set<number>();
    await use((projectId: number) => {
      ids.add(projectId);
    });
    for (const projectId of ids) {
      await api.deleteProject(projectId).catch(() => {
        // Already removed by the test (for example by a delete test). Nothing to clean up.
      });
    }
  },

  seededProject: async ({ api, trackProject }, use) => {
    const project = await api.createProject({ name: uniqueName("Seeded project") });
    trackProject(project.id);
    await use(project);
  },
});

export { expect };
