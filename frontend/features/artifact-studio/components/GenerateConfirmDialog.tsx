"use client";

import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import type { ArtifactReadiness } from "../types/artifact-studio.types";

interface GenerateConfirmDialogProps {
  open: boolean;
  projectId: string;
  artifactName: string;
  readiness: ArtifactReadiness;
  isGenerating: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

/**
 * "Generate before discovery is ready?" popup.
 */
export function GenerateConfirmDialog({
  open,
  projectId,
  artifactName,
  readiness,
  isGenerating,
  onConfirm,
  onClose,
}: GenerateConfirmDialogProps) {
  const missing = readiness.total - readiness.verified;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Generate before discovery is ready?"
      dismissible={!isGenerating}
    >
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-4 text-fg-muted">
          <p className="m-0">
            Discovery is {readiness.percent}% complete. This {artifactName} will flag {missing} missing items and exclude{" "}
            {readiness.awaitingReview} unreviewed answers. It will be an incomplete working draft, not client-ready, and
            generating it does not change discovery coverage.
          </p>
          <p className="m-0">Unknowns will be labelled, and only the selected evidence is used.</p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href={`/projects/${projectId}/discovery`}
            className="text-body-medium font-semibold text-fg-brand no-underline hover:underline"
          >
            Resolve gaps first
          </Link>
          <div className="flex gap-3">
            <Button variant="subtle" onClick={onClose}>
              Cancel
            </Button>
            <Button
              onClick={onConfirm}
              disabled={isGenerating}
              loading={isGenerating}
            >
              {isGenerating ? "Generating…" : "Approve and generate"}
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
