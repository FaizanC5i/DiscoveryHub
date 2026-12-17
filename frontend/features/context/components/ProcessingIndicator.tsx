"use client";

import { useEffect, useState } from "react";
import { SignalMark } from "@/components/ui/SignalMark";
import { Spinner } from "@/components/ui/Spinner";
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
      {/* The style guide's generating chip: the Signal and the stage name, on the AI glow. */}
      <div className="ai-glow inline-flex items-center gap-2 self-start rounded-control bg-surface px-4 py-2">
        <SignalMark />
        <span className="text-body-small font-medium text-fg">{ANALYSIS_STAGES[stage]}…</span>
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
      <Spinner className="size-3 text-signal" />
      {label}
    </span>
  );
}

/** A thin track with a light sweeping across it. It says work is running without saying how far along. */
export function ShimmerBar({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn("relative h-1 w-full overflow-hidden rounded-full bg-surface-disabled", className)}>
      <div className="absolute inset-y-0 left-0 w-1/3 rounded-full bg-linear-to-r from-transparent via-signal to-transparent animate-context-shimmer motion-reduce:animate-none" />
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
