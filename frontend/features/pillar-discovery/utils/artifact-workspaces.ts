import { projectDocumentHref } from "@/features/project-documents/config/document-types";

/**
 * Artifacts that have their own workspace page, keyed by the artifact id (lower case, as the
 * catalogue stores it). Their "Create" button opens the workspace instead of the placeholder.
 */
const WORKSPACE_SLUGS: Record<string, string> = {
  "art-tec-001": "solution-architecture", // Solution Architecture Document
  "art-dat-004": "data-model", // Data Model / ER Diagram
};

/** The same workspaces, keyed by the artifact's name (checkpoint suggestions carry names, not ids). */
const WORKSPACE_SLUGS_BY_NAME: Record<string, string> = {
  "Solution Architecture Document": "solution-architecture",
  "Data Model / ER Diagram": "data-model",
};

/** The workspace URL for a suggested artifact name, or undefined when it has no workspace. */
export function suggestedArtifactHref(projectId: string, artifactName: string): string | undefined {
  const slug = WORKSPACE_SLUGS_BY_NAME[artifactName];
  return slug ? projectDocumentHref(projectId, slug) : undefined;
}

/** The document slug of an AI-generated artifact (the same slug as its workspace), or undefined. */
export function artifactDocumentSlug(artifactId: string): string | undefined {
  return WORKSPACE_SLUGS[artifactId.toLowerCase()];
}

/** The workspace URL for an artifact, or undefined when it has none yet. */
export function artifactWorkspaceHref(projectId: string, artifactId: string): string | undefined {
  const slug = artifactDocumentSlug(artifactId);
  return slug ? projectDocumentHref(projectId, slug) : undefined;
}
