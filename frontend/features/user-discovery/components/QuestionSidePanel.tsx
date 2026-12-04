"use client";

import { useUserDiscovery } from "../hooks/useUserDiscovery";
import { CheckpointReviewPanel } from "./CheckpointReviewPanel";

interface QuestionSidePanelProps {
  projectId: number;
  /** Checkpoint code of the question that was clicked, e.g. "USR-03". */
  code: string;
  onClose: () => void;
  /** Called after an answer is approved or added, so the page can refresh its numbers. */
  onChanged?: () => void;
}

/**
 * The side panel for one discovery question. Every page that lists a question opens this,
 * so clicking a question always shows the same panel.
 */
export function QuestionSidePanel({ projectId, code, onClose, onChanged }: QuestionSidePanelProps) {
  const ud = useUserDiscovery(projectId);
  const card = ud.overview?.checkpoints.find((c) => c.checkpoint.code === code) ?? null;
  if (!card) return null;

  return (
    <CheckpointReviewPanel
      key={code}
      card={card}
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
