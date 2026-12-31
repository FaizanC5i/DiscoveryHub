import Link from "next/link";
import { Card } from "@/components/ui/Card";
import type { ArtifactDraft } from "../types/artifact-studio.types";

/** "Incomplete discovery · Not client-ready" card with the evidence snapshot. */
export function DraftStatusBanner({ projectId, draft }: { projectId: string; draft: ArtifactDraft }) {
  const { snapshot } = draft;

  return (
    <Card aria-labelledby="draft-status-title" className="p-5">
      <h2 id="draft-status-title" className="m-0 mb-2 text-title-small font-semibold">
        {draft.isClientReady ? "Discovery complete · Client-ready" : "Incomplete discovery · Not client-ready"}
      </h2>
      <p className="m-0 mb-2 text-body-small text-fg-muted">
        Snapshot: {snapshot.verified}/{snapshot.total} verified items from {snapshot.sources}{" "}
        {snapshot.sources === 1 ? "source" : "sources"}; {snapshot.missing} missing items flagged;{" "}
        {snapshot.unreviewedExcluded} unreviewed answers excluded.
      </p>
      {!draft.isClientReady && (
        <Link
          href={`/projects/${projectId}/discovery`}
          className="text-body-small font-semibold text-fg-brand no-underline hover:underline"
        >
          Resolve in Discovery Hub →
        </Link>
      )}
    </Card>
  );
}
