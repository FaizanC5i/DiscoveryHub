"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";

const ANALYSIS_STAGES = [
  "Reading the document",
  "Identifying key topics",
  "Matching to discovery checkpoints",
];
const STAGE_INTERVAL_MS = 2200;

/**
 * Shown on a source while it is extracted, split and mapped. The stages cycle as a visual cue;
 * they are not measured progress, because the server does not report how far along a file is.
 */
export function AnalyzingIndicator({ className }: { className?: string }) {
  const [stage, setStage] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setStage((current) => (current + 1) % ANALYSIS_STAGES.length), STAGE_INTERVAL_MS);
    return () => clearInterval(timer);
  }, []);

  return (
    <div role="status" aria-label="Analyzing document" className={cn("flex flex-col gap-2", className)}>
      <div className="flex items-center gap-2">
        <span aria-hidden="true" className="flex items-center gap-1">
          {[0, 1, 2].map((dot) => (
            <span
              key={dot}
              className="size-1.5 rounded-full bg-accent animate-bounce motion-reduce:animate-none"
              style={{ animationDelay: `${dot * 150}ms` }}
            />
          ))}
        </span>
        <p className="text-caption font-medium text-fg-muted">{ANALYSIS_STAGES[stage]}…</p>
      </div>
      <ShimmerBar />
    </div>
  );
}

/** A small pulsing dot with a label, shown in place of a status while a source is being processed. */
export function ProcessingBadge({ label = "Processing" }: { label?: string }) {
  return (
    <span
      className="inline-flex shrink-0 items-center gap-2 rounded-chip bg-badge-brand-bg px-2 py-0.5 text-caption font-medium text-badge-brand-fg"
    >
      <span className="relative flex size-2">
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent opacity-75 motion-reduce:animate-none" />
        <span className="relative inline-flex size-2 rounded-full bg-accent" />
      </span>
      {label}
    </span>
  );
}

/** A thin track with a light sweeping across it. It says work is running without saying how far along. */
export function ShimmerBar({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn("relative h-1 w-full overflow-hidden rounded-full bg-surface-disabled", className)}>
      <div className="absolute inset-y-0 left-0 w-1/3 rounded-full bg-linear-to-r from-transparent via-accent to-transparent animate-context-shimmer motion-reduce:animate-none" />
    </div>
  );
}

/** Shown above the source list while at least one file or note is still being processed. */
export function ProcessingPanel({ count }: { count: number }) {
  return (
    <div role="status" className="flex flex-col gap-3 rounded-card bg-page p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-body-small font-semibold text-fg">
          {count === 1 ? "Processing 1 item" : `Processing ${count} items`}
        </p>
        <ProcessingBadge label="In progress" />
      </div>
      <ShimmerBar />
      <p className="text-caption text-fg-muted">
        Extracting text, splitting it into sections and mapping it to discovery checkpoints.
      </p>
    </div>
  );
}
