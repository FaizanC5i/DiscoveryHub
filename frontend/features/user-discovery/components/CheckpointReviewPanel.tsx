"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CloseIcon } from "@/components/icons";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Drawer } from "@/components/ui/Drawer";
import { Textarea } from "@/components/ui/Textarea";
import { suggestedArtifactHref } from "@/features/pillar-discovery/utils/artifact-workspaces";
import { projectDocumentHref } from "@/features/project-documents/config/document-types";
import type { CheckpointCard } from "../types/userDiscovery";
import { statusOf } from "../utils/cardStatus";
import type { DiscoveryPillarKey } from "../services/userDiscoveryService";
import { CheckpointEvidenceSection } from "./CheckpointEvidenceSection";

interface CheckpointReviewPanelProps {
  card: CheckpointCard;
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onApprove: (proposalId: number, text: string) => Promise<void>;
  onSubmitInput?: (text: string) => Promise<void>;
  /** Name of the agent that answers this question, e.g. "Tech Discovery". */
  agentName?: string;
  /** With the project and pillar, the panel loads and shows every chunk of evidence for the question. */
  projectId?: number;
  pillar?: DiscoveryPillarKey;
  /** Dims the page behind the panel (default on). */
  dimBackdrop?: boolean;
}

/** Badge colour for a document status: green when approved, brand while in progress, red when failed. */
function artifactTone(status: string | null): "success" | "brand" | "warning" | "error" | "neutral" {
  if (status === "APPROVED" || status === "ADDED_TO_CONTEXT_LIBRARY") return "success";
  if (status === "GENERATION_FAILED") return "error";
  if (status === "DRAFT") return "warning";
  if (status === "GENERATED" || status === "GENERATING") return "brand";
  return "neutral";
}

