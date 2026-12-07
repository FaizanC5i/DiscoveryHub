"use client";

import { useState } from "react";
import { InfoIcon } from "@/components/icons";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Spinner } from "@/components/ui/Spinner";
import { cn } from "@/lib/cn";
import { FEATURED } from "../constants/featuredCheckpoints";
import { useUserDiscovery } from "../hooks/useUserDiscovery";
import type { DiscoveryPillarKey } from "../services/userDiscoveryService";
import type { CheckpointCard } from "../types/userDiscovery";
import { CheckpointReviewPanel } from "./CheckpointReviewPanel";
import { type ReviewState, reviewStateOf } from "../utils/cardStatus";

const FEATURED_CODES = new Set<string>(Object.values(FEATURED));

const PILLAR_LABEL: Record<DiscoveryPillarKey, string> = {
  user: "User Discovery",
  tech: "Tech Discovery",
};

type Filter = "open" | "all";

/** Left accent per review state: red = not answered, yellow = needs approval, green = approved. */
const ACCENT: Record<ReviewState, string> = {
  "not-answered": "border-l-(--color-status-error)",
  "needs-approval": "border-l-(--color-status-warning)",
  approved: "border-l-(--color-status-success)",
};

function isApproved(card: CheckpointCard): boolean {
  return card.current_answer?.status === "APPROVED";
}

function gapOf(card: CheckpointCard): { label: string; tone: "error" | "warning" | "success" } {
  switch (reviewStateOf(card)) {
    case "approved":
      return { label: "Answered", tone: "success" };
    case "needs-approval":
      return card.pending_proposal?.agent_status === "Needs Clarification"
        ? { label: "Clarification needed", tone: "warning" }
        : { label: "Needs approval", tone: "warning" };
    case "not-answered":
      return card.chunk_count === 0
        ? { label: "Critical gap", tone: "error" }
        : { label: "Not answered", tone: "error" };
  }
}

function missingTextOf(card: CheckpointCard): string {
  if (card.pending_proposal?.missing_information[0]) return card.pending_proposal.missing_information[0];
  if (card.chunk_count === 0) return "No evidence in your library yet.";
  return "Answer not generated yet.";
}

function sourcesOf(card: CheckpointCard): string[] {
  return Array.from(new Set(card.evidence.map((item) => item.source_title))).slice(0, 3);
}

interface UserDiscoveryChecklistProps {
  projectId: number;
  /** "carousel": cards scroll sideways on the page. "stack": cards stack and scroll down (used in the modal). */
  layout?: "carousel" | "stack";
  /** Which agent's checkpoints to list. "user" (default) or "tech". */
  pillar?: DiscoveryPillarKey;
}

