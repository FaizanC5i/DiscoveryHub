/**
 * Discovery scores from the backend: Score % = approved checkpoints / total checkpoints x 100,
 * overall and per pillar. The same count Artifact Studio uses, so every page agrees.
 * Backend: GET /api/projects/{projectId}/discovery-scores
 */
import { apiRequest } from "@/lib/api/client";

export interface PillarScore {
  code: "USER" | "DATA" | "TECH" | string;
  name: string;
  approved: number;
  total: number;
  percent: number;
  awaitingReview: number;
}

export interface DiscoveryScores {
  approved: number;
  total: number;
  percent: number;
  awaitingReview: number;
  missing: number;
  criticalGaps: number;
  aiAssessed: number;
  nextGap: { code: string; topic: string; question: string } | null;
  pillars: PillarScore[];
}

export async function getDiscoveryScores(projectId: string | number): Promise<DiscoveryScores> {
  return apiRequest<DiscoveryScores>(`/api/projects/${encodeURIComponent(String(projectId))}/discovery-scores`);
}
