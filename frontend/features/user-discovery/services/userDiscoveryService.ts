import { apiRequest } from "@/lib/api/client";
import { API_PATHS } from "@/lib/api/endpoints";
import type { ApprovalResult, UserDiscoveryOverview } from "../types/userDiscovery";

/** Which discovery agent's routes to call. "user" is the default; "tech" is the Tech Discovery agent. */
export type DiscoveryPillarKey = "user" | "tech";

const ROUTES = {
  user: API_PATHS.userDiscovery,
  tech: API_PATHS.techDiscovery,
} as const;

export function getUserDiscovery(
  projectId: number,
  pillar: DiscoveryPillarKey = "user",
): Promise<UserDiscoveryOverview> {
  return apiRequest<UserDiscoveryOverview>(ROUTES[pillar].overview(projectId));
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