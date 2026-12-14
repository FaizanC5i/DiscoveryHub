import type { PillarId } from "@/features/discovery/types/discovery.types";
import { discoveryPageHref } from "@/features/pillar-discovery/utils/pillar-slug";

/**
 * The project documents the workspace can open, one entry per document. Each document sits under
 * its discovery pillar: /projects/{projectId}/discovery/{pillar}/{slug}. The page, the back link,
 * the copy and the download name come from here; the rest of the feature is shared.
 * Backend: backend/app/services/document_types.py (the slug in the URL is the same).
 */
export interface ProjectDocumentDefinition {
  /** The last URL part: /projects/{projectId}/discovery/{pillar}/{slug}, and /api/projects/{projectId}/documents/{slug}. */
  slug: string;
  title: string;
  description: string;
  /** The discovery section the document belongs to. Its URL carries the pillar, and the back link returns there. */
  parentPillar: PillarId;
  parentLabel: string;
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
    parentPillar: "TECH",
    parentLabel: "Tech Discovery",
    agentName: "Solution Architecture Agent",
    fileStem: "Solution Architecture Document",
  },
  "data-model": {
    slug: "data-model",
    title: "Data Model / ER Diagram",
    description: "Business entities, their attributes and relationships, written from the approved discovery answers.",
    parentPillar: "DATA",
    parentLabel: "Data Discovery",
    agentName: "Data Model Agent",
    fileStem: "Data Model ER Diagram",
  },
};

export function projectDocumentDefinition(slug: string): ProjectDocumentDefinition | undefined {
  return PROJECT_DOCUMENTS[slug];
}

/** The page of a document: /projects/{projectId}/discovery/{pillar}/{slug}, or undefined for an unknown slug. */
export function projectDocumentHref(projectId: string, slug: string): string | undefined {
  const definition = PROJECT_DOCUMENTS[slug];
  if (!definition) return undefined;
  return `${discoveryPageHref(projectId, definition.parentPillar)}/${definition.slug}`;
}

/** The discovery page a document belongs to (where its Back link goes). */
export function documentParentHref(projectId: string, definition: ProjectDocumentDefinition): string {
  return discoveryPageHref(projectId, definition.parentPillar);
}
