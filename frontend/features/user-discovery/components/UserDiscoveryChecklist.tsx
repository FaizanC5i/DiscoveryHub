"use client";

import { useState } from "react";
import { ArrowRightIcon, CheckAllIcon, InfoIcon } from "@/components/icons";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { AgentWorking, InlineLoading } from "@/components/feedback/AgentActivity";
import { cn } from "@/lib/cn";
import { useUserDiscovery } from "../hooks/useUserDiscovery";
import type { DiscoveryPillarKey } from "../services/userDiscoveryService";
import type { CheckpointCard } from "../types/userDiscovery";
import { CheckpointReviewPanel } from "./CheckpointReviewPanel";
import { reviewStateOf } from "../utils/cardStatus";

const PILLAR_LABEL: Record<DiscoveryPillarKey, string> = {
  user: "User Discovery",
  tech: "Tech Discovery",
  data: "Data Discovery",
};

type Filter = "open" | "all";

function isApproved(card: CheckpointCard): boolean {
  return card.current_answer?.status === "APPROVED";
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
  /** "carousel": cards scroll sideways. "stack": cards stack and scroll down. */
  layout?: "carousel" | "stack";
  /** Which agent's checkpoints to list. "user" (default), "tech" or "data". */
  pillar?: DiscoveryPillarKey;
  /** When set, a question click calls this instead of opening the panel here (the caller shows it). */
  onOpenQuestion?: (card: CheckpointCard) => void;
  /** The pillar's phases, to name the phase each checkpoint belongs to. */
  phases?: { id: string; name: string }[];
  /** "Get help" click: scroll to the artifact (by name) in the phase, or to the phase when no artifact is given. */
  onGetHelp?: (phaseId: string | null, artifactName?: string) => void;
}

const HELP_LINK =
  "min-w-0 max-w-full truncate text-body-small font-semibold text-fg-brand hover:text-fg-brand-strong " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-brand-strong";

/** The "Get help" links of one card: the artifacts that answer it, or its phase when no artifact does. */
function GetHelpLinks({
  artifacts,
  phaseId,
  phaseName,
  onGetHelp,
}: {
  artifacts: string[];
  phaseId: string | null;
  phaseName: string | null;
  onGetHelp?: (phaseId: string | null, artifactName?: string) => void;
}) {
  if (artifacts.length === 0 && !phaseName) return null;
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-caption text-fg-muted">
      <span className="font-semibold text-fg">Get help:</span>
      {artifacts.length === 0 ? (
        <button
          type="button"
          title={`Go to the ${phaseName} phase`}
          className={HELP_LINK}
          onClick={(event) => {
            event.stopPropagation();
            onGetHelp?.(phaseId);
          }}
        >
          {phaseName} phase ↓
        </button>
      ) : (
        artifacts.map((name) => (
          <button
            key={name}
            type="button"
            title={`Go to ${name}`}
            className={HELP_LINK}
            onClick={(event) => {
              event.stopPropagation();
              onGetHelp?.(phaseId, name);
            }}
          >
            {name} ↓
          </button>
        ))
      )}
    </div>
  );
}

