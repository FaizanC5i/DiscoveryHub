import type { PillarId } from "@/features/discovery/types/discovery.types";

/** URL slug <-> pillar id. The Discovery Hub links to /discovery/user, /discovery/data, /discovery/tech. */
const SLUG_TO_PILLAR: Record<string, PillarId> = {
  user: "USER",
  data: "DATA",
  tech: "TECH",
};

const PILLAR_TO_SLUG: Record<PillarId, string> = {
  USER: "user",
  DATA: "data",
  TECH: "tech",
};

export function pillarIdFromSlug(slug: string): PillarId | null {
  return SLUG_TO_PILLAR[slug.toLowerCase()] ?? null;
}

/** The URL slug of a pillar, e.g. "TECH" -> "tech". */
export function pillarSlug(pillarId: PillarId): string {
  return PILLAR_TO_SLUG[pillarId];
}

/** The discovery page of a pillar: /projects/{projectId}/discovery/{slug}. */
export function discoveryPageHref(projectId: string, pillarId: PillarId): string {
  return `/projects/${encodeURIComponent(projectId)}/discovery/${pillarSlug(pillarId)}`;
}
