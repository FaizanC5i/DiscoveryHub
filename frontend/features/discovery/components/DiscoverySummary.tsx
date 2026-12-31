import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { buttonStyles } from "@/components/ui/Button";
import { cardStyles } from "@/components/ui/Card";
import type { DiscoveryStats } from "../types/discovery.types";
import { ArrowRightIcon, InfoIcon } from "@/components/icons";

interface DiscoverySummaryProps {
  projectId: string;
  stats: DiscoveryStats;
  targetPercent: number;
}

/** Top card: headline, three status badges, explanation, and Generate BRD. */
export function DiscoverySummary({ projectId, stats, targetPercent }: DiscoverySummaryProps) {
  return (
    <section
      aria-labelledby="discovery-summary-title"
      className={`${cardStyles} grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_auto] items-end gap-6 p-5 lg:p-7`}
    >
      <div>
        <h2
          id="discovery-summary-title"
          className="m-0 mb-4 text-heading-6 lg:text-heading-4 font-semibold"
        >
          Discovery is {stats.percent}% complete, with {stats.criticalGaps} areas identified for further review.
        </h2>

        <div className="mb-4 flex flex-wrap gap-2">
          <Badge tone="brand" size="md" shape="pill" dot>
            {stats.percent}% / {targetPercent}% target
          </Badge>
          <Badge tone="error" size="md" shape="pill" dot>
            {stats.criticalGaps} critical gaps
          </Badge>
          <Badge tone="success" size="md" shape="pill" dot>
            {stats.verified} / {stats.total} verified
          </Badge>
        </div>

        <p className="m-0 max-w-[72ch] text-body-large text-fg-muted">
          {stats.noEvidence} checkpoints have no evidence yet and {stats.awaitingReview} have evidence waiting
          for your review. Reach {targetPercent}% with zero critical gaps for client-ready deliverables.
          <span
            title="Only answers approved by a person count toward readiness. AI scores do not."
            className="ml-1 inline-flex align-middle text-accent"
          >
            <InfoIcon />
          </span>
        </p>
      </div>

      <div className="flex flex-col items-start lg:items-end gap-2">
        <p className="m-0 text-left lg:text-right text-caption text-fg-muted">
          Opens the Artifact Studio.
          <br />
          {stats.criticalGaps} critical gaps stay open here.
        </p>
        <Link
          href={`/projects/${projectId}/studio?artifact=BRD`}
          className={buttonStyles({ variant: "brand", size: "md" })}
        >
          Generate BRD
          <ArrowRightIcon />
        </Link>
      </div>
    </section>
  );
}
