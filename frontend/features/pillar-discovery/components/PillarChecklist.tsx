"use client";

import { useState } from "react";
import { InfoIcon } from "@/components/icons";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/cn";
import type { ChecklistQuestion, PillarProgress } from "../types/pillar-discovery.types";

type Filter = "open" | "all";

interface PillarChecklistProps {
  title: string; // "Tech Discovery checklist"
  description: string;
  questions: ChecklistQuestion[];
  progress: PillarProgress;
}

/**
 * Checklist card for pillars without a backend yet (Tech Discovery). Same layout as the
 * User Discovery checklist: summary tags, Open questions / All items toggle, and the
 * horizontal question cards.
 */
export function PillarChecklist({ title, description, questions, progress }: PillarChecklistProps) {
  const [filter, setFilter] = useState<Filter>("open");
  const [notice, setNotice] = useState<string | null>(null);

  const visible = filter === "open" ? questions.filter((q) => q.status === "open") : questions;

  const toggleClass = (active: boolean) =>
    cn(
      "h-9 rounded-control px-4 text-body-medium font-semibold transition-colors",
      "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-brand-strong",
      active ? "bg-surface text-fg-brand" : "text-fg hover:text-fg-muted",
    );

  return (
    <Card className="flex flex-col gap-6 p-6 lg:p-8">
      <div className="flex flex-col gap-4">
        <h2 className="text-title-large font-semibold text-fg">{title}</h2>

        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="brand" className="gap-2 rounded-full px-3 py-1 text-body-small">
            <span aria-hidden="true" className="size-2 rounded-full bg-accent" />
            {progress.percent}% answered
          </Badge>
          <Badge tone="error" className="gap-2 rounded-full px-3 py-1 text-body-small">
            <span aria-hidden="true" className="size-2 rounded-full bg-error" />
            {progress.criticalGaps} critical gaps
          </Badge>
          <Badge tone="success" className="gap-2 rounded-full px-3 py-1 text-body-small">
            <span aria-hidden="true" className="size-2 rounded-full bg-success" />
            {progress.answered} / {progress.total} answered
          </Badge>
          <span
            role="img"
            aria-label="Only reviewed answers count toward the target. Uploading evidence does not close a gap on its own."
            title="Only reviewed answers count toward the target. Uploading evidence does not close a gap on its own."
            className="inline-flex text-accent"
          >
            <InfoIcon className="size-5" />
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <p className="max-w-3xl text-body-large text-fg-muted">{description}</p>

        <div role="group" aria-label="Show questions" className="flex shrink-0 rounded-control bg-surface-muted p-1">
          <button
            type="button"
            aria-pressed={filter === "open"}
            onClick={() => setFilter("open")}
            className={toggleClass(filter === "open")}
          >
            Open questions ({progress.open})
          </button>
          <button
            type="button"
            aria-pressed={filter === "all"}
            onClick={() => setFilter("all")}
            className={toggleClass(filter === "all")}
          >
            All items ({progress.total})
          </button>
        </div>
      </div>

      {notice ? (
        <p role="status" className="rounded-card bg-surface-muted p-4 text-body-medium text-fg-muted">
          {notice}
        </p>
      ) : null}

      {visible.length === 0 ? (
        <p className="rounded-card bg-success-subtle p-4 text-body-medium text-badge-success-fg">
          Every question in this checklist is answered.
        </p>
      ) : (
        <ul
          aria-label="Checklist questions"
          tabIndex={0}
          className="-mx-1 flex snap-x gap-4 overflow-x-auto px-1 pb-3 focus-visible:outline-2 focus-visible:outline-border-brand-strong"
        >
          {visible.map((question) => {
            const isOpen = question.status === "open";
            return (
              <li key={question.id} className="flex shrink-0">
                <article
                  aria-labelledby={`question-${question.id}`}
                  className="flex w-90 shrink-0 snap-start flex-col gap-3 rounded-card border border-border-disabled bg-surface p-5"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-caption font-semibold text-fg-muted">
                      {question.id} · {isOpen ? "OPEN" : "ANSWERED"}
                    </p>
                    {isOpen ? (
                      <Badge tone={question.priority === "critical" ? "error" : "warning"} className="rounded-full px-3">
                        {question.priority === "critical" ? "Critical gap" : "Recommended"}
                      </Badge>
                    ) : (
                      <Badge tone="success" className="rounded-full px-3">
                        Answered
                      </Badge>
                    )}
                  </div>

                  <h3 id={`question-${question.id}`} className="text-title-small font-semibold text-fg">
                    {question.question}
                  </h3>

                  <p className="line-clamp-2 text-body-medium text-fg-muted">
                    <span className="font-semibold text-fg">{isOpen ? "Missing:" : "Answer:"}</span>{" "}
                    {isOpen ? question.missing : question.answer}
                  </p>

                  <div className="flex flex-wrap items-center gap-2 text-caption text-fg-muted">
                    <span>Source:</span>
                    {question.sources.length === 0 ? <span>None yet</span> : null}
                    {question.sources.map((source) => (
                      <Badge key={source} tone="neutral" className="rounded-full px-2.5">
                        {source}
                      </Badge>
                    ))}
                  </div>

                  <div className="mt-auto flex flex-wrap items-center gap-4 border-t border-border-disabled pt-4">
                    {/* PLACEHOLDER: answering needs the Tech Discovery backend. */}
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        setNotice(`Answering ${title.replace(/ checklist$/, "")} questions will work once its backend is connected.`)
                      }
                    >
                      {isOpen ? "Answer" : "View answer"}
                    </Button>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
