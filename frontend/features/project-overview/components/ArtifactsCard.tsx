import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { ROUTES } from "@/lib/constants";
import type { DraftArtifact } from "@/features/artifact-studio/services/serverArtifactService";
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
        <div className="flex items-center justify-center rounded-card border border-dashed border-border-subtle bg-page px-4 py-6">
          <p className="text-body-medium text-fg-muted">No draft artifacts yet</p>
        </div>
      ) : (
        <ul className="m-0 grid list-none grid-cols-1 gap-3 p-0 md:grid-cols-2 xl:grid-cols-3">
          {drafts.map((draft) => (
            <li
              key={draft.code}
              className="flex items-center justify-between gap-3 rounded-control border border-border-subtle bg-page p-4"
            >
              <div className="flex min-w-0 flex-col gap-1">
                <span className="text-body-medium font-semibold text-fg">{draft.name}</span>
                <span className="text-caption text-fg-muted">{draft.description}</span>
              </div>
              <Link
                href={ROUTES.projectSection(projectId, `studio/${draft.code.toLowerCase()}`)}
                className="shrink-0 text-body-medium font-semibold text-fg-brand hover:underline"
                aria-label={`Open draft ${draft.name}`}
              >
                Open →
              </Link>
            </li>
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
