import { request as playwrightRequest } from "@playwright/test";
import { expect, test } from "../../fixtures";
import { anonymousApi, type ApiErrorBody } from "../../helpers/backend-api";
import { AUTH_STATE_PATH, env, hasCredentials, MISSING_CREDENTIALS_REASON } from "../../helpers/env";
import { uniqueName } from "../../utils/names";
import { unsupportedFile } from "../../utils/files";

/** These call the real FastAPI backend over HTTP. Nothing is mocked. */

test.describe("backend API: anonymous callers", () => {
  test("GET /api/projects without a session returns 401 UNAUTHENTICATED", async () => {
    const api = await anonymousApi();
    try {
      const response = await api.get("/api/projects");

      expect(response.status()).toBe(401);
      const body = (await response.json()) as ApiErrorBody;
      expect(body.detail).toMatchObject({ code: "UNAUTHENTICATED" });
    } finally {
      await api.dispose();
    }
  });

  test("GET /api/auth/me without a session returns 401", async () => {
    const api = await anonymousApi();
    try {
      const response = await api.get("/api/auth/me");
      expect(response.status()).toBe(401);
    } finally {
      await api.dispose();
    }
  });

  test("a project lookup without a session returns 401, not 404, so ids are not revealed", async () => {
    const api = await anonymousApi();
    try {
      const response = await api.get("/api/projects/999999999");
      expect(response.status()).toBe(401);
    } finally {
      await api.dispose();
    }
  });

  test("sign-up rejects an invalid payload with 422 field errors and creates nothing", async () => {
    const api = await anonymousApi();
    try {
      const response = await api.post("/api/auth/signup", {
        data: { name: "A", email: "not-an-email", password: "short" },
      });

      expect(response.status()).toBe(422);
      const body = (await response.json()) as ApiErrorBody;
      expect(Array.isArray(body.detail)).toBe(true);
    } finally {
      await api.dispose();
    }
  });

  test("the backend allows the frontend origin (CORS)", async () => {
    const api = await anonymousApi();
    try {
      const response = await api.get("/api/auth/me", { headers: { Origin: env.baseURL } });

      expect(response.headers()["access-control-allow-origin"]).toBe(env.baseURL);
    } finally {
      await api.dispose();
    }
  });

  test("the frontend proxy redirects an anonymous /dashboard request to /login", async () => {
    // Checks the Next.js proxy (proxy.ts) on the frontend origin, without following the redirect.
    const frontend = await playwrightRequest.newContext({ baseURL: env.baseURL, maxRedirects: 0 });
    try {
      const response = await frontend.get("/dashboard");

      expect([302, 307]).toContain(response.status());
      expect(response.headers()["location"]).toMatch(/\/login$/);
    } finally {
      await frontend.dispose();
    }
  });
});

test.describe("backend API: signed-in callers", () => {
  test.skip(!hasCredentials(), MISSING_CREDENTIALS_REASON);
  test.use({ storageState: AUTH_STATE_PATH });

  test("GET /api/auth/me returns the signed-in user", async ({ api }) => {
    const user = await api.currentUser();

    expect(typeof user.id).toBe("number");
    expect(user.name.length).toBeGreaterThan(0);
    expect(user.email).toContain("@");
  });

  test("GET /api/projects returns a list", async ({ api }) => {
    const projects = await api.listProjects();

    expect(Array.isArray(projects)).toBe(true);
  });

  test("a project id that does not exist returns 404 PROJECT_NOT_FOUND", async ({ api }) => {
    const response = await api.getProject(999999999);

    expect(response.status()).toBe(404);
    expect(((await response.json()) as ApiErrorBody).detail).toMatchObject({ code: "PROJECT_NOT_FOUND" });
  });

  test("a project can be created, read, renamed and deleted through the API", async ({ api, trackProject }) => {
    const name = uniqueName("API lifecycle");
    const created = await api.createProject({ name });
    trackProject(created.id);

    const read = await api.getProject(created.id);
    expect(read.status()).toBe(200);
    expect((await read.json()).name).toBe(name);

    const renamed = uniqueName("API renamed");
    const patch = await api.http.patch(`/api/projects/${created.id}`, { data: { name: renamed } });
    expect(patch.status()).toBe(200);
    expect((await patch.json()).name).toBe(renamed);

    const deleted = await api.http.delete(`/api/projects/${created.id}`);
    expect(deleted.status()).toBe(204);
    expect((await api.getProject(created.id)).status()).toBe(404);
  });

  test("an end date before the start date returns 422 INVALID_DATE_RANGE", async ({ api }) => {
    const response = await api.http.post("/api/projects", {
      data: { name: uniqueName("Bad dates"), description: null, start_date: "2030-06-10", end_date: "2030-06-01" },
    });

    // The date rule runs as a schema validator, so FastAPI returns its list form with the message.
    expect(response.status()).toBe(422);
    const detail = ((await response.json()) as ApiErrorBody).detail;
    expect(Array.isArray(detail) && detail.some((item) => item.msg.includes("End date cannot be before the start date"))).toBe(true);
  });

  test("a project with an empty name is rejected with 422", async ({ api }) => {
    const response = await api.http.post("/api/projects", {
      data: { name: "   ", description: null, start_date: null, end_date: null },
    });

    expect(response.status()).toBe(422);
  });

  test("uploading an unsupported file type through the API is rejected with a 4xx", async ({ api, seededProject }) => {
    const file = unsupportedFile();
    const response = await api.http.post(`/api/projects/${seededProject.id}/sources`, {
      multipart: { file: { name: file.name, mimeType: file.mimeType, buffer: file.buffer } },
    });

    expect(response.status()).toBeGreaterThanOrEqual(400);
    expect(response.status()).toBeLessThan(500);
    expect(await api.listSources(seededProject.id)).toHaveLength(0);
  });

  test("a seeded project's sources endpoint returns an empty list", async ({ api, seededProject }) => {
    expect(await api.listSources(seededProject.id)).toEqual([]);
  });
});
