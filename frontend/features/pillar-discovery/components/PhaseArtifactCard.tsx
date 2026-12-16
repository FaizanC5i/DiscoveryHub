"use client";

import Link from "next/link";
import { useRef } from "react";
import { FileTextIcon } from "@/components/icons";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { ACCEPT_ATTRIBUTE } from "@/features/context/utils/fileValidation";
import { cn } from "@/lib/cn";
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

/*
 * Compact buttons for artifact cards, as in the design (smaller than Button size "sm"
 * so both actions fit on one line). Colours match the team's Button variants:
 * secondary = brand outline, outline = neutral outline.
 */
const compactButton =
  "inline-flex h-8 shrink-0 items-center justify-center whitespace-nowrap rounded-control px-3 text-body-small font-semibold transition-colors " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-brand-strong";
const compactSecondary =
  "border border-border-brand bg-surface text-fg-brand hover:border-border-brand-strong hover:text-fg-brand-strong active:bg-surface-brand-subtle";
const compactOutline = "border border-border-disabled bg-surface text-fg hover:bg-surface-muted";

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
          <Badge tone={GENERATION_TONE[generation]} className="rounded-full px-3">
            {SECTION_STATUS_LABEL[generation]}
          </Badge>
        ) : (
          <Badge tone={status.tone} className="rounded-full px-3">
            {status.label}
          </Badge>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <h4 id={`artifact-${artifact.id}`} className="text-title-small font-semibold text-fg">
          {artifact.title}
        </h4>
        {generation === "generated" ? (
          // Subtle completed-state pill: the success badge colours, smaller than the status badge.
          <span className="inline-flex items-center rounded-full bg-badge-success-bg px-2 py-0.5 text-caption font-medium text-badge-success-fg">
            Generated
          </span>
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
            <Link href={createHref} className={cn(compactButton, compactSecondary, "no-underline")}>
              {isAi ? CTA_LABEL[generation] : hasFile ? "Open" : "Create"}
            </Link>
          ) : (
            /* PLACEHOLDER: Open and Create in platform have no design yet. */
            <button type="button" className={cn(compactButton, compactSecondary)}>
              {hasFile ? "Open" : "Create in platform"}
            </button>
          )}
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            className={cn(compactButton, compactOutline)}
          >
            {hasFile ? "Replace" : "Upload"}
          </button>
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
        <button
          type="button"
          className="text-body-small font-semibold text-fg-brand hover:text-fg-brand-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-brand-strong"
        >
          Download template
        </button>
      </div>
    </article>
  );
}