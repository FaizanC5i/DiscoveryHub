/**
 * Discovery data access. Components never read data directly; they call these functions.
 *
 * BACKEND INTEGRATION: only the bodies of these functions change.
 * Use the same API helper your dashboard services use (it sends the login cookies).
 * Keep the return types the same and nothing else in the app needs to change.
 */
<<<<<<< HEAD
import { FEATURED } from "@/features/user-discovery/constants/featuredCheckpoints";
import { getUserDiscovery } from "@/features/user-discovery/services/userDiscoveryService";
import type { CheckpointCard } from "@/features/user-discovery/types/userDiscovery";
import {
  placeholderPillars,
  placeholderProject,
  placeholderSources,
  placeholderUser,
  TARGET_PERCENT,
} from "../data/placeholder-data";
import type { DiscoveryOverview, Gap, Pillar } from "../types/discovery.types";

const FEATURED_CODES = new Set<string>(Object.values(FEATURED));

/**
 * The User Discovery pillar, counted the same way as the User Discovery checklist: the featured
 * checkpoints are left out, a checkpoint is verified when its answer is approved, and an open
 * checkpoint with no evidence is a critical gap.
 */
function userPillar(cards: CheckpointCard[]): Pillar {
  const inScope = cards.filter((card) => !FEATURED_CODES.has(card.checkpoint.code));
  const open = inScope.filter((card) => card.current_answer?.status !== "APPROVED");

  const gaps: Gap[] = open.map((card) => ({
    id: card.checkpoint.code,
    question: card.checkpoint.question,
    whyItMatters:
      card.pending_proposal?.missing_information[0] ??
      (card.chunk_count === 0 ? "No evidence in your library yet." : "Answer not generated yet."),
    source: card.checkpoint.name,
    priority: card.chunk_count === 0 ? "critical" : "recommended",
    status: card.chunk_count === 0 ? "no-evidence" : "awaiting-review",
  }));

  return {
    id: "USER",
    name: "User Discovery",
    shortName: "User",
    description: "Who the people are, how they work, what frustrates them and what they need.",
    verified: inScope.length - open.length,
    total: inScope.length,
    gaps,
  };
=======
import { getUserDiscovery } from "@/features/user-discovery/services/userDiscoveryService";
import type { CheckpointCard } from "@/features/user-discovery/types/userDiscovery";
import { apiRequest } from "@/lib/api/client";
import { API_PATHS } from "@/lib/api/endpoints";
import type { Project } from "@/types/project";
import type { User } from "@/types/user";
import { placeholderPillars, placeholderSources, TARGET_PERCENT } from "../data/placeholder-data";
import { reviewStateOf } from "@/features/user-discovery/utils/cardStatus";
import type { DiscoveryOverview, Gap, GapStatus, Pillar } from "../types/discovery.types";
import { getDiscoveryScores } from "./discovery-scores.service";

/** A card's gap status, from the same state the question card shows. */
function gapStatusOf(card: CheckpointCard): GapStatus {
  switch (reviewStateOf(card)) {
    case "updated-after-approval":
      return "updated-after-approval";
    case "needs-approval":
      return "awaiting-review";
    default:
      return card.chunk_count === 0 ? "no-evidence" : "needs-answer";
  }
}

/**
 * A pillar that has an agent checklist (User or Tech), counted over every active checkpoint of that
 * pillar, the same set the backend scores use. A checkpoint is verified when its answer is approved.
 * An open checkpoint is a gap: critical when no evidence supports it, and otherwise waiting for a
 * person's review (a proposal exists) or still needing an answer (none generated yet).
 */
function checklistPillar(base: Pillar, cards: CheckpointCard[]): Pillar {
  const open = cards.filter((card) => reviewStateOf(card) !== "approved");

  const gaps: Gap[] = open.map((card): Gap => {
    const status = gapStatusOf(card);
    return {
      id: card.checkpoint.code,
      question: card.checkpoint.question,
      whyItMatters:
        card.pending_proposal?.missing_information[0] ??
        (card.chunk_count === 0 ? "No evidence in your library yet." : "Answer not generated yet."),
      source: card.checkpoint.name,
      priority: card.chunk_count === 0 ? "critical" : "recommended",
      status,
    };
  });

  return { ...base, verified: cards.length - open.length, total: cards.length, gaps };
>>>>>>> a042ebb222297955f6a8f60baecd8bfd49df05d2
}

/**
 * Project, user, pillars with gaps, and context sources.
<<<<<<< HEAD
 * The User Discovery pillar comes from GET /api/projects/{projectId}/user-discovery.
 */
export async function getDiscoveryOverview(projectId: string): Promise<DiscoveryOverview> {
  const overview = await getUserDiscovery(Number(projectId));
=======
 * Each pillar's score (approved / total checkpoints) comes from GET /api/projects/{projectId}/discovery-scores.
 * The User gaps come from GET /api/projects/{projectId}/user-discovery, the Tech gaps from
 * GET /api/projects/{projectId}/tech-discovery, and the Data gaps from
 * GET /api/projects/{projectId}/data-discovery.
 */
export async function getDiscoveryOverview(projectId: string): Promise<DiscoveryOverview> {
  const id = Number(projectId);
  const [project, me, userOverview, techOverview, dataOverview, scores] = await Promise.all([
    apiRequest<Project>(API_PATHS.projects.detail(id)),
    apiRequest<User>(API_PATHS.auth.me),
    getUserDiscovery(id, "user"),
    getUserDiscovery(id, "tech"),
    getUserDiscovery(id, "data"),
    getDiscoveryScores(projectId),
  ]);
  const pillars = placeholderPillars.map((pillar): Pillar => {
    const score = scores.pillars.find((p) => p.code === pillar.id);
    const base =
      pillar.id === "USER" ? checklistPillar(pillar, userOverview.checkpoints)
      : pillar.id === "TECH" ? checklistPillar(pillar, techOverview.checkpoints)
      : pillar.id === "DATA" ? checklistPillar(pillar, dataOverview.checkpoints)
      : { ...pillar, gaps: [] };
    // The score endpoint counts approved checkpoints for every pillar, so it is the number to show.
    return { ...base, verified: score?.approved ?? base.verified, total: score?.total ?? base.total };
  });
>>>>>>> a042ebb222297955f6a8f60baecd8bfd49df05d2
  return {
    project: { id: projectId, name: project.name },
    user: { name: me.name },
    targetPercent: TARGET_PERCENT,
<<<<<<< HEAD
    pillars: [
      userPillar(overview.checkpoints),
      ...placeholderPillars.filter((pillar) => pillar.id !== "USER"),
    ],
=======
    pillars,
>>>>>>> a042ebb222297955f6a8f60baecd8bfd49df05d2
    sources: placeholderSources,
  };
}
