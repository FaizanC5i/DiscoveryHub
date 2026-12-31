"use client";

import { useState } from "react";
import { PageSubNav } from "@/components/navigation/PageSubNav";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { PageError, PageLoading } from "@/features/discovery/components/PageStatus";
import { GeneratingPlaceholder } from "@/features/project-overview/components/GeneratingPlaceholder";
import { documentParentHref, projectDocumentDefinition } from "../config/document-types";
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
  const [confirmRefreshOpen, setConfirmRefreshOpen] = useState(false);

  if (!definition) {
    return (
      <Alert>This document does not exist.</Alert>
    );
  }
  if (doc.loadError && !doc.document) return <PageError message={doc.loadError} onRetry={doc.retry} />;
  if (!doc.document || !doc.actions) return <PageLoading label="Loading document…" />;

  const { document, actions, draft, isDirty, pending, actionError } = doc;
  const isSaving = pending === "save";

  function refresh() {
    setConfirmRefreshOpen(true);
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

  const meta = STATUS_META[document.status];

  return (
    <>
      <PageSubNav
        backHref={documentParentHref(projectId, definition)}
        backLabel={`Back to ${definition.parentLabel}`}
        title={definition.title}
      />

      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_var(--space-56)]">
        <Card className="flex flex-col gap-6 p-6 lg:p-10">
          <header className="flex flex-col gap-3 border-b-2 border-border-strong pb-6">
            <img src="/brand/c5i-logo.png" alt="C5i Human • AI • Impact" className="h-12 w-auto self-start" />
            <p className="m-0 text-body-medium text-fg-muted">
              {definition.description}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={meta.tone}>{meta.label}</Badge>
              {document.version > 0 && (
                <span className="text-body-small text-fg-muted">
                  Version {document.version}
                </span>
              )}
            </div>
          </header>

          {actionError && <Alert>{actionError}</Alert>}
          {downloadError && <Alert>{downloadError}</Alert>}

          {document.status === "GENERATING" && document.content === null ? (
            <GeneratingPlaceholder label={`The ${definition.agentName} is writing the document…`} />
          ) : (
            <ProjectDocumentEditor
              markdown={draft}
              isPreviewing={isPreviewing}
              isEditable={actions.canEdit && !isSaving}
              onChange={doc.setDraft}
            />
          )}
        </Card>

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

      <ConfirmDialog
        open={confirmRefreshOpen}
        title="Rebuild the document?"
        description={`Rebuild the document from the latest approved answers? The current text will be replaced.${isDirty ? " Your unsaved edits will be discarded." : ""}`}
        confirmLabel="Rebuild"
        isConfirming={pending === "refresh"}
        onConfirm={() => {
          setConfirmRefreshOpen(false);
          void doc.refresh();
        }}
        onClose={() => setConfirmRefreshOpen(false)}
      />
    </>
  );
}
