import type { ReactNode } from "react";
import { ProgressBar } from "@/components/ui/ProgressBar";
import type { DiscoveryStats, Pillar } from "../types/discovery.types";

interface DiscoveryProgressCardProps {
  pillars: Pillar[];
  stats: DiscoveryStats;
  /** Optional control shown beside the headline, such as an icon button. */
  action?: ReactNode;
}

/** Headline %, one bar per pillar, and what is still open. Used in the context library. */
export function DiscoveryProgressCard({ pillars, stats, action }: DiscoveryProgressCardProps) {
  return (
    <section aria-label="Discovery progress" className="flex flex-col gap-3 rounded-card border border-border-disabled p-4">
      <div className="flex items-start justify-between gap-3">
        <p className="text-body-large font-semibold text-fg">
          Discovery · {stats.percent}% · {stats.verified}/{stats.total} reviewed
        </p>
        {action}
      </div>
      <ul className="flex flex-col gap-2">
        {pillars.map((p) => (
          <li key={p.id} className="grid grid-cols-[3rem_1fr_auto] items-center gap-3 text-body-medium text-fg">
            <span>{p.shortName}</span>
            <ProgressBar value={p.total === 0 ? 0 : Math.round((p.verified / p.total) * 100)} label={`${p.name} reviewed`} />
            <span className="text-caption text-fg-muted">
              {p.verified}/{p.total} reviewed
            </span>
          </li>
        ))}
      </ul>
      <p className="text-caption text-fg-muted">
        {stats.unresolved} unresolved · {stats.awaitingReview} awaiting review
      </p>
      <p className="text-caption text-fg-muted">Reviewed coverage, not AI confidence.</p>
    </section>
  );
}
