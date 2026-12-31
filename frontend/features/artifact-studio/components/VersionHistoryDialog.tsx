"use client";

import { useEffect, useState } from "react";
import { InlineLoading } from "@/components/feedback/AgentActivity";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { MarkdownPreview } from "@/features/mom-assistant/components/MarkdownPreview";
import { saveFile } from "@/features/context/utils/saveFile";
import { exportArtifactDraft, MARKDOWN_EXPORT_OPTIONS } from "../services/artifact-studio.service";
import type { ArtifactCode, DraftVersion, ExportFormat } from "../types/artifact-studio.types";

interface VersionHistoryDialogProps {
  projectId: string;
  code: ArtifactCode;
  /** The document's name, for example "Business Requirements Document". */
  artifactName: string;
  versions: DraftVersion[];
  onClose: () => void;
}

const FORMAT_LABELS: Record<ExportFormat, string> = {
  md: "Markdown (.md)",
  docx: "Word (.docx)",
  pdf: "PDF (.pdf)",
};

type Preview =
  | { status: "loading"; version: DraftVersion }
  | { status: "ready"; version: DraftVersion; markdown: string }
  | { status: "error"; version: DraftVersion; message: string };

/**
 * Every saved version, newest first. Each one can be previewed (rendered like the artifact pages)
 * or downloaded in the chosen format. A version's file is built from the copy frozen when it was saved.
 */
export function VersionHistoryDialog({ projectId, code, artifactName, versions, onClose }: VersionHistoryDialogProps) {
  const [format, setFormat] = useState<ExportFormat>("md");
  const [downloading, setDownloading] = useState<number | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const newestFirst = [...versions].sort((a, b) => b.number - a.number);

  // While a preview is loading, fetch that version's Markdown: the same text its download holds.
  const loadingNumber = preview?.status === "loading" ? preview.version.number : null;
  useEffect(() => {
    if (loadingNumber === null) return;
    let active = true;
    exportArtifactDraft(projectId, code, MARKDOWN_EXPORT_OPTIONS, loadingNumber)
      .then(({ blob }) => blob.text())
      .then((markdown) => {
        if (active) {
          setPreview((current) =>
            current?.version.number === loadingNumber ? { status: "ready", version: current.version, markdown } : current,
          );
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setPreview((current) =>
            current?.version.number === loadingNumber
              ? {
                  status: "error",
                  version: current.version,
                  message: err instanceof Error ? err.message : "This version could not be opened.",
                }
              : current,
          );
        }
      });
    return () => {
      active = false;
    };
  }, [loadingNumber, projectId, code]);

  async function download(version: DraftVersion) {
    setDownloading(version.number);
    setDownloadError(null);
    try {
      const { fileName, blob } = await exportArtifactDraft(
        projectId,
        code,
        { format, includeSourceReferences: true, includeOpenQuestions: true },
        version.number,
      );
      saveFile(blob, fileName);
    } catch (err) {
      setDownloadError(err instanceof Error ? err.message : "Could not download this version.");
    } finally {
      setDownloading(null);
    }
  }

  const formatSelect = (
    <label className="flex items-center gap-2 text-body-medium text-fg-muted">
      Format
      <select
        value={format}
        onChange={(event) => setFormat(event.target.value as ExportFormat)}
        className="rounded-control border border-border-subtle bg-page px-2 py-1 text-body-medium text-fg"
      >
        {(Object.keys(FORMAT_LABELS) as ExportFormat[]).map((value) => (
          <option key={value} value={value}>
            {FORMAT_LABELS[value]}
          </option>
        ))}
      </select>
    </label>
  );

  if (preview) {
    return (
      <Modal
        open
        onClose={onClose}
        title={`${artifactName}: version ${preview.version.number}`}
        className="h-[85dvh] w-[calc(100%-2rem)] max-w-5xl"
        contentClassName="h-full min-h-0"
      >
        <div className="flex min-h-0 flex-1 flex-col gap-4">
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
            <Button variant="link" size="sm" onClick={() => setPreview(null)}>
              ← All versions
            </Button>
            <div className="flex flex-wrap items-center gap-3">
              {formatSelect}
              <Button
                variant="outline"
                size="sm"
                loading={downloading === preview.version.number}
                onClick={() => void download(preview.version)}
              >
                Download
              </Button>
            </div>
          </div>

          {downloadError ? <Alert>{downloadError}</Alert> : null}
          {preview.status === "loading" ? <InlineLoading label={`Opening version ${preview.version.number}…`} /> : null}
          {preview.status === "error" ? <Alert>{preview.message}</Alert> : null}
          {preview.status === "ready" ? (
            <div className="min-h-0 flex-1 overflow-auto">
              <MarkdownPreview markdown={preview.markdown} />
            </div>
          ) : null}
        </div>
      </Modal>
    );
  }

  return (
    <Modal open onClose={onClose} title="Version history" className="w-[calc(100%-2rem)] max-w-2xl">
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="m-0 text-body-medium text-fg-secondary">
            Each save is kept as it was saved. Edits made since then appear only in the current draft.
          </p>
          {formatSelect}
        </div>

        {downloadError ? <Alert>{downloadError}</Alert> : null}

        {newestFirst.length === 0 ? (
          <p className="m-0 text-body-medium text-fg-muted">No saved versions yet. Save a new version to keep one.</p>
        ) : (
          <ul className="m-0 flex list-none flex-col gap-3 p-0">
            {newestFirst.map((version) => (
              <li
                key={version.number}
                className="flex flex-wrap items-center justify-between gap-3 rounded-control border border-border-subtle bg-page p-4"
              >
                <div className="flex min-w-0 flex-col gap-1">
                  <span className="flex flex-wrap items-center gap-2 text-body-medium font-semibold text-fg">
                    Version {version.number}
                    {version.isCurrent ? (
                      <span className="rounded-full bg-surface-muted px-2 text-caption font-medium text-fg-muted">
                        Current
                      </span>
                    ) : null}
                  </span>
                  <span className="text-caption text-fg-muted">saved {version.label}</span>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPreview({ status: "loading", version })}
                    aria-label={`Preview version ${version.number}`}
                  >
                    Preview
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    loading={downloading === version.number}
                    onClick={() => void download(version)}
                    aria-label={`Download version ${version.number}`}
                  >
                    Download
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Modal>
  );
}
