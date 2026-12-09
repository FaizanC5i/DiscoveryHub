import { apiRequest } from "@/lib/api/client";
import { API_PATHS } from "@/lib/api/endpoints";
import type { ApprovalResult, CheckpointEvidence, UserDiscoveryOverview } from "../types/userDiscovery";

/**
 * Which discovery agent's routes to call. "user" is the default; "tech" is the Tech Discovery
 * agent and "data" is the Data Discovery agent.
 */
export type DiscoveryPillarKey = "user" | "tech" | "data";

const ROUTES = {
  user: API_PATHS.userDiscovery,
  tech: API_PATHS.techDiscovery,
  data: API_PATHS.dataDiscovery,
} as const;

/**
 * Fired on window whenever an answer changes (approved, input saved, a run finished), so every
 * number on screen (progress card, Hub, scores) reloads. Any pillar's checklist can fire it.
 */
export const DISCOVERY_CHANGED_EVENT = "discovery-changed";

export function notifyDiscoveryChanged(): void {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(DISCOVERY_CHANGED_EVENT));
}

// Overview requests in flight, keyed by pillar and project. Components that mount together
// (the Overview cards, the progress card, the checklists) share one request instead of each
// fetching the same data. Nothing is kept after the request finishes, so reads stay fresh.
const overviewInFlight = new Map<string, Promise<UserDiscoveryOverview>>();

export function getUserDiscovery(
  projectId: number,
  pillar: DiscoveryPillarKey = "user",
): Promise<UserDiscoveryOverview> {
  const key = `${pillar}:${projectId}`;
  const existing = overviewInFlight.get(key);
  if (existing) return existing;

  const request = apiRequest<UserDiscoveryOverview>(ROUTES[pillar].overview(projectId)).finally(() => {
    overviewInFlight.delete(key);
  });
  overviewInFlight.set(key, request);
  return request;
}

/** Every chunk the agent mapped to one checkpoint, with its text. Loaded when a panel opens. */
export function getCheckpointEvidence(
  projectId: number,
  checkpointId: number,
  pillar: DiscoveryPillarKey = "user",
): Promise<CheckpointEvidence> {
  return apiRequest<CheckpointEvidence>(ROUTES[pillar].evidence(projectId, checkpointId));
}

export interface ApproveAllResult {
  approved: number;
  skipped: number;
}

/** Approves every pending proposal of one pillar. Proposals that cannot be approved are skipped. */
export function approveAllProposals(
  projectId: number,
  pillar: DiscoveryPillarKey = "user",
): Promise<ApproveAllResult> {
  return apiRequest<ApproveAllResult>(ROUTES[pillar].approveAll(projectId), { method: "POST" });
}

export function startUserDiscoveryRun(
  projectId: number,
  pillar: DiscoveryPillarKey = "user",
): Promise<{ status: string }> {
  return apiRequest<{ status: string }>(ROUTES[pillar].runs(projectId), { method: "POST" });
}

export function regenerateCheckpoint(
  projectId: number,
  checkpointId: number,
  pillar: DiscoveryPillarKey = "user",
): Promise<{ status: string }> {
  return apiRequest<{ status: string }>(ROUTES[pillar].regenerate(projectId, checkpointId), {
    method: "POST",
  });
}

export function submitOwnerInput(
  projectId: number,
  checkpointId: number,
  text: string,
  pillar: DiscoveryPillarKey = "user",
): Promise<{ status: string }> {
  return apiRequest<{ status: string }>(ROUTES[pillar].input(projectId, checkpointId), {
    method: "POST",
    body: JSON.stringify({ text }),
  });
}

export function approveProposal(
  projectId: number,
  proposalId: number,
  overrideText?: string,
  pillar: DiscoveryPillarKey = "user",
): Promise<ApprovalResult> {
  return apiRequest<ApprovalResult>(ROUTES[pillar].approve(projectId, proposalId), {
    method: "POST",
    ...(overrideText !== undefined ? { body: JSON.stringify({ override_text: overrideText }) } : {}),
  });
}