import type { CheckpointCard } from "../types/userDiscovery";

/**
 * The four colour states of a question card. Every value is read from the backend's data:
 * an approved answer (ProjectCheckpointAnswer.status = APPROVED), a pending proposal
 * (CheckpointAnswerProposal.status = PENDING), and the owner's input. Nothing here is UI-only.
 *
 * - not-answered: no approved answer, no proposal, no owner input. Red.
 * - needs-approval: a proposal or the owner's input is waiting, and no answer is approved yet. Yellow.
 * - approved: an approved answer and no proposal waiting. Green.
 * - updated-after-approval: an approved answer with a new proposal waiting for approval. Violet.
 *   Violet takes precedence over green, because the approved answer is about to change.
 */
export type ReviewState = "not-answered" | "needs-approval" | "approved" | "updated-after-approval";

export interface StatusView {
  label: string;
  tone: "success" | "brand" | "neutral" | "warning" | "error" | "violet";
}

<<<<<<< HEAD
export function statusOf(card: CheckpointCard): StatusView | null {
  if (card.current_answer?.status === "APPROVED" && card.pending_proposal) {
    return { label: "New proposal", tone: "brand" };
  }
  if (card.current_answer?.status === "APPROVED") return { label: "Approved", tone: "success" };
  if (card.pending_proposal?.agent_status === "Needs Clarification") {
    return { label: "Clarification needed", tone: "warning" };
  }
  if (card.pending_proposal) return { label: "Not reviewed", tone: "brand" };
  return null;
=======
/** Left accent for a card, one per state. */
export const ACCENT_BY_STATE: Record<ReviewState, string> = {
  "not-answered": "border-l-(--color-status-error)",
  "needs-approval": "border-l-(--color-status-warning)",
  approved: "border-l-(--color-status-success)",
  "updated-after-approval": "border-l-(--color-status-info)",
};

export function reviewStateOf(card: CheckpointCard): ReviewState {
  const approved = card.current_answer?.status === "APPROVED";
  const proposalWaiting = card.pending_proposal !== null;
  if (approved && proposalWaiting) return "updated-after-approval";
  if (proposalWaiting) return "needs-approval";
  if (approved) return "approved";
  if (card.owner_input?.trim()) return "needs-approval";
  return "not-answered";
}

/** The label and badge tone for a card's state. Always returns a value, so every card shows a status. */
export function statusOf(card: CheckpointCard): StatusView {
  switch (reviewStateOf(card)) {
    case "updated-after-approval":
      return { label: "Updated, re-approval needed", tone: "violet" };
    case "approved":
      return { label: "Approved", tone: "success" };
    case "needs-approval":
      if (card.pending_proposal?.agent_status === "Needs Clarification") {
        return { label: "Clarification needed", tone: "warning" };
      }
      return card.pending_proposal ? { label: "Awaiting approval", tone: "warning" } : { label: "Input submitted", tone: "warning" };
    case "not-answered":
      return { label: "Unanswered", tone: "error" };
  }
>>>>>>> a042ebb222297955f6a8f60baecd8bfd49df05d2
}
