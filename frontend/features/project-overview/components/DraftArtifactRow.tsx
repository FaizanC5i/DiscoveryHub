"use client";

import Link from "next/link";
import { useState } from "react";
import { DownloadIcon } from "@/components/icons";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { DraftPreviewDialog } from "@/features/artifact-studio/components/DraftPreviewDialog";
import {
  exportArtifactDraft,
  MARKDOWN_EXPORT_OPTIONS,
} from "@/features/artifact-studio/services/artifact-studio.service";
import type { DraftArtifact } from "@/features/artifact-studio/services/serverArtifactService";
import { saveFile } from "@/features/context/utils/saveFile";
import { ROUTES } from "@/lib/constants";

interface DraftArtifactRowProps {
  projectId: number;
  draft: DraftArtifact;
}

/** One open draft on the Overview: download it, preview it, or go to its workspace. */
export function DraftArtifactRow({ projectId, draft }: DraftArtifactRowProps) {
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const workspaceHref = ROUTES.projectSection(projectId, `studio/${draft.code.toLowerCase()}`);

  async function handleDownload() {
    setIsDownloading(true);
    setError(null);
    try {
      const { fileName, blob } = await exportArtifactDraft(String(projectId), draft.code, MARKDOWN_EXPORT_OPTIONS);
      saveFile(blob, fileName);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not download this draft.");
    } finally {
      setIsDownloading(false);
    }
  }

  return (
    <li className="flex flex-col gap-3 rounded-control border border-border-subtle bg-page p-4">
      <div className="flex min-w-0 flex-col gap-1">
        <span className="text-body-medium font-semibold text-fg">{draft.name}</span>
        <span className="text-caption text-fg-muted">{draft.description}</span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" onClick={() => setIsPreviewing(true)} aria-label={`Preview ${draft.name} draft`}>
          Preview
        </Button>
        <Button
          variant="secondary"
          size="sm"
          loading={isDownloading}
          onClick={() => void handleDownload()}
          aria-label={`Download ${draft.name} draft`}
        >
          <DownloadIcon className="size-4" />
          Download
        </Button>
        <Link
          href={workspaceHref}
          className="ml-auto text-body-medium font-semibold text-fg-brand hover:underline"
          aria-label={`Open workspace for ${draft.name}`}
        >
          Open workspace →
        </Link>
      </div>

      {error ? <Alert>{error}</Alert> : null}

      {isPreviewing ? (
        <DraftPreviewDialog projectId={projectId} draft={draft} onClose={() => setIsPreviewing(false)} />
      ) : null}
    </li>
  );
}
