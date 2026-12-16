import { request, type APIRequestContext } from "@playwright/test";
import { env } from "./env";
import { QA_PREFIX } from "../utils/names";
import type { SessionState } from "./session";

/** Shape of a project as returned by GET/POST /api/projects (see types/project.ts). */
export interface ProjectRecord {
  id: number;
  name: string;
  description: string | null;
  start_date: string | null;
  end_date: string | null;
}

/** A document or note in a project's context library. Only the fields the tests read. */
export interface SourceRecord {
  id: number;
  title: string;
  original_filename: string | null;
  processing_status: string;
}

/** Error body shape: { "detail": { "code": "...", "message": "..." } }, or FastAPI's list form. */
export type ApiErrorBody = {
  detail: { code: string; message: string } | Array<{ msg: string; loc?: unknown[] }> | string;
};

/**
 * Creates an API client that sends the signed-in session cookies, the same way the browser does.
 * Used for test-data seeding, API assertions and cleanup. Every call hits the real backend.
 */
export async function authenticatedApi(session: SessionState): Promise<APIRequestContext> {
  return request.newContext({ baseURL: env.apiURL, storageState: session });
}

/** Creates an API client with no session cookies, for checking what anonymous callers receive. */
export async function anonymousApi(): Promise<APIRequestContext> {
  return request.newContext({ baseURL: env.apiURL });
}

export class BackendApi {
  constructor(readonly http: APIRequestContext) {}

  async createProject(input: { name: string; description?: string; start_date?: string; end_date?: string }) {
    const response = await this.http.post("/api/projects", {
      data: {
        name: input.name,
        description: input.description ?? "Automated test project. Safe to delete.",
        start_date: input.start_date ?? null,
        end_date: input.end_date ?? null,
      },
    });
    if (!response.ok()) {
      throw new Error(`Seeding project failed: ${response.status()} ${await response.text()}`);
    }
    return (await response.json()) as ProjectRecord;
  }

  /** Raw response, so callers can assert on the status code (for example 404 after a delete). */
  async getProject(id: number) {
    return this.http.get(`/api/projects/${id}`);
  }

  async listProjects(): Promise<ProjectRecord[]> {
    const response = await this.http.get("/api/projects");
    if (!response.ok()) throw new Error(`Listing projects failed: ${response.status()}`);
    return (await response.json()) as ProjectRecord[];
  }

  async listSources(projectId: number): Promise<SourceRecord[]> {
    const response = await this.http.get(`/api/projects/${projectId}/sources`);
    if (!response.ok()) throw new Error(`Listing sources failed: ${response.status()}`);
    return (await response.json()) as SourceRecord[];
  }

  /** Deletes one project. A 404 counts as already deleted. */
  async deleteProject(id: number): Promise<void> {
    const response = await this.http.delete(`/api/projects/${id}`);
    if (!response.ok() && response.status() !== 404) {
      throw new Error(`Deleting project ${id} failed: ${response.status()}`);
    }
  }

  /** Removes leftover QA projects from earlier runs. Only names with QA_PREFIX are touched. */
  async deleteQaProjects(): Promise<number> {
    const projects = await this.listProjects();
    const leftovers = projects.filter((project) => project.name.startsWith(QA_PREFIX));
    for (const project of leftovers) {
      await this.deleteProject(project.id);
    }
    return leftovers.length;
  }

  async currentUser(): Promise<{ id: number; name: string; email: string }> {
    const response = await this.http.get("/api/auth/me");
    if (!response.ok()) throw new Error(`/api/auth/me failed: ${response.status()}`);
    return (await response.json()) as { id: number; name: string; email: string };
  }
}
