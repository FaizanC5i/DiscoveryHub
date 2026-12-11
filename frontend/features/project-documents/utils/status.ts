import { badgeClass } from "@/features/discovery/utils/class-names";
import type { ProjectDocumentDefinition } from "../config/document-types";
import type { ProjectDocument, ProjectDocumentStatus } from "../types/project-document.types";

export const STATUS_META: Record<ProjectDocumentStatus, { label: string; badge: string }> = {
  NOT_STARTED: { label: "Not Started", badge: badgeClass.grey },
  GENERATING: { label: "Generating", badge: badgeClass.brand },
  GENERATED: { label: "Generated", badge: badgeClass.brand },
  DRAFT: { label: "Draft", badge: badgeClass.warning },
  APPROVED: { label: "Approved", badge: badgeClass.success },
  ADDED_TO_CONTEXT_LIBRARY: { label: "Added to Context Library", badge: badgeClass.success },
  GENERATION_FAILED: { label: "Generation Failed", badge: badgeClass.error },
};

/** One line in the status card: what the user should expect or do next. */
export function statusMessage(doc: ProjectDocument, isDirty: boolean, definition: ProjectDocumentDefinition): string {
  switch (doc.status) {
    case "NOT_STARTED":
      return doc.approvedAnswerCount === 0
        ? "No approved discovery answers yet. Approve answers in Discovery Hub, then the document can be generated."
        : "The document will be generated from your approved discovery answers.";
    case "GENERATING":
      return `The ${definition.agentName} is writing the document. This can take a few minutes.`;
    case "GENERATION_FAILED":
      return doc.errorMessage ?? "The document could not be generated.";
    case "GENERATED":
      return "Generated. Review and edit the document, then save and approve it.";
    case "DRAFT":
      return isDirty ? "You have unsaved changes." : "Saved as a draft. Approve it when it is ready.";
    case "APPROVED":
      return isDirty
        ? "You have unsaved changes. Save them, then approve the document again."
        : "Approved. You can add it to the Context Library.";
    case "ADDED_TO_CONTEXT_LIBRARY":
      return isDirty
        ? "You have unsaved changes. Save and approve them before adding the new version."
        : "This approved version is in the Context Library.";
  }
}

/** The action rules, in one place, so the buttons and the hook agree. */
export function documentActions(doc: ProjectDocument, isDirty: boolean) {
  const hasText = doc.content !== null;
  const isGenerating = doc.status === "GENERATING";
  return {
    canRetry: doc.status === "GENERATION_FAILED" && doc.approvedAnswerCount > 0,
    // Rebuild from the latest approved answers. Replaces the text, so the user confirms first.
    canRefresh: hasText && !isGenerating && doc.approvedAnswerCount > 0,
    canSave: hasText && isDirty && !isGenerating,
    canApprove: hasText && !isDirty && (doc.status === "GENERATED" || doc.status === "DRAFT"),
    // Only the approved, saved version can go to the library. "Added" means it already did.
    canAddToContext: hasText && !isDirty && doc.status === "APPROVED",
    canEdit: hasText && !isGenerating,
    // Downloads are the saved text, so they wait for unsaved edits to be saved.
    canDownload: hasText && !isDirty,
  };
}
