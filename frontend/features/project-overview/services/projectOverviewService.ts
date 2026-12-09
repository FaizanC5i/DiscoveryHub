import { getDiscoveryScores } from "@/features/discovery/services/discovery-scores.service";
import { mockProjectOverview } from "../data/mockProjectOverview";
import type { DiscoveryReadiness, ProjectOverview } from "../types/projectOverview";

/**
 * The Discovery card on the Overview page, from GET /api/projects/{projectId}/discovery-scores.
 * Discovery % = approved checkpoints / total checkpoints x 100, over all pillars.
 */
export async function getDiscoveryReadiness(projectId: string | number): Promise<DiscoveryReadiness> {
  const scores = await getDiscoveryScores(projectId);
  return {
    percentComplete: scores.percent,
    reviewed: scores.approved,
    total: scores.total,
    aiAssessed: scores.aiAssessed,
    criticalGaps: scores.criticalGaps,
    verified: scores.approved,
    missing: scores.missing,
    awaitingReview: scores.awaitingReview,
    nextGap: scores.nextGap,
  };
}

/** The Discovery part is real (above); the other cards are still mock data. */
export async function getProjectOverview(projectId: string): Promise<ProjectOverview> {
  return { ...mockProjectOverview, discovery: await getDiscoveryReadiness(projectId) };
}
