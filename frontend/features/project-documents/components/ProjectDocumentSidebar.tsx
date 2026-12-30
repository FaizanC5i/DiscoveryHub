import { Spinner } from "@/components/ui/Spinner";
import { buttonClass, cardClass } from "@/features/discovery/utils/class-names";
import type { DocumentFormat, ProjectDocument } from "../types/project-document.types";
import type { PendingAction } from "../hooks/useProjectDocument";
import { SECTION_STATUS_LABEL, generationStateOf } from "../utils/generation-state";
import { STATUS_META, documentActions, statusMessage } from "../utils/status";
import type { ProjectDocumentDefinition } from "../config/document-types";

/**
 * The shared button classes, but full width with wrapping labels: the sidebar is narrow and
 * "Refresh from Latest Answers" does not fit on one line.
 */
const actionClass = {
  primary: `${buttonClass.primary.replace("whitespace-nowrap", "whitespace-normal")} w-full text-center`,
  secondary: `${buttonClass.secondary.replace("whitespace-nowrap", "whitespace-normal")} w-full text-center`,
  subtle: `${buttonClass.subtle.replace("whitespace-nowrap", "whitespace-normal")} w-full text-center`,
};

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

const sectionTitleClass = "m-0 text-(length:--font-size-body-small) leading-(--line-height-body-small) font-semibold";
const mutedClass = "m-0 text-(length:--font-size-body-small) leading-(--line-height-body-small) text-(--color-text-default-subtle)";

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
    <aside aria-label="Document panel" className="flex flex-col gap-(--space-4) lg:sticky lg:top-(--space-6)">
      <section className={`${cardClass} flex flex-col gap-(--space-3) p-(--space-4)`} aria-labelledby="document-status-title">
        <div className="flex flex-wrap items-center justify-between gap-(--space-2)">
          <h2 id="document-status-title" className={sectionTitleClass}>Status</h2>
          <span className={meta.badge}>{meta.label}</span>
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
      </section>

      <section className={`${cardClass} flex flex-col gap-(--space-2) p-(--space-4)`} aria-labelledby="document-actions-title">
        <h2 id="document-actions-title" className={sectionTitleClass}>Actions</h2>
        {actions.canRetry && (
          <button type="button" onClick={onRetry} disabled={pending !== null} className={actionClass.secondary}>
            {pending === "generate" ? "Retrying…" : "Retry Generation"}
          </button>
        )}
        <button type="button" onClick={onRefresh} disabled={!actions.canRefresh || pending !== null} className={actionClass.secondary}>
          {pending === "refresh" ? "Refreshing…" : "Refresh from Latest Answers"}
        </button>
        <p className={mutedClass}>Rebuilds the document from all approved answers. This replaces the current text.</p>
        <button type="button" onClick={onTogglePreview} disabled={!actions.canEdit} className={actionClass.subtle}>
          {isPreviewing ? "Edit Markdown" : "Preview Document"}
        </button>
        <button
          type="button"
          onClick={onSave}
          disabled={!actions.canSave || pending !== null}
          className={actionClass.secondary}
        >
          {pending === "save" ? "Saving…" : "Save Changes"}
        </button>
        <button
          type="button"
          onClick={onApprove}
          disabled={!actions.canApprove || pending !== null}
          className={actionClass.primary}
        >
          {pending === "approve" ? "Approving…" : isApproved ? "Approved" : "Approve Document"}
        </button>
        <button
          type="button"
          onClick={onAddToContextLibrary}
          disabled={!actions.canAddToContext || pending !== null}
          className={actionClass.primary}
        >
          {pending === "add" ? "Adding…" : isAdded ? "Added to Context Library" : "Add to Context Library"}
        </button>
        {isDirty && !pending && (
          <p className={mutedClass}>Save your changes before approving or adding the document.</p>
        )}
      </section>

      <section className={`${cardClass} flex flex-col gap-(--space-2) p-(--space-4)`} aria-labelledby="document-download-title">
        <h2 id="document-download-title" className={sectionTitleClass}>Download</h2>
        {FORMATS.map(({ format, label }) => (
          <button
            key={format}
            type="button"
            onClick={() => onDownload(format)}
            disabled={!actions.canDownload || downloading !== null}
            className={actionClass.subtle}
          >
            {downloading === format ? <Spinner className="mr-2 inline size-4" /> : null}
            {downloading === format ? "Preparing…" : label}
          </button>
        ))}
        <p className={mutedClass}>
          {actions.canDownload ? "Downloads contain the saved text." : "Save your changes to download the document."}
        </p>
      </section>
    </aside>
  );
}
