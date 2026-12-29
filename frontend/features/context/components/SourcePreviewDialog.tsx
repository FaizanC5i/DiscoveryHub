"use client";

import { useEffect, useState } from "react";
import { InlineLoading } from "@/components/feedback/AgentActivity";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { MarkdownPreview } from "@/features/mom-assistant/components/MarkdownPreview";
import { getSourceFile, getSourceText } from "../services/contextService";
import type { Source } from "../types/source";
import { formatFileSize } from "../utils/fileValidation";
import { saveFile } from "../utils/saveFile";

interface SourcePreviewDialogProps {
  projectId: number;
  source: Source;
  onClose: () => void;
}

/**
 * How the preview shows the file: PDFs and images as they are, Markdown rendered the same way as
 * the artifact pages, and other text as plain extracted text.
 */
type Viewer =
  | { kind: "pdf" | "image"; url: string }
  | { kind: "markdown"; text: string }
  | { kind: "text"; text: string };

function isMarkdownFile(source: Source): boolean {
  const name = (source.original_filename ?? source.title).toLowerCase();
  return name.endsWith(".md") || name.endsWith(".markdown") || source.mime_type === "text/markdown";
}

type LoadState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; viewer: Viewer };

/** Opens one uploaded document: its content to read, and a download button. */
export function SourcePreviewDialog({ projectId, source, onClose }: SourcePreviewDialogProps) {
  const [load, setLoad] = useState<LoadState>({ status: "loading" });
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const fileName = source.original_filename ?? source.title;
  const showsMarkdown = isMarkdownFile(source);

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;
    const isPdf = source.mime_type === "application/pdf";
    const isImage = source.mime_type.startsWith("image/");

    async function open() {
      try {
        if (isPdf || isImage) {
          const blob = await getSourceFile(projectId, source.id, true);
          objectUrl = URL.createObjectURL(blob);
          if (active) setLoad({ status: "ready", viewer: { kind: isPdf ? "pdf" : "image", url: objectUrl } });
          return;
        }
        const { text } = await getSourceText(projectId, source.id);
        const viewer: Viewer = showsMarkdown ? { kind: "markdown", text } : { kind: "text", text };
        if (active) setLoad({ status: "ready", viewer });
      } catch (err) {
        if (active) {
          setLoad({
            status: "error",
            message: err instanceof Error ? err.message : "This document could not be opened.",
          });
        }
      }
    }

    void open();
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [projectId, source.id, source.mime_type, showsMarkdown]);

  async function handleDownload() {
    setIsDownloading(true);
    setDownloadError(null);
    try {
      const blob = await getSourceFile(projectId, source.id, false);
      saveFile(blob, fileName);
    } catch (err) {
      setDownloadError(err instanceof Error ? err.message : "Could not download this file.");
    } finally {
      setIsDownloading(false);
    }
  }

  return (
    // The dialog has a fixed size. Only the viewer below scrolls, so the title and details stay in view.
    <Modal
      open
      onClose={onClose}
      title={source.title}
      className="h-[85dvh] w-[calc(100%-2rem)] max-w-5xl"
      contentClassName="h-full min-h-0"
    >
      <div className="flex min-h-0 flex-1 flex-col gap-4">
        <div className="flex shrink-0 flex-wrap items-start justify-between gap-3">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-1 text-body-small sm:grid-cols-3">
            <div>
              <dt className="text-fg-muted">File</dt>
              <dd className="m-0 break-all text-fg">{fileName}</dd>
            </div>
            <div>
              <dt className="text-fg-muted">Size</dt>
              <dd className="m-0 text-fg">{formatFileSize(source.file_size_bytes)}</dd>
            </div>
            <div>
              <dt className="text-fg-muted">Status</dt>
              <dd className="m-0 text-fg">{source.processing_status}</dd>
            </div>
          </dl>
          <Button variant="outline" size="sm" loading={isDownloading} disabled={isDownloading} onClick={handleDownload}>
            Download
          </Button>
        </div>

        {downloadError ? <Alert>{downloadError}</Alert> : null}
        {source.failure_reason ? <p className="text-caption text-error">{source.failure_reason}</p> : null}

        {load.status === "loading" ? <InlineLoading label="Opening document…" /> : null}
        {load.status === "error" ? <Alert>{load.message}</Alert> : null}

        {load.status === "ready" && load.viewer.kind === "pdf" ? (
          <div className="min-h-0 flex-1 overflow-hidden rounded-control border border-border-subtle bg-page">
            <iframe src={load.viewer.url} title={`Preview of ${fileName}`} className="size-full" />
          </div>
        ) : null}

        {load.status === "ready" && load.viewer.kind === "image" ? (
          <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto rounded-control border border-border-subtle bg-page p-4">
            {/* eslint-disable-next-line @next/next/no-img-element -- a blob URL from the file download */}
            <img src={load.viewer.url} alt={fileName} className="max-h-full max-w-full object-contain" />
          </div>
        ) : null}

        {load.status === "ready" && load.viewer.kind === "markdown" ? (
          load.viewer.text.trim() ? (
            <div className="min-h-0 flex-1 overflow-auto">
              <MarkdownPreview markdown={load.viewer.text} />
            </div>
          ) : (
            <p className="text-body-small text-fg-muted">This document has no readable text. Download it to open it.</p>
          )
        ) : null}

        {load.status === "ready" && load.viewer.kind === "text" ? (
          load.viewer.text.trim() ? (
            <pre className="min-h-0 flex-1 overflow-auto whitespace-pre-wrap break-words rounded-control border border-border-subtle bg-page p-4 font-(family-name:--font-family-secondary) text-body-small text-fg">
              {load.viewer.text}
            </pre>
          ) : (
            <p className="text-body-small text-fg-muted">
              This document has no readable text. Download it to open it.
            </p>
          )
        ) : null}
      </div>
    </Modal>
  );
}
