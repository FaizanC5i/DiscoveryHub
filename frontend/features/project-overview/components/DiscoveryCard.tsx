"use client";

import { useEffect, useState } from "react";
import { InlineLoading } from "@/components/feedback/AgentActivity";
import { QuestionSidePanel } from "@/features/user-discovery/components/QuestionSidePanel";
import { getDiscoveryReadiness } from "../services/projectOverviewService";
import type { DiscoveryReadiness } from "../types/projectOverview";
import { DiscoveryReadinessCard } from "./DiscoveryReadinessCard";
import { OverviewSection } from "./OverviewSection";

/** Discovery % for the whole project (approved / total checkpoints), with gaps and counts. */
export function DiscoveryCard({ projectId }: { projectId: number }) {
  const [readiness, setReadiness] = useState<DiscoveryReadiness | null>(null);
  const [failed, setFailed] = useState(false);
  const [openCode, setOpenCode] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    getDiscoveryReadiness(projectId)
      .then((value) => {
        if (active) setReadiness(value);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [projectId, reloadKey]);

  if (readiness) {
    return (
      <>
        <DiscoveryReadinessCard
          readiness={readiness}
          gapsHref={`/projects/${projectId}/discovery`}
          onOpenQuestion={setOpenCode}
        />
        {openCode ? (
          <QuestionSidePanel
            projectId={projectId}
            code={openCode}
            onClose={() => setOpenCode(null)}
            onChanged={() => setReloadKey((k) => k + 1)}
          />
        ) : null}
      </>
    );
  }
  return (
    <OverviewSection
      title="Discovery"
      action={
        <span className="text-caption text-fg-muted">
          Readiness is based on reviewed evidence, not project status.
        </span>
      }
    >
      {failed ? (
        <p className="text-body-medium text-fg-muted">Could not load the discovery score. Please refresh the page.</p>
      ) : (
        <InlineLoading label="Loading discovery score…" />
      )}
    </OverviewSection>
  );
}
