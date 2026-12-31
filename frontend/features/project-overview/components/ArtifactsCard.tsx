import { Button } from "@/components/ui/Button";
import { YetToBeDone } from "@/components/ui/YetToBeDone";
import type { DraftArtifact } from "@/features/artifact-studio/services/serverArtifactService";
import { DraftArtifactRow } from "./DraftArtifactRow";
import { OverviewSection } from "./OverviewSection";

const ARTIFACT_TYPES =
  "BRD · PRD · Problem Statement · User Personas · User Stories · Data Dictionary · Ontology · Solution Architecture · NFR";

interface ArtifactsCardProps {
  projectId: number;
  /** Every draft artifact of the project, from the Artifact Studio. */
  drafts: DraftArtifact[];
}

export function ArtifactsCard({ projectId, drafts }: ArtifactsCardProps) {
  return (
    <OverviewSection
      title="Work with artifacts"
      badge={drafts.length > 0 ? <span className="text-body-small text-fg-muted">{drafts.length} draft{drafts.length === 1 ? "" : "s"}</span> : null}
    >
      <p className="text-body-medium text-fg-secondary">{ARTIFACT_TYPES}</p>

      {drafts.length === 0 ? (
        <YetToBeDone label="No draft artifacts yet" />
      ) : (
        <ul className="m-0 grid list-none grid-cols-1 gap-3 p-0 md:grid-cols-2 xl:grid-cols-3">
          {drafts.map((draft) => (
            <DraftArtifactRow key={draft.code} projectId={projectId} draft={draft} />
          ))}
        </ul>
      )}

      <div className="flex flex-wrap gap-3">
        <Button disabled>Create Artifacts →</Button>
        <Button variant="outline" disabled>
          View previous artifacts
        </Button>
      </div>
    </OverviewSection>
  );
}