/** Same layout as the pillar checklist: summary tags, open/all toggle, horizontal question cards. */
export function UserDiscoveryChecklist({
  projectId,
  layout = "carousel",
  pillar = "user",
  onOpenQuestion,
  phases = [],
  onGetHelp,
}: UserDiscoveryChecklistProps) {
  const stacked = layout === "stack";
  const label = PILLAR_LABEL[pillar];
  const ud = useUserDiscovery(projectId, pillar);
  const [openId, setOpenId] = useState<number | null>(null);
  const [filter, setFilter] = useState<Filter>("open");

  // Every active checkpoint of the pillar, so these counts match the database and the scores.
  const cards = ud.overview?.checkpoints ?? [];
  const selected = cards.find((c) => c.checkpoint.id === openId) ?? null;

  function openQuestion(card: CheckpointCard) {
    if (onOpenQuestion) onOpenQuestion(card);
    else setOpenId(card.checkpoint.id);
  }
  const answeredCount = cards.filter(isApproved).length;
  const needsAttention = (c: CheckpointCard) => !isApproved(c) || c.pending_proposal !== null;
  const openCount = cards.filter(needsAttention).length;
  const criticalCount = cards.filter((c) => !isApproved(c) && c.chunk_count === 0).length;
  const percent = cards.length ? Math.round((answeredCount / cards.length) * 100) : 0;
  const visible = filter === "open" ? cards.filter(needsAttention) : cards;

  const pendingTotal = cards.filter((c) => c.pending_proposal !== null).length;

  async function handleApproveAll() {
    if (pendingTotal === 0) return;
    const noun = pendingTotal === 1 ? "proposed answer" : "proposed answers";
    if (!window.confirm(`Approve all ${pendingTotal} ${noun} in the ${label} without reviewing each one?`)) return;
    await ud.approveAll();
  }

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
        <h2 className="text-title-large font-semibold text-fg">{label}</h2>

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
          <button
            type="button"
            onClick={handleApproveAll}
            disabled={pendingTotal === 0 || ud.busy}
            aria-label={`Approve all ${pendingTotal} proposed answers`}
            title={pendingTotal === 0 ? "No proposals waiting for approval" : "Approve all proposed answers"}
            className="ml-auto inline-flex size-8 shrink-0 items-center justify-center rounded-control text-icon hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-border-brand-strong disabled:opacity-40"
          >
            <CheckAllIcon className="size-4" />
          </button>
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

      {ud.overview?.running ? <AgentWorking label={`Generating answers for the ${label} questions…`} /> : null}

      {!ud.overview ? <InlineLoading label="Loading questions…" /> : null}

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
            const state = reviewStateOf(card);
            const approved = isApproved(card);
            const answered = !approved && state !== "not-answered";
            // Same rule as the critical count above: no approved answer and no evidence yet.
            const critical = !approved && card.chunk_count === 0;
            const sources = sourcesOf(card);
            return (
              <li key={card.checkpoint.id} className={stacked ? "flex" : "flex shrink-0"}>
                <article
                  aria-labelledby={`question-${card.checkpoint.id}`}
                  data-review-state={state}
                  onClick={() => openQuestion(card)}
                  className={cn(
                    "flex cursor-pointer flex-col gap-3 rounded-card hover:ring-1 hover:ring-border-disabled border border-l-4 border-border-disabled bg-(--color-bg-default-secondary) p-5",
                    stacked ? "w-full" : "w-90 shrink-0 snap-start",
                    "min-w-0 overflow-hidden",
                    critical && "border-l-(--color-status-error)",
                  )}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-caption font-semibold text-fg-muted">{card.checkpoint.code}</p>
                      {card.checkpoint.phase_code ? (
                        <Badge tone="neutral" className="rounded-full px-2.5">
                          {phases.find((p) => p.id === card.checkpoint.phase_code)?.name ?? card.checkpoint.phase_code}
                        </Badge>
                      ) : null}
                      {critical ? (
                        <Badge tone="error" className="rounded-full px-3">
                          Critical
                        </Badge>
                      ) : null}
                    </div>
                    {approved ? (
                      <Badge tone="success" className="rounded-full px-3">
                        Approved
                      </Badge>
                    ) : answered ? (
                      <Badge tone="brand" className="rounded-full px-3">
                        Answered
                      </Badge>
                    ) : null}
                  </div>

                  <h3 id={`question-${card.checkpoint.id}`} className="text-title-small font-semibold text-fg">
                    {card.checkpoint.question}
                  </h3>

                  <p className="line-clamp-2 text-body-medium text-fg-muted">
                    <span className="font-semibold text-fg">{approved || state === "not-answered" ? "Answer:" : "Missing:"}</span>{" "}
                    {approved ? card.current_answer?.text : missingTextOf(card)}
                  </p>

                  <div className="flex flex-wrap items-center gap-2 text-caption text-fg-muted">
                    <span>Source:</span>
                    {sources.length === 0 ? <span>None yet</span> : null}
                    {sources.map((source) => (
                      <Badge key={source} tone="neutral" className="max-w-full truncate rounded-full px-2.5" title={source}>
                        {source}
                      </Badge>
                    ))}
                  </div>

                  {(card.suggested_artifact_details ?? []).length > 0 ? (
                    <div className="flex min-w-0 flex-wrap items-center gap-2 text-caption text-fg-muted">
                      <span>Artifacts:</span>
                      {(card.suggested_artifact_details ?? []).map((artifact) => (
                        <Badge key={artifact.name} tone="brand" className="max-w-full truncate rounded-full px-2.5" title={artifact.name}>
                          {artifact.name}
                        </Badge>
                      ))}
                    </div>
                  ) : null}

                  <div className="mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-t border-border-disabled pt-4">
                    <GetHelpLinks
                      artifacts={card.suggested_artifacts}
                      phaseId={card.checkpoint.phase_code}
                      phaseName={phases.find((p) => p.id === card.checkpoint.phase_code)?.name ?? null}
                      onGetHelp={onGetHelp}
                    />
                    <Button variant="brand" size="sm" onClick={() => openQuestion(card)}>
                      {card.pending_proposal ? "Review" : approved ? "View answer" : "Answer"}
                      <ArrowRightIcon className="size-4" />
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
          agentName={label}
          projectId={projectId}
          pillar={pillar}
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
