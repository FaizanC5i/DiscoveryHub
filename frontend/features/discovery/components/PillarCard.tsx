import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { buttonStyles } from "@/components/ui/Button";
import { cardStyles } from "@/components/ui/Card";
import { ProgressRing } from "@/components/ui/ProgressRing";
import type { Pillar } from "../types/discovery.types";
import { toPercent } from "../utils/discovery-stats";
import { GapCard } from "./GapCard";
import { ArrowRightIcon } from "@/components/icons";

interface PillarCardProps {
  projectId: string;
  pillar: Pillar;
  /** Opens the side panel for a gap's question. */
  onOpenGap: (code: string) => void;
}

/** One of the three pillar rows: summary on the left, gap gallery on the right. */
export function PillarCard({ projectId, pillar, onOpenGap }: PillarCardProps) {
  const percent = toPercent(pillar.verified, pillar.total);
  const criticalCount = pillar.gaps.filter((g) => g.priority === "critical").length;
  const titleId = `pillar-${pillar.id}-title`;

  return (
    <article
      aria-labelledby={titleId}
      className={`${cardStyles} grid min-w-0 gap-(--space-5) p-(--space-5) lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]`}
    >
      <div className="flex min-w-0 flex-col gap-(--space-4)">
        <div className="flex items-start justify-between gap-(--space-3)">
          <div>
            <h3 id={titleId} className="m-0 text-(length:--font-size-title-medium) leading-(--line-height-title-medium) font-semibold">
              {pillar.name}
            </h3>
            <p className="m-0 mt-(--space-1) font-(family-name:--font-family-secondary) text-(length:--font-size-body-medium) leading-(--line-height-body-medium) text-(--color-text-default-subtle)">
              {pillar.description}
            </p>
          </div>
          <ProgressRing
            value={percent}
            label={`${pillar.name}: ${percent}% verified`}
            size="sm"
          >
            <span
              aria-hidden="true"
              className={`text-(length:--font-size-caption) leading-(--line-height-caption) font-semibold ${
                percent === 0 ? "text-(--color-text-default-subtle)" : "text-(--color-primary-default)"
              }`}
            >
              {percent}%
            </span>
          </ProgressRing>
        </div>

        {pillar.gaps.length > 0 && (
          <div className="flex items-center justify-between">
            <h4 className="m-0 uppercase text-(length:--font-size-caption) leading-(--line-height-caption) font-semibold text-(--color-text-default-subtle)">
              What&apos;s missing ({pillar.gaps.length})
            </h4>
            {criticalCount > 0 && <Badge tone="error">{criticalCount} critical</Badge>}
          </div>
        )}

        <div className="mt-auto">
          {/* PLACEHOLDER route: the per-pillar page is not designed yet. */}
          <Link
            href={`/projects/${projectId}/discovery/${pillar.id.toLowerCase()}`}
            className={`${buttonStyles({ variant: "primary" })} w-full px-(--space-5) py-(--space-3) uppercase`}
          >
            Open {pillar.name}
            <ArrowRightIcon />
          </Link>
        </div>
      </div>

      {pillar.gaps.length > 0 ? (
        // Horizontal gallery. tabIndex lets keyboard users scroll it.
        <ul
          tabIndex={0}
          aria-label={`${pillar.name} gaps`}
          className="m-0 flex min-w-0 list-none gap-(--space-3) overflow-x-auto p-0 pb-(--space-1)"
        >
          {pillar.gaps.map((gap) => (
            <li key={gap.id} className="w-[min(20rem,85%)] shrink-0">
              <GapCard gap={gap} onOpen={() => onOpenGap(gap.id)} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="m-0 self-start rounded-(--radius-lg) bg-(--color-status-success-light) p-(--space-4) text-(--color-status-success)">
          Every checkpoint in this pillar is verified.
        </p>
      )}
    </article>
  );
}