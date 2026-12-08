"use client";

import { useState } from "react";
import { ContextLibraryWorkspace } from "@/features/context/components/ContextLibraryWorkspace";
import type { Source } from "@/features/context/types/source";
import { QuestionSidePanel } from "@/features/user-discovery/components/QuestionSidePanel";
import type { DiscoveryPillarKey } from "@/features/user-discovery/services/userDiscoveryService";
import { useDiscoveryOverview } from "../hooks/useDiscoveryOverview";
import { getDiscoveryStats } from "../utils/discovery-stats";
import { DiscoverySummary } from "./DiscoverySummary";
import { PageError, PageLoading } from "./PageStatus";
import { PillarCard } from "./PillarCard";

interface DiscoveryHubViewProps {
  projectId: string;
  sources: Source[];
}

/** Pillars that have an agent checklist map to that agent; the rest have no questions to open. */
function pillarKeyOf(pillarId: string): DiscoveryPillarKey {
  return pillarId === "TECH" ? "tech" : pillarId === "DATA" ? "data" : "user";
}

/** The Discovery Hub tab. The project header and tab bar come from the project layout. */
export function DiscoveryHubView({ projectId, sources }: DiscoveryHubViewProps) {
  const { overview, error, retry, refresh } = useDiscoveryOverview(projectId);
  const [open, setOpen] = useState<{ code: string; pillar: DiscoveryPillarKey } | null>(null);

  if (error) return <PageError message={error} onRetry={retry} />;
  if (!overview) return <PageLoading label="Loading discovery…" />;

  const stats = getDiscoveryStats(overview.pillars);

  return (
    <ContextLibraryWorkspace projectId={Number(projectId)} sources={sources}>
      <DiscoverySummary projectId={projectId} stats={stats} targetPercent={overview.targetPercent} />

      <div className="grid grid-cols-1 gap-(--space-5) lg:grid-cols-3">
        {overview.pillars.map((pillar) => (
          <PillarCard
            key={pillar.id}
            projectId={projectId}
            pillar={pillar}
            onOpenGap={(code) => setOpen({ code, pillar: pillarKeyOf(pillar.id) })}
          />
        ))}
      </div>

      {open ? (
        <QuestionSidePanel
          projectId={Number(projectId)}
          code={open.code}
          pillar={open.pillar}
          onClose={() => setOpen(null)}
          onChanged={refresh}
        />
      ) : null}
    </ContextLibraryWorkspace>
  );
}
