import "server-only";

import { apiRequest } from "@/lib/api/client";
import { handleSessionError, sessionHeaders } from "@/lib/api/serverSession";
import type { ArtifactStudioData, ArtifactCode } from "../types/artifact-studio.types";

/** A draft artifact of the project, as the Overview's Artifacts card lists it. */
export interface DraftArtifact {
  code: ArtifactCode;
  name: string;
  description: string;
}

/**
 * Every draft artifact of the project (generated, not yet approved), for the Overview page.
 * Runs on the server with the visitor's cookies, so the list is in the first HTML.
 * Backend: GET /api/projects/{projectId}/artifact-studio (availableArtifacts with status "draft").
 */
export async function listDraftArtifactsForCurrentUser(projectId: number): Promise<DraftArtifact[]> {
  try {
    const studio = await apiRequest<ArtifactStudioData>(`/api/projects/${projectId}/artifact-studio`, {
      method: "GET",
      headers: await sessionHeaders(),
      cache: "no-store",
      skipAuthRefresh: true,
    });
    return studio.availableArtifacts
      .filter((artifact) => artifact.status === "draft")
      .map((artifact) => {
        const type = studio.artifactTypes.find((t) => t.code === artifact.code);
        return {
          code: artifact.code,
          name: type?.name ?? artifact.code,
          description: type?.description ?? "",
        };
      });
  } catch (error) {
    return handleSessionError(error);
  }
}
