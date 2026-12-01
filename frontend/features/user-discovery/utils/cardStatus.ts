import type { CheckpointCard } from "../types/userDiscovery";

export interface StatusView {
  label: string;
  tone: "success" | "brand" | "neutral" | "warning";
}

/** The checklist colour code: red = not answered, yellow = needs approval, green = approved. */
export type ReviewState = "not-answered" | "needs-approval" | "approved";

/** A waiting proposal wins over an approved answer, because the owner still has to decide on it. */
export function reviewStateOf(card: CheckpointCard): ReviewState {
  if (card.pending_proposal) return "needs-approval";
  if (card.current_answer?.status === "APPROVED") return "approved";
  return "not-answered";
}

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
}
