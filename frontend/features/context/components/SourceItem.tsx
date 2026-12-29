"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import type { Source } from "../types/source";
import { deleteSource, reprocessSource } from "../services/contextService";
import { formatFileSize } from "../utils/fileValidation";
import { isWorking } from "../utils/sourceFilters";
import { AnalyzingIndicator } from "./ProcessingIndicator";
import { SourcePreviewDialog } from "./SourcePreviewDialog";
import { SourceStatusBadge } from "./SourceStatusBadge";

interface SourceItemProps {
  projectId: number;
  source: Source;
}

export function SourceItem({ projectId, source }: SourceItemProps) {
  const router = useRouter();
  const [busy, setBusy] = useState<"retry" | "remove" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  async function run(action: "retry" | "remove") {
    setBusy(action);
    setError(null);
    try {
      if (action === "retry") {
        await reprocessSource(projectId, source.id);
      } else {
        await deleteSource(projectId, source.id);
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <li className="flex flex-col gap-2 py-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <button
            type="button"
            onClick={() => setIsPreviewOpen(true)}
            className="min-w-0 truncate rounded-control text-left text-body-medium font-semibold text-fg hover:text-fg-brand focus-visible:outline-2 focus-visible:outline-border-brand-strong"
            title={source.original_filename ?? undefined}
          >
            {source.title}
          </button>
          <p className="text-caption text-fg-muted">{formatFileSize(source.file_size_bytes)}</p>
        </div>
        <SourceStatusBadge status={source.processing_status} mappingPending={source.mapping_pending} />
      </div>

      {isWorking(source) ? <AnalyzingIndicator /> : null}

      {source.failure_reason ? <p className="text-caption text-error">{source.failure_reason}</p> : null}
      {error ? (
        <p role="alert" className="text-caption text-error">
          {error}
        </p>
      ) : null}

      <div className="flex gap-2">
        <Button size="sm" variant="outline" onClick={() => setIsPreviewOpen(true)}>
          Preview
        </Button>
        {source.processing_status === "failed" ? (
          <Button
            size="sm"
            variant="outline"
            loading={busy === "retry"}
            disabled={busy !== null}
            onClick={() => run("retry")}
          >
            Retry
          </Button>
        ) : null}
        <Button
          size="sm"
          variant="outline"
          loading={busy === "remove"}
          disabled={busy !== null}
          onClick={() => run("remove")}
        >
          Remove
        </Button>
      </div>

      {isPreviewOpen ? (
        <SourcePreviewDialog projectId={projectId} source={source} onClose={() => setIsPreviewOpen(false)} />
      ) : null}
    </li>
  );
}