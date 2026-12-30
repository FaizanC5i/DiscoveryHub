import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import type { DocumentFormat, ProjectDocument } from "../types/project-document.types";
import type { PendingAction } from "../hooks/useProjectDocument";
import { SECTION_STATUS_LABEL, generationStateOf } from "../utils/generation-state";
import { STATUS_META, documentActions, statusMessage } from "../utils/status";
import type { ProjectDocumentDefinition } from "../config/document-types";

interface ProjectDocumentSidebarProps {
  definition: ProjectDocumentDefinition;
  document: ProjectDocument;
  actions: ReturnType<typeof documentActions>;
  isDirty: boolean;
  pending: PendingAction | null;
  downloading: DocumentFormat | null;
  isPreviewing: boolean;
  onTogglePreview: () => void;
  onRetry: () => void;
  onRefresh: () => void;
  onSave: () => void;
  onApprove: () => void;
  onAddToContextLibrary: () => void;
  onDownload: (format: DocumentFormat) => void;
}

const FORMATS: { format: DocumentFormat; label: string }[] = [
  { format: "docx", label: "Word (.docx)" },
  { format: "pdf", label: "PDF (.pdf)" },
  { format: "md", label: "Markdown (.md)" },
];

function formatDate(iso: string | null): string | null {
  if (!iso) return null;
  return new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

const sectionTitleClass = "m-0 text-body-small font-semibold";
const mutedClass = "m-0 text-body-small text-fg-muted";
const fullWidth = "w-full whitespace-normal text-center";

/**
 * The side panel: status, the document's actions and the downloads. It sits beside the document
 * (not above it), so the text the user reads is never pushed down.
 */
export function ProjectDocumentSidebar({
  definition,
  document,
  actions,
  isDirty,
  pending,
  downloading,
  isPreviewing,
  onTogglePreview,
  onRetry,
  onRefresh,
  onSave,
  onApprove,
  onAddToContextLibrary,
  onDownload,
}: ProjectDocumentSidebarProps) {
  const meta = STATUS_META[document.status];
  const isAdded = document.status === "ADDED_TO_CONTEXT_LIBRARY";
  const isApproved = document.status === "APPROVED" || isAdded;
  const generated = formatDate(document.generatedAt);
  const approved = formatDate(document.approvedAt);
  const saveLabel = pending === "save" ? "Saving…" : isDirty ? "Unsaved changes" : document.content ? "All changes saved" : null;

  return (
    <aside aria-label="Document panel" className="flex flex-col gap-4 lg:sticky lg:top-6">
      <Card aria-labelledby="document-status-title" className="flex flex-col gap-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="document-status-title" className={sectionTitleClass}>Status</h2>
          <Badge tone={meta.tone}>{meta.label}</Badge>
        </div>
        <p role="status" className={saveLabel ? mutedClass : "sr-only"}>
          {saveLabel}
        </p>
        <p className={mutedClass}>
          Section status: <span className="font-semibold text-fg">{SECTION_STATUS_LABEL[generationStateOf(document.status)]}</span>
        </p>
        <p className={mutedClass}>{statusMessage(document, isDirty, definition)}</p>
        <p className={mutedClass}>
          {document.approvedAnswerCount} approved discovery {document.approvedAnswerCount === 1 ? "answer" : "answers"}
          {document.sourceChunkCount !== null ? ` · ${document.sourceChunkCount} used` : ""}
          {document.version > 0 ? ` · Version ${document.version}` : ""}
          {generated ? ` · Generated ${generated}` : ""}
          {approved ? ` · Approved ${approved}` : ""}
        </p>
      </Card>

      <Card aria-labelledby="document-actions-title" className="flex flex-col gap-2 p-4">
        <h2 id="document-actions-title" className={sectionTitleClass}>Actions</h2>
        {actions.canRetry && (
          <Button
            variant="secondary"
            className={fullWidth}
            onClick={onRetry}
            disabled={pending !== null}
            loading={pending === "generate"}
          >
            {pending === "generate" ? "Retrying…" : "Retry Generation"}
          </Button>
        )}
        <Button
          variant="secondary"
          className={fullWidth}
          onClick={onRefresh}
          disabled={!actions.canRefresh || pending !== null}
          loading={pending === "refresh"}
        >
          {pending === "refresh" ? "Refreshing…" : "Refresh from Latest Answers"}
        </Button>
        <p className={mutedClass}>Rebuilds the document from all approved answers. This replaces the current text.</p>
        <Button variant="subtle" className={fullWidth} onClick={onTogglePreview} disabled={!actions.canEdit}>
          {isPreviewing ? "Edit Markdown" : "Preview Document"}
        </Button>
        <Button
          variant="secondary"
          className={fullWidth}
          onClick={onSave}
          disabled={!actions.canSave || pending !== null}
          loading={pending === "save"}
        >
          {pending === "save" ? "Saving…" : "Save Changes"}
        </Button>
        <Button
          variant="primary"
          className={fullWidth}
          onClick={onApprove}
          disabled={!actions.canApprove || pending !== null}
          loading={pending === "approve"}
        >
          {pending === "approve" ? "Approving…" : isApproved ? "Approved" : "Approve Document"}
        </Button>
        <Button
          variant="primary"
          className={fullWidth}
          onClick={onAddToContextLibrary}
          disabled={!actions.canAddToContext || pending !== null}
          loading={pending === "add"}
        >
          {pending === "add" ? "Adding…" : isAdded ? "Added to Context Library" : "Add to Context Library"}
        </Button>
        {isDirty && !pending && (
          <p className={mutedClass}>Save your changes before approving or adding the document.</p>
        )}
      </Card>

      <Card aria-labelledby="document-download-title" className="flex flex-col gap-2 p-4">
        <h2 id="document-download-title" className={sectionTitleClass}>Download</h2>
        {FORMATS.map(({ format, label }) => (
          <Button
            key={format}
            variant="subtle"
            className={fullWidth}
            onClick={() => onDownload(format)}
            disabled={!actions.canDownload || downloading !== null}
            loading={downloading === format}
          >
            {downloading === format ? "Preparing…" : label}
          </Button>
        ))}
        <p className={mutedClass}>
          {actions.canDownload ? "Downloads contain the saved text." : "Save your changes to download the document."}
        </p>
      </Card>
    </aside>
  );
}