export function CheckpointReviewPanel({
  card,
  busy,
  error,
  onClose,
  onApprove,
  onSubmitInput,
  agentName = "User Discovery",
  projectId,
  pillar = "user",
  dimBackdrop = true,
}: CheckpointReviewPanelProps) {
  const proposal = card.pending_proposal;
  const approved = card.current_answer?.status === "APPROVED" ? card.current_answer : null;
  const [editedText, setEditedText] = useState(proposal?.proposed_answer ?? "");
  const [ownerText, setOwnerText] = useState(card.owner_input ?? "");
  const details = card.suggested_artifact_details ?? [];

  useEffect(() => {
    setEditedText(proposal?.proposed_answer ?? "");
  }, [proposal?.id]);

  const hasText = editedText.trim().length > 0;
  const textChanged = proposal ? editedText !== proposal.proposed_answer : false;
  const status = statusOf(card) ?? { label: "No answer yet", tone: "neutral" as const };

  async function handleApprove() {
    if (!proposal) return;
    await onApprove(proposal.id, editedText);
  }

  return (
    <Drawer label={`Review ${card.checkpoint.name}`} onClose={onClose} dismissible={!busy} dim={dimBackdrop}>
      <div className="flex h-full flex-col">
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-border-subtle p-6">
          <div className="flex min-w-0 flex-col gap-1.5">
            <span className="text-caption font-medium uppercase tracking-wide text-fg-muted">
              {card.checkpoint.code}
            </span>
            <h2 className="text-title-small font-semibold text-fg">{card.checkpoint.name}</h2>
            <Badge tone={status.tone}>{status.label}</Badge>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close panel"
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-control text-icon hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-border-brand-strong disabled:opacity-50"
          >
            <CloseIcon className="size-5" />
          </button>
        </div>

        <div className="flex flex-1 flex-col gap-6 overflow-y-auto p-6">
          <p className="text-body-small text-fg-muted">{card.checkpoint.question}</p>

          {details.length > 0 ? (
            <section className="flex flex-col gap-3">
              <h3 className="text-body-medium font-semibold text-fg">Artifacts to complete</h3>
              <p className="text-caption text-fg-muted">Completing these artifacts helps answer this checkpoint.</p>
              <ul className="flex flex-col gap-3">
                {details.map((artifact) => {
                  const href =
                    artifact.slug && projectId !== undefined ? projectDocumentHref(String(projectId), artifact.slug) : undefined;
                  return (
                    <li key={artifact.name} className="flex flex-col gap-2 rounded-card border border-border-subtle bg-page p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="m-0 text-body-medium font-semibold text-fg">{artifact.name}</p>
                        <Badge tone={artifactTone(artifact.status)} className="rounded-full px-3">
                          {artifact.status_label}
                        </Badge>
                      </div>
                      {artifact.description ? (
                        <p className="m-0 text-body-small text-fg-muted">{artifact.description}</p>
                      ) : null}
                      {href ? (
                        <Link href={href} className="self-start text-body-small font-semibold text-fg-brand hover:underline">
                          Open workspace →
                        </Link>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : card.suggested_artifacts.length > 0 ? (
            <section className="flex flex-col gap-2">
              <h3 className="text-body-medium font-semibold text-fg">Artifacts to complete</h3>
              <p className="text-caption text-fg-muted">Completing these artifacts helps answer this checkpoint.</p>
              <ul className="flex flex-col gap-2 pl-5 list-disc text-body-small text-fg">
                {card.suggested_artifacts.map((name) => {
                  const href = projectId !== undefined ? suggestedArtifactHref(String(projectId), name) : undefined;
                  return (
                    <li key={name}>
                      {href ? (
                        <Link href={href} className="font-medium text-fg underline underline-offset-2 hover:no-underline">
                          {name}
                        </Link>
                      ) : (
                        name
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : null}


          {error ? <Alert>{error}</Alert> : null}

          {approved ? (
            <section className="flex flex-col gap-2">
              <h3 className="text-body-medium font-semibold text-fg">Approved answer</h3>
              <div className="rounded-card border border-border-subtle bg-page p-4">
                <p className="whitespace-pre-line text-body-medium text-fg">{approved.text}</p>
              </div>
            </section>
          ) : null}

          {proposal ? (
            <section className="flex flex-col gap-4">
              <h3 className="text-body-medium font-semibold text-fg">
                {proposal.proposed_answer.trim() ? "Agent's proposed answer" : "No answer yet"}
              </h3>

              <Textarea
                value={editedText}
                onChange={(e) => setEditedText(e.target.value)}
                disabled={busy}
                rows={8}
                placeholder="Edit the agent's answer or write your own…"
              />

              {textChanged ? (
                <p className="text-caption text-fg-muted">Your edits will be saved when you approve.</p>
              ) : null}

              {proposal.missing_information.length > 0 ? (
                <details className="rounded-card border border-border-subtle p-4">
                  <summary className="cursor-pointer text-body-small font-semibold text-fg">
                    {`Missing information (${proposal.missing_information.length})`}
                  </summary>
                  <ul className="mt-3 list-disc pl-5 text-body-small text-fg-secondary">
                    {proposal.missing_information.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </details>
              ) : null}

              {proposal.clarification_questions.length > 0 ? (
                <div className="flex flex-col gap-2 rounded-card border border-border-subtle bg-page p-4">
                  <h4 className="text-body-small font-semibold text-fg">
                    {`The agent needs answers to ${proposal.clarification_questions.length === 1 ? "this question" : "these questions"}`}
                  </h4>
                  <ul className="list-disc pl-5 text-body-medium text-fg">
                    {proposal.clarification_questions.map((item, index) => (
                      <li key={`${index}-${item}`}>{item}</li>
                    ))}
                  </ul>
                  <p className="text-caption text-fg-muted">Answer them in "Your input" below, then send to the agent.</p>
                </div>
              ) : null}
            </section>
          ) : (
            <p className="text-body-small text-fg-muted">
              No proposal yet. Run {agentName} to generate an answer for this checkpoint.
            </p>
          )}

          {projectId !== undefined ? (
            <CheckpointEvidenceSection
              projectId={projectId}
              checkpointId={card.checkpoint.id}
              pillar={pillar}
              refreshKey={`${proposal?.id ?? "none"}:${approved?.approved_at ?? "-"}`}
            />
          ) : null}

          {onSubmitInput ? (
            <section className="flex flex-col gap-3 border-t border-border-subtle pt-6">
              <h3 className="text-body-medium font-semibold text-fg">Your input</h3>
              <p className="text-caption text-fg-muted">
                Add what you know about this question. Sending it runs {agentName} again for this checkpoint.
              </p>
              <Textarea
                value={ownerText}
                onChange={(e) => setOwnerText(e.target.value)}
                disabled={busy}
                rows={5}
                placeholder="Write your answer or the details the agent should use…"
              />
              <div>
                <Button
                  variant="outline"
                  disabled={ownerText.trim().length === 0 || busy}
                  onClick={() => void onSubmitInput(ownerText)}
                >
                  Send to agent
                </Button>
              </div>
            </section>
          ) : null}
        </div>

        {proposal ? (
          <div className="shrink-0 border-t border-border-subtle p-6">
            <Button
              className="w-full"
              disabled={!hasText || busy}
              loading={busy}
              onClick={handleApprove}
            >
              {textChanged ? "Approve with edits" : "Approve"}
            </Button>
          </div>
        ) : null}
      </div>
    </Drawer>
  );
}
