"use client";

import { useState } from "react";
import { CheckpointReviewPanel } from "@/features/user-discovery/components/CheckpointReviewPanel";
import { FEATURED } from "@/features/user-discovery/constants/featuredCheckpoints";
import { useUserDiscovery } from "@/features/user-discovery/hooks/useUserDiscovery";
import type { CheckpointCard } from "@/features/user-discovery/types/userDiscovery";
import { EndUsersCard } from "./EndUsersCard";
import { ObjectivesCard } from "./ObjectivesCard";
import { ProblemStatementCard } from "./ProblemStatementCard";
import { StakeholdersCard } from "./StakeholdersCard";

interface FeaturedDiscoverySectionProps {
  projectId: number;
}

export function FeaturedDiscoverySection({ projectId }: FeaturedDiscoverySectionProps) {
  const ud = useUserDiscovery(projectId);
  const [openCode, setOpenCode] = useState<string | null>(null);

  function findCard(code: string): CheckpointCard | null {
    return ud.overview?.checkpoints.find((c) => c.checkpoint.code === code) ?? null;
  }

  const panelCard = openCode ? findCard(openCode) : null;

  async function handleApprove(proposalId: number, text: string) {
    await ud.approve(proposalId, text);
    setOpenCode(null);
  }

  return (
    <>
      {/* Same-size cards: a 2 x 2 grid where every row is as tall as the tallest card. */}
      <div className="grid auto-rows-fr gap-6 md:grid-cols-2">
        <ProblemStatementCard
          card={findCard(FEATURED.PROBLEM_STATEMENT)}
          onReview={() => setOpenCode(FEATURED.PROBLEM_STATEMENT)}
          generating={ud.analysisActive}
        />
        <ObjectivesCard
          card={findCard(FEATURED.OBJECTIVES)}
          onReview={() => setOpenCode(FEATURED.OBJECTIVES)}
          generating={ud.analysisActive}
        />
        <StakeholdersCard
          card={findCard(FEATURED.STAKEHOLDERS)}
          onReview={() => setOpenCode(FEATURED.STAKEHOLDERS)}
          generating={ud.analysisActive}
        />
        <EndUsersCard
          card={findCard(FEATURED.END_USERS)}
          onReview={() => setOpenCode(FEATURED.END_USERS)}
          generating={ud.analysisActive}
        />
      </div>

      {panelCard ? (
        <CheckpointReviewPanel
          key={openCode}
          card={panelCard}
          projectId={projectId}
          busy={ud.busy}
          error={ud.error}
          onClose={() => setOpenCode(null)}
          onApprove={handleApprove}
          onSubmitInput={async (text) => {
            await ud.submitInput(panelCard.checkpoint.id, text);
          }}
        />
      ) : null}
    </>
  );
}
