/** What the workspace shows. The backend computes it from the stored status (project_document_service). */
export type ProjectDocumentStatus =
  | "NOT_STARTED"
  | "GENERATING"
  | "GENERATED"
  | "DRAFT"
  | "APPROVED"
  | "ADDED_TO_CONTEXT_LIBRARY"
  | "GENERATION_FAILED";

/** The download formats the backend offers. */
export type DocumentFormat = "md" | "docx" | "pdf";

/** A project document as the backend returns it (camelCase). */
export interface ProjectDocument {
  projectId: number;
  documentType: string;
  title: string;
  status: ProjectDocumentStatus;
  errorMessage: string | null;
  /** Changes with every saved edit. Approval and Add to Context Library name the version they act on. */
  version: number;
  /** The saved Markdown text, or null before the first generation. */
  content: string | null;
  /** Approved discovery answers that would be sent to the agent. */
  approvedAnswerCount: number;
  sourceChunkCount: number | null;
  generatedAt: string | null;
  approvedAt: string | null;
  contextAdded: boolean;
  contextAddedVersion: number | null;
}
