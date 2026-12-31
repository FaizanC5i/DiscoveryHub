import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import type { ArtifactReadiness } from "../types/artifact-studio.types";

interface EvidenceReadinessProps {
  projectId: string;
  artifactName: string;
  readiness: ArtifactReadiness;
}

/** Step 2: how much reviewed evidence the selected artifact has. */
export function EvidenceReadiness({ projectId, artifactName, readiness }: EvidenceReadinessProps) {
  const isFinalReady = readiness.verified === readiness.total;

  return (
    <Card aria-labelledby="readiness-title" className="flex flex-col gap-4 p-5">
      <h2 id="readiness-title" className="m-0 text-title-small font-semibold">
        2. Review evidence readiness · {artifactName}
      </h2>

      <div className="flex flex-wrap items-center gap-3">
        <span className="tabular text-heading-2 font-bold text-fg-brand">
          {readiness.percent}%
        </span>
        <Badge tone="brand" className="uppercase">
          {isFinalReady ? "Final-ready" : "In progress · Not final-ready"}
        </Badge>
      </div>

      <p className="m-0 text-body-medium text-fg-muted">
        Proposed final-ready rule: all {readiness.total} required items verified, with no unresolved item. Currently{" "}
        {readiness.verified} verified, {readiness.awaitingReview} awaiting review, {readiness.withoutEvidence} without
        evidence.
      </p>

      <table className="w-full border-collapse text-body-medium">
        <thead>
          <tr className="text-caption uppercase text-fg-muted">
            <th scope="col" className="py-2 text-left font-semibold">Pillar / Status</th>
            <th scope="col" className="py-2 text-right font-semibold">Verified</th>
            <th scope="col" className="py-2 text-right font-semibold">Missing</th>
            <th scope="col" className="py-2 text-right font-semibold">Review</th>
          </tr>
        </thead>
        <tbody>
          {readiness.pillars.map((p) => (
            <tr key={p.pillarId} className="border-t border-border-disabled">
              <th scope="row" className="py-3 text-left font-normal">
                {p.label} · {p.status}
              </th>
              <td className="tabular py-3 text-right">{p.verified}/{p.total}</td>
              <td className="tabular py-3 text-right">{p.missing}</td>
              <td className="tabular py-3 text-right">{p.review}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <Link
        href={`/projects/${projectId}/discovery`}
        className="text-body-medium font-semibold text-fg-brand no-underline hover:underline"
      >
        View all {readiness.total - readiness.verified} gaps →
      </Link>

      <p className="m-0 text-caption text-fg-muted">
        Coverage is reviewed completeness, not AI confidence.
      </p>
    </Card>
  );
}
