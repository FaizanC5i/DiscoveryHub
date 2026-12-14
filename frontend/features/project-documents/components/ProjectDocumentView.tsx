"use client";

import Link from "next/link";
import { useState } from "react";
import { PageError, PageLoading } from "@/features/discovery/components/PageStatus";
import { cardClass } from "@/lib/ui-class-names";
import { projectDocumentDefinition } from "../config/document-types";
import { useProjectDocument } from "../hooks/useProjectDocument";
import { exportProjectDocument } from "../services/project-document.service";
import type { DocumentFormat } from "../types/project-document.types";
import { STATUS_META } from "../utils/status";
import { ProjectDocumentEditor } from "./ProjectDocumentEditor";
import { ProjectDocumentSidebar } from "./ProjectDocumentSidebar";

interface ProjectDocumentViewProps {
  projectId: string;
  /** From the URL, e.g. "solution-architecture" or "data-model". */
  documentSlug: string;
}

function saveFile(fileName: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

/**
 * A project document workspace (Solution Architecture, Data Model). The document is the main
 * column, with the C5i header as in the BRD; status, actions and downloads sit in a side panel.
 * Generation starts by itself on first open; approval and Add to Context Library are the user's choice.
 */
export function ProjectDocumentView({ projectId, documentSlug }: ProjectDocumentViewProps) {
  const definition = projectDocumentDefinition(documentSlug);
  const doc = useProjectDocument(projectId, documentSlug);
  // Open on the rendered document (tables, diagrams); the sidebar switches to the Markdown text.
  const [isPreviewing, setIsPreviewing] = useState(true);
  const [downloading, setDownloading] = useState<DocumentFormat | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  if (!definition) {
    return (
      <p role="alert" className="m-0 text-(length:--font-size-body-medium) text-(--color-text-default-subtle)">
        This document does not exist.
      </p>
    );
  }
  if (doc.loadError && !doc.document) return <PageError message={doc.loadError} onRetry={doc.retry} />;
  if (!doc.document || !doc.actions) return <PageLoading label="Loading document…" />;

  const { document, actions, draft, isDirty, pending, actionError } = doc;
  const isSaving = pending === "save";

  function refresh() {
    const warning = isDirty ? " Your unsaved edits will be discarded." : "";
    if (window.confirm(`Rebuild the document from the latest approved answers? The current text will be replaced.${warning}`)) {
      void doc.refresh();
    }
  }

  async function download(format: DocumentFormat) {
    setDownloading(format);
    setDownloadError(null);
    try {
      const { fileName, blob } = await exportProjectDocument(projectId, documentSlug, format);
      saveFile(fileName, blob);
    } catch (error) {
      setDownloadError(error instanceof Error ? error.message : "Could not download the document.");
    } finally {
      setDownloading(null);
    }
  }

  const badge = STATUS_META[document.status].badge;
  const label = STATUS_META[document.status].label;

  return (
    <div className="flex flex-col gap-(--space-6)">
      <nav aria-label="Breadcrumb" className="text-(length:--font-size-body-small) leading-(--line-height-body-small)">
        <ol className="m-0 flex list-none items-center gap-(--space-1) p-0">
          <li>
            <Link
              href={definition.parentPath(projectId)}
              className="text-(--color-text-default-subtle) no-underline hover:underline"
            >
              {definition.parentLabel}
            </Link>
          </li>
          <li aria-hidden="true" className="text-(--color-text-default-subtle)">›</li>
          <li aria-current="page" className="font-semibold">{definition.title}</li>
        </ol>
      </nav>

      <div className="grid grid-cols-1 items-start gap-(--space-5) lg:grid-cols-[minmax(0,1fr)_var(--space-56)]">
        <article className={`${cardClass} flex flex-col gap-(--space-5) p-(--space-5) lg:p-(--space-7)`}>
          <header className="flex flex-col gap-(--space-3) border-b-2 border-(--color-border-default-subtle) pb-(--space-5)">
            <img src="/brand/c5i-logo.png" alt="C5i Human • AI • Impact" className="h-12 w-auto self-start" />
            <h1 className="m-0 text-(length:--font-size-heading-5) leading-(--line-height-heading-5) font-medium">
              {definition.title}
            </h1>
            <p className="m-0 font-(family-name:--font-family-secondary) text-(length:--font-size-body-medium) leading-(--line-height-body-medium) text-(--color-text-default-subtle)">
              {definition.description}
            </p>
            <div className="flex flex-wrap items-center gap-(--space-2)">
              <span className={badge}>{label}</span>
              {document.version > 0 && (
                <span className="text-(length:--font-size-body-small) text-(--color-text-default-subtle)">
                  Version {document.version}
                </span>
              )}
            </div>
          </header>

          {actionError && (
            <p role="alert" className="m-0 text-(length:--font-size-body-small) leading-(--line-height-body-small) text-(--color-status-error)">
              {actionError}
            </p>
          )}
          {downloadError && (
            <p role="alert" className="m-0 text-(length:--font-size-body-small) leading-(--line-height-body-small) text-(--color-status-error)">
              {downloadError}
            </p>
          )}

          {document.status === "GENERATING" && document.content === null ? (
            <PageLoading label={`The ${definition.agentName} is writing the document…`} />
          ) : (
            <ProjectDocumentEditor
              markdown={draft}
              isPreviewing={isPreviewing}
              isEditable={actions.canEdit && !isSaving}
              onChange={doc.setDraft}
            />
          )}
        </article>

        <ProjectDocumentSidebar
          definition={definition}
          document={document}
          actions={actions}
          isDirty={isDirty}
          pending={pending}
          downloading={downloading}
          isPreviewing={isPreviewing}
          onTogglePreview={() => setIsPreviewing((value) => !value)}
          onRetry={() => void doc.generate()}
          onRefresh={refresh}
          onSave={() => void doc.save()}
          onApprove={() => void doc.approve()}
          onAddToContextLibrary={() => void doc.addToContextLibrary()}
          onDownload={(format) => void download(format)}
        />
      </div>
    </div>
  );
}