/** Same layout as the pillar checklist: summary tags, open/all toggle, horizontal question cards. */
export function UserDiscoveryChecklist({ projectId, layout = "carousel", pillar = "user" }: UserDiscoveryChecklistProps) {
  const stacked = layout === "stack";
  const label = PILLAR_LABEL[pillar];
  const ud = useUserDiscovery(projectId, pillar);
  const [openId, setOpenId] = useState<number | null>(null);
  const [filter, setFilter] = useState<Filter>("open");

  // Featured cards are shown on the Overview page, so the User checklist leaves them out.
  const cards = (ud.overview?.checkpoints ?? []).filter(
    (c) => pillar !== "user" || !FEATURED_CODES.has(c.checkpoint.code),
  );
  const selected = cards.find((c) => c.checkpoint.id === openId) ?? null;
  const answeredCount = cards.filter(isApproved).length;
  const needsAttention = (c: CheckpointCard) => !isApproved(c) || c.pending_proposal !== null;
  const openCount = cards.filter(needsAttention).length;
  const criticalCount = cards.filter((c) => !isApproved(c) && c.chunk_count === 0).length;
  const percent = cards.length ? Math.round((answeredCount / cards.length) * 100) : 0;
  const visible = filter === "open" ? cards.filter(needsAttention) : cards;

  async function handleApprove(proposalId: number, text: string, proposedText: string) {
    const edited = text.trim() !== proposedText.trim();
    const ok = await ud.approve(proposalId, edited ? text : undefined);
    if (ok) setOpenId(null);
  }

  const toggleClass = (active: boolean) =>
    cn(
      "h-9 rounded-control px-4 text-body-medium font-semibold transition-colors",
      "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-brand-strong",
      active ? "bg-surface text-fg-brand" : "text-fg hover:text-fg-muted",
    );

  return (
    <Card className="flex flex-col gap-6 p-6 lg:p-8">
      <div className="flex flex-col gap-4">
        <h2 className="text-title-large font-semibold text-fg">{label} checklist</h2>

        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="brand" className="gap-2 rounded-full px-3 py-1 text-body-small">
            <span aria-hidden="true" className="size-2 rounded-full bg-accent" />
            {percent}% answered
          </Badge>
          <Badge tone="error" className="gap-2 rounded-full px-3 py-1 text-body-small">
            <span aria-hidden="true" className="size-2 rounded-full bg-error" />
            {criticalCount} critical gaps
          </Badge>
          <Badge tone="success" className="gap-2 rounded-full px-3 py-1 text-body-small">
            <span aria-hidden="true" className="size-2 rounded-full bg-success" />
            {answeredCount} / {cards.length} answered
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
        <p className="max-w-3xl text-body-large text-fg-muted">
          Questions for each {label} checkpoint. Open a question to review the agent&apos;s answer or add your own.
        </p>

        <div role="group" aria-label="Show questions" className="flex shrink-0 rounded-control bg-surface-muted p-1">
          <button
            type="button"
            aria-pressed={filter === "open"}
            onClick={() => setFilter("open")}
            className={toggleClass(filter === "open")}
          >
            Open questions ({openCount})
          </button>
          <button
            type="button"
            aria-pressed={filter === "all"}
            onClick={() => setFilter("all")}
            className={toggleClass(filter === "all")}
          >
            All items ({cards.length})
          </button>
        </div>
      </div>

      {ud.error ? (
        <p role="alert" className="text-body-small text-error">
          {ud.error}
        </p>
      ) : null}

      {ud.overview?.running ? <Spinner label={`Generating answers for the ${label} questions...`} /> : null}

      {!ud.overview ? <p className="text-body-small text-fg-muted">Loading...</p> : null}

      {ud.overview && visible.length === 0 ? (
        <p className="rounded-card bg-success-subtle p-4 text-body-medium text-badge-success-fg">
          Every question in this checklist is answered.
        </p>
      ) : (
        <ul
          aria-label="Checklist questions"
          tabIndex={0}
          className={cn(
            "focus-visible:outline-2 focus-visible:outline-border-brand-strong",
            stacked
              ? "flex flex-col gap-4"
              : "-mx-1 flex snap-x gap-4 overflow-x-auto px-1 pb-3",
          )}
        >
          {visible.map((card) => {
            const gap = gapOf(card);
            const approved = isApproved(card);
            const sources = sourcesOf(card);
            return (
              <li key={card.checkpoint.id} className={stacked ? "flex" : "flex shrink-0"}>
                <article
                  aria-labelledby={`question-${card.checkpoint.id}`}
                  data-review-state={reviewStateOf(card)}
                  onClick={() => setOpenId(card.checkpoint.id)}
                  className={cn(
                    "flex cursor-pointer flex-col gap-3 rounded-card hover:border-border-brand-strong border border-l-4 border-border-disabled bg-surface p-5",
                    stacked ? "w-full" : "w-90 shrink-0 snap-start",
                    ACCENT[reviewStateOf(card)],
                  )}
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-caption font-semibold text-fg-muted">
                      {card.checkpoint.code} · {!approved ? "OPEN" : card.pending_proposal ? "NEW PROPOSAL" : "ANSWERED"}
                    </p>
                    <Badge tone={gap.tone} className="rounded-full px-3">
                      {gap.label}
                    </Badge>
                  </div>

                  <h3 id={`question-${card.checkpoint.id}`} className="text-title-small font-semibold text-fg">
                    {card.checkpoint.question}
                  </h3>

                  <p className="line-clamp-2 text-body-medium text-fg-muted">
                    <span className="font-semibold text-fg">{approved ? "Answer:" : "Missing:"}</span>{" "}
                    {approved ? card.current_answer?.text : missingTextOf(card)}
                  </p>

                  <div className="flex flex-wrap items-center gap-2 text-caption text-fg-muted">
                    <span>Source:</span>
                    {sources.length === 0 ? <span>None yet</span> : null}
                    {sources.map((source) => (
                      <Badge key={source} tone="neutral" className="rounded-full px-2.5">
                        {source}
                      </Badge>
                    ))}
                  </div>

                  <div className="mt-auto flex flex-wrap items-center gap-4 border-t border-border-disabled pt-4">
                    <Button variant="secondary" size="sm" onClick={() => setOpenId(card.checkpoint.id)}>
                      {card.pending_proposal ? "Review" : approved ? "View answer" : "Answer"}
                    </Button>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      )}

      {selected ? (
        <CheckpointReviewPanel
          key={selected.checkpoint.id}
          card={selected}
          busy={ud.busy}
          error={ud.error}
          onClose={() => setOpenId(null)}
          onApprove={(proposalId, text) =>
            handleApprove(proposalId, text, selected.pending_proposal?.proposed_answer ?? "")
          }
          onSubmitInput={async (text) => {
            await ud.submitInput(selected.checkpoint.id, text);
          }}
        />
      ) : null}
    </Card>
  );
}
