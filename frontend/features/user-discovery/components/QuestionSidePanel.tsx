"use client";

import { useUserDiscovery } from "../hooks/useUserDiscovery";
import type { DiscoveryPillarKey } from "../services/userDiscoveryService";
import type { CheckpointCard } from "../types/userDiscovery";
import { CheckpointReviewPanel } from "./CheckpointReviewPanel";

interface QuestionSidePanelProps {
  projectId: number;
  /** Checkpoint code of the question that was clicked, e.g. "USR-03" or "TEC-01". */
  code: string;
  /** Which agent owns the question: "user" (default), "tech" or "data". */
  pillar?: DiscoveryPillarKey;
  /** The card the caller already has, so the panel can show at once while its own data loads. */
  initialCard?: CheckpointCard | null;
  /** Dims the page behind the panel (default on). Off when the panel sits beside the checklists popup. */
  dimBackdrop?: boolean;
  onClose: () => void;
  /** Called after an answer is approved or added, so the page can refresh its numbers. */
  onChanged?: () => void;
}

/**
 * The side panel for one discovery question. Every page that lists a question opens this,
 * so clicking a question always shows the same panel.
 */
export function QuestionSidePanel({
  projectId,
  code,
  pillar = "user",
  initialCard = null,
  dimBackdrop = true,
  onClose,
  onChanged,
}: QuestionSidePanelProps) {
  const ud = useUserDiscovery(projectId, pillar);
  const card = ud.overview?.checkpoints.find((c) => c.checkpoint.code === code) ?? initialCard;
  if (!card) return null;

  return (
    <CheckpointReviewPanel
      key={code}
      projectId={projectId}
      pillar={pillar}
      card={card}
      dimBackdrop={dimBackdrop}
      agentName={pillar === "tech" ? "Tech Discovery" : pillar === "data" ? "Data Discovery" : "User Discovery"}
      busy={ud.busy}
      error={ud.error}
      onClose={onClose}
      onApprove={async (proposalId, text) => {
        const proposed = card.pending_proposal?.proposed_answer ?? "";
        const ok = await ud.approve(proposalId, text.trim() !== proposed.trim() ? text : undefined);
        if (ok) {
          onChanged?.();
          onClose();
        }
      }}
      onSubmitInput={async (text) => {
        if (await ud.submitInput(card.checkpoint.id, text)) onChanged?.();
      }}
    />
  );
}
