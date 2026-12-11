import type { Gap, GapStatus } from "../types/discovery.types";
import { badgeClass } from "../utils/class-names";

/** Left accent per status: red for open gaps, yellow awaiting approval, violet updated. */
const STATUS_ACCENT: Record<GapStatus, string> = {
  "no-evidence": "border-l-(--color-status-error)",
  "needs-answer": "border-l-(--color-status-error)",
  "awaiting-review": "border-l-(--color-status-warning)",
  "updated-after-approval": "border-l-(--color-status-info)",
};

/** A gap counts as answered once a response exists, even if it still needs approval. */
const ANSWERED_STATUSES: ReadonlySet<GapStatus> = new Set(["awaiting-review", "updated-after-approval"]);

/** One missing checkpoint inside a pillar card. */
export function GapCard({ gap, onOpen }: { gap: Gap; onOpen: () => void }) {
  const isCritical = gap.priority === "critical";
  const isAnswered = ANSWERED_STATUSES.has(gap.status);
  const isOpen = gap.status === "no-evidence" || gap.status === "needs-answer";
  // The red accent is reserved for critical open gaps; recommended ones keep the neutral border.
  const accent = isOpen && !isCritical ? "" : STATUS_ACCENT[gap.status];

  return (
    <button
      type="button"
      onClick={onOpen}
      className={`flex h-full w-full cursor-pointer flex-col gap-(--space-1) text-left hover:bg-(--color-bg-default-primary) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-primary-default) rounded-(--radius-lg) border border-l-(length:--space-1) border-(--color-border-default-disabled) bg-(--color-bg-default-secondary) px-(--space-4) pt-(--space-3) pb-(--space-2) ${accent}`}
    >
      <div className="mb-(--space-1) flex flex-wrap items-center gap-(--space-2) text-(length:--font-size-caption) leading-(--line-height-caption)">
        <span className={isCritical ? badgeClass.error : badgeClass.warning}>
          {isCritical ? "Critical gap" : "Recommended"}
        </span>
      </div>
      <p className="m-0 line-clamp-2 text-(length:--font-size-body-medium) leading-(--line-height-body-medium) font-semibold">
        {gap.question}
      </p>
      <p className="m-0 line-clamp-2 font-(family-name:--font-family-secondary) text-(length:--font-size-caption) leading-(--line-height-caption) text-(--color-text-default-subtle)">
        Why it matters: {gap.whyItMatters}
      </p>
      {isAnswered && (
        <div className="mt-auto flex flex-wrap items-center gap-(--space-2) text-(length:--font-size-caption) leading-(--line-height-caption)">
          <span className={badgeClass.success}>Answered</span>
        </div>
      )}
    </button>
  );
}