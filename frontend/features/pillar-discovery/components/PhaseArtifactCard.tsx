"use client";

import Link from "next/link";
import { useRef } from "react";
import { FileTextIcon } from "@/components/icons";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { Button, buttonStyles } from "@/components/ui/Button";
import { ACCEPT_ATTRIBUTE } from "@/features/context/utils/fileValidation";
import { CTA_LABEL, type GenerationState, SECTION_STATUS_LABEL } from "@/features/project-documents/utils/generation-state";
import type { PhaseArtifact, PhaseArtifactStatus } from "../types/pillar-discovery.types";

const STATUS: Record<PhaseArtifactStatus, { label: string; tone: BadgeTone }> = {
  uploaded: { label: "Uploaded", tone: "success" },
  "awaiting-review": { label: "Awaiting review", tone: "warning" },
  draft: { label: "Draft", tone: "brand" },
  "not-started": { label: "Not started", tone: "neutral" },
};

/** Section status colours for AI-generated artifacts (the same states the side panel shows). */
const GENERATION_TONE: Record<GenerationState, BadgeTone> = {
  "not-started": "neutral",
  generating: "brand",
  generated: "success",
  failed: "error",
};

interface PhaseArtifactCardProps {
  artifact: PhaseArtifact;
  position: number; // 1-based
  count: number;
  onUpload: (file: File) => Promise<void>;
  /** Set when the artifact has its own workspace page; the CTA then opens it. */
  createHref?: string;
  /** Set for AI-generated artifacts: the CTA, the Generated pill and the status follow it. */
  generation?: GenerationState;
}

/** One artifact inside a phase: "ARTIFACT 1 OF 3 · User personas". */
export function PhaseArtifactCard({ artifact, position, count, onUpload, createHref, generation }: PhaseArtifactCardProps) {
  const fileInput = useRef<HTMLInputElement>(null);
  const status = STATUS[artifact.status];
  const hasFile = Boolean(artifact.file);
  const isAi = generation !== undefined;

  return (
    <article
      aria-labelledby={`artifact-${artifact.id}`}
      className="flex min-w-0 flex-col gap-3 rounded-card border border-border-disabled bg-page p-5"
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-caption font-semibold text-fg-muted">
          ARTIFACT {position} OF {count}
        </p>
        {isAi ? (
          <Badge tone={GENERATION_TONE[generation]} shape="pill" className="px-3">
            {SECTION_STATUS_LABEL[generation]}
          </Badge>
        ) : (
          <Badge tone={status.tone} shape="pill" className="px-3">
            {status.label}
          </Badge>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <h4 id={`artifact-${artifact.id}`} className="text-title-small font-semibold text-fg">
          {artifact.title}
        </h4>
        {generation === "generated" ? (
          <Badge tone="success" shape="pill">Generated</Badge>
        ) : null}
      </div>
      <p className="text-body-medium text-fg-muted">{artifact.description}</p>
      <p className="text-body-small text-fg">Informs {artifact.informs.join(", ")}</p>

      {artifact.file ? (
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <span
            title={artifact.file.name}
            className="inline-flex max-w-full items-center gap-2 rounded-full border border-border-brand bg-surface-brand-subtle py-1.5 pl-3 pr-3.5 text-body-small text-fg"
          >
            <FileTextIcon className="size-4 shrink-0 text-fg-brand" />
            <span className="min-w-0 truncate font-semibold">{artifact.file.name}</span>
            <span className="shrink-0 text-caption text-fg-muted">{artifact.file.meta}</span>
          </span>
        </div>
      ) : null}

      <div className="mt-auto flex flex-col items-start gap-3 pt-2">
        <div className="flex flex-nowrap gap-2">
          {createHref ? (
            <Link href={createHref} className={buttonStyles({ variant: "secondary", size: "xs" })}>
              {isAi ? CTA_LABEL[generation] : hasFile ? "Open" : "Create"}
            </Link>
          ) : (
            /* PLACEHOLDER: Open and Create in platform have no design yet. */
            <Button variant="secondary" size="xs">
              {hasFile ? "Open" : "Create in platform"}
            </Button>
          )}
          <Button
            variant="outline"
            size="xs"
            onClick={() => fileInput.current?.click()}
          >
            {hasFile ? "Replace" : "Upload"}
          </Button>
          <input
            ref={fileInput}
            type="file"
            hidden
            accept={ACCEPT_ATTRIBUTE}
            aria-label={`Upload a file for ${artifact.title}`}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void onUpload(file);
            }}
          />
        </div>
        {/* PLACEHOLDER: templates are not available yet. */}
        <Button variant="link" className="text-body-small">
          Download template
        </Button>
      </div>
    </article>
  );
}