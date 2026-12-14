import type { ProjectDocumentStatus } from "../types/project-document.types";

/**
 * What the AI generation of one artifact looks like to the user. Used by the Discovery Hub card
 * (CTA and pill) and by the document side panel (section status), so both always agree.
 *
 * "Completed" is only reached when the agent has written the text. Clicking the CTA is not enough.
 */
export type GenerationState = "not-started" | "generating" | "generated" | "failed";

/** Stored statuses that mean the agent has written the text. */
const GENERATED_STATUSES: ProjectDocumentStatus[] = ["GENERATED", "DRAFT", "APPROVED", "ADDED_TO_CONTEXT_LIBRARY"];

export function generationStateOf(status: ProjectDocumentStatus | undefined): GenerationState {
  if (!status || status === "NOT_STARTED") return "not-started";
  if (status === "GENERATING") return "generating";
  if (status === "GENERATION_FAILED") return "failed";
  return GENERATED_STATUSES.includes(status) ? "generated" : "not-started";
}

/** The CTA label on the Discovery Hub card. */
export const CTA_LABEL: Record<GenerationState, string> = {
  "not-started": "Generate with AI",
  generating: "Generating...",
  generated: "View / Regenerate",
  failed: "Retry Generation",
};

/** The section status shown in the side panel. */
export const SECTION_STATUS_LABEL: Record<GenerationState, string> = {
  "not-started": "Not Started",
  generating: "In Progress",
  generated: "Completed",
  failed: "Failed",
};
