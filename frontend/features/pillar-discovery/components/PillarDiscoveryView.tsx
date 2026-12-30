"use client";

import { useEffect, useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { ContextLibraryWorkspace } from "@/features/context/components/ContextLibraryWorkspace";
import { ContextLibraryVisibilityProvider } from "@/features/context/hooks/useContextLibraryVisibility";
import type { Source } from "@/features/context/types/source";
import { PageError, PageLoading } from "@/features/discovery/components/PageStatus";
import type { PillarId } from "@/features/discovery/types/discovery.types";
import { UserDiscoveryChecklist } from "@/features/user-discovery/components/UserDiscoveryChecklist";
import { usePillarDiscovery } from "../hooks/usePillarDiscovery";
import type { PhaseId } from "../types/pillar-discovery.types";
import { useProjectDocumentStates } from "@/features/project-documents/hooks/useProjectDocumentStates";
import { artifactDocumentSlug, artifactWorkspaceHref } from "../utils/artifact-workspaces";
import { getPillarProgress } from "../utils/pillar-progress";
import { ChecklistCard } from "./ChecklistCard";
import { GuidedDesignThinking } from "./GuidedDesignThinking";
import { PillarSubNav } from "./PillarSubNav";
import { WorkflowNote } from "./WorkflowNote";

interface PillarDiscoveryViewProps {
  projectId: string;
  pillarId: PillarId;
  sources: Source[];
}

/** Full-screen pillar page (User, Tech and Data Discovery). Uses the same context library as the other project pages. */
export function PillarDiscoveryView({ projectId, pillarId, sources }: PillarDiscoveryViewProps) {
  const { pillar, error, retry, uploadArtifact, uploadError } = usePillarDiscovery(projectId, pillarId);
  // The AI generation state of the Solution Architecture and Data Model cards (CTA, pill, status).
  const documents = useProjectDocumentStates(projectId);
  // undefined = not chosen yet, so the pillar's first phase starts expanded (as in the design).
  // null = the user collapsed every phase.
  const [chosenPhaseId, setActivePhaseId] = useState<PhaseId | null | undefined>(undefined);
  // The element to scroll to (a phase or an artifact). Set by a click, cleared once it is on screen.
  const [pendingAnchor, setPendingAnchor] = useState<string | null>(null);

  // Runs after the clicked phase has rendered (it may have been collapsed), so the target exists.
  useEffect(() => {
    if (!pendingAnchor) return;
    const element = document.getElementById(pendingAnchor);
    if (!element) return;
    element.scrollIntoView({ behavior: "smooth", block: "start" });
    setPendingAnchor(null);
  }, [pendingAnchor, chosenPhaseId]);

  if (error) return <PageError message={error} onRetry={retry} />;
  if (!pillar) return <PageLoading label="Loading discovery…" />;

  const activePhaseId = chosenPhaseId === undefined ? (pillar.phases[0]?.id ?? null) : chosenPhaseId;

  const progress = getPillarProgress(pillar.questions);

  /** Open a phase and scroll to it (used by the tiles and by "Get help"). */
  function showPhase(phaseId: PhaseId) {
    setActivePhaseId(phaseId);
    setPendingAnchor(`phase-${phaseId}`);
  }

  /**
   * "Get help" on a checkpoint card: open the phase and scroll to the named artifact in it.
   * The artifact is looked up by its title, the phase's own first, then the other phases. With no
   * artifact (or none found on the page), scroll to the phase.
   */
  function showArtifact(phaseId: string | null, artifactName?: string) {
    const ordered = [
      ...pillar!.phases.filter((p) => p.id === phaseId),
      ...pillar!.phases.filter((p) => p.id !== phaseId),
    ];
    let phase = ordered.find((p) => p.id === phaseId);
    let artifactId: string | undefined;
    if (artifactName) {
      for (const candidate of ordered) {
        const match = candidate.artifacts.find((a) => a.title === artifactName);
        if (match) {
          phase = candidate;
          artifactId = match.id;
          break;
        }
      }
    }
    if (!phase) return;
    setActivePhaseId(phase.id);
    setPendingAnchor(artifactId ? `artifact-${artifactId}` : `phase-${phase.id}`);
  }

  return (
    <div className="flex flex-1 flex-col">
      <ContextLibraryVisibilityProvider>
        <PillarSubNav projectId={projectId} pillarId={pillarId} />

        <main className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <ContextLibraryWorkspace projectId={Number(projectId)} sources={sources}>
            {pillarId === "USER" || pillarId === "TECH" || pillarId === "DATA" ? (
              <UserDiscoveryChecklist
                projectId={Number(projectId)}
                pillar={pillarId === "TECH" ? "tech" : pillarId === "DATA" ? "data" : "user"}
                phases={pillar.phases}
                onGetHelp={showArtifact}
              />
            ) : (
              <ChecklistCard
                title={`${pillar.name} checklist`}
                description={pillar.description}
                progress={progress}
                targetPercent={pillar.targetPercent}
                questions={pillar.questions}
                phases={pillar.phases}
                onGetHelp={showPhase}
              />
            )}

            {uploadError ? <Alert>{uploadError}</Alert> : null}

            <GuidedDesignThinking
              guide={pillar.guide}
              phases={pillar.phases}
              questions={pillar.questions}
              activePhaseId={activePhaseId}
              onSelectPhase={showPhase}
              onTogglePhase={(phaseId) => setActivePhaseId(activePhaseId === phaseId ? null : phaseId)}
              onUploadArtifact={uploadArtifact}
              workspaceHref={(artifactId) => artifactWorkspaceHref(projectId, artifactId)}
              generationOf={(artifactId) => {
                const slug = artifactDocumentSlug(artifactId);
                return slug ? documents.stateOf(slug) : undefined;
              }}
            />

            <WorkflowNote />
          </ContextLibraryWorkspace>
        </main>
      </ContextLibraryVisibilityProvider>
    </div>
  );
}
