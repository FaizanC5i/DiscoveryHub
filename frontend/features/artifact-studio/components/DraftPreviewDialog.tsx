"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { InlineLoading } from "@/components/feedback/AgentActivity";
import { Alert } from "@/components/ui/Alert";
import { Button, buttonStyles } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { MarkdownPreview } from "@/features/mom-assistant/components/MarkdownPreview";
import { saveFile } from "@/features/context/utils/saveFile";
import { ROUTES } from "@/lib/constants";
import type { DraftArtifact } from "../services/serverArtifactService";
import { exportArtifactDraft, MARKDOWN_EXPORT_OPTIONS } from "../services/artifact-studio.service";

interface DraftPreviewDialogProps {
  projectId: number;
  draft: DraftArtifact;
  onClose: () => void;
}

type LoadState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; markdown: string; blob: Blob; fileName: string };

/**
 * Previews an open draft as the Markdown file it downloads: the same text, rendered the way the
 * artifact pages render it. The workspace link opens the draft editor for editing.
 */
export function DraftPreviewDialog({ projectId, draft, onClose }: DraftPreviewDialogProps) {
  const [load, setLoad] = useState<LoadState>({ status: "loading" });
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const workspaceHref = ROUTES.projectSection(projectId, `studio/${draft.code.toLowerCase()}`);

  useEffect(() => {
    let active = true;
    exportArtifactDraft(String(projectId), draft.code, MARKDOWN_EXPORT_OPTIONS)
      .then(async ({ fileName, blob }) => {
        const markdown = await blob.text();
        if (active) setLoad({ status: "ready", markdown, blob, fileName });
      })
      .catch((err: unknown) => {
        if (active) {
          setLoad({
            status: "error",
            message: err instanceof Error ? err.message : "This draft could not be opened.",
          });
        }
      });
    return () => {
      active = false;
    };
  }, [projectId, draft.code]);

  // The preview already holds the file, so Download saves that copy without a second request.
  function handleDownload() {
    if (load.status !== "ready") return;
    setDownloadError(null);
    try {
      saveFile(load.blob, load.fileName);
    } catch (err) {
      setDownloadError(err instanceof Error ? err.message : "Could not download this draft.");
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={`${draft.name} draft`}
      className="h-[85dvh] w-[calc(100%-2rem)] max-w-5xl"
      contentClassName="h-full min-h-0"
    >
      <div className="flex min-h-0 flex-1 flex-col gap-4">
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
          <p className="m-0 min-w-0 text-body-medium text-fg-secondary">{draft.description}</p>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" disabled={load.status !== "ready"} onClick={handleDownload}>
              Download
            </Button>
            <Link href={workspaceHref} className={buttonStyles({ variant: "primary", size: "sm" })}>
              Open workspace →
            </Link>
          </div>
        </div>

        {downloadError ? <Alert>{downloadError}</Alert> : null}
        {load.status === "loading" ? <InlineLoading label="Opening draft…" /> : null}
        {load.status === "error" ? <Alert>{load.message}</Alert> : null}

        {load.status === "ready" ? (
          <div className="min-h-0 flex-1 overflow-auto">
            <MarkdownPreview markdown={load.markdown} />
          </div>
        ) : null}
      </div>
    </Modal>
  );
}
