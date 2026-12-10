/**
 * The project documents the workspace can open, one entry per document. The page, the breadcrumb,
 * the copy and the download name come from here; the rest of the feature is shared.
 * Backend: backend/app/services/document_types.py (the slug in the URL is the same).
 */
export interface ProjectDocumentDefinition {
  /** The URL part: /projects/{projectId}/{slug}, and /api/projects/{projectId}/documents/{slug}. */
  slug: string;
  title: string;
  description: string;
  /** The discovery page the document belongs to; the breadcrumb goes back there. */
  parentLabel: string;
  parentPath: (projectId: string) => string;
  /** What the agent writes, for the "generating" message. */
  agentName: string;
  /** Start of the downloaded file name. */
  fileStem: string;
}

export const PROJECT_DOCUMENTS: Record<string, ProjectDocumentDefinition> = {
  "solution-architecture": {
    slug: "solution-architecture",
    title: "Solution Architecture Document",
    description: "Components, integrations, data flows and deployment, written from the approved discovery answers.",
    parentLabel: "Tech Discovery",
    parentPath: (projectId) => `/projects/${projectId}/discovery/tech`,
    agentName: "Solution Architecture Agent",
    fileStem: "Solution Architecture Document",
  },
  "data-model": {
    slug: "data-model",
    title: "Data Model / ER Diagram",
    description: "Business entities, their attributes and relationships, written from the approved discovery answers.",
    parentLabel: "Data Discovery",
    parentPath: (projectId) => `/projects/${projectId}/discovery/data`,
    agentName: "Data Model Agent",
    fileStem: "Data Model ER Diagram",
  },
};

export function projectDocumentDefinition(slug: string): ProjectDocumentDefinition | undefined {
  return PROJECT_DOCUMENTS[slug];
}
