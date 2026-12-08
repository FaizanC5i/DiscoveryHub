import type { Gap, GapStatus } from "../types/discovery.types";
import { badgeClass } from "../utils/class-names";

/** The same four colours as the question cards: red unanswered, yellow awaiting approval, violet updated. */
const STATUS_STYLE: Record<GapStatus, { accent: string; badge: string; label: string }> = {
  "no-evidence": { accent: "border-l-(--color-status-error)", badge: badgeClass.error, label: "Unanswered" },
  "needs-answer": { accent: "border-l-(--color-status-error)", badge: badgeClass.error, label: "Unanswered" },
  "awaiting-review": { accent: "border-l-(--color-status-warning)", badge: badgeClass.warning, label: "Awaiting approval" },
  "updated-after-approval": {
    accent: "border-l-(--color-status-info)",
    badge: badgeClass.violet,
    label: "Updated, re-approval needed",
  },
};

/** One missing checkpoint inside a pillar card. */
export function GapCard({ gap, onOpen }: { gap: Gap; onOpen: () => void }) {
  const isCritical = gap.priority === "critical";
  const style = STATUS_STYLE[gap.status];

  return (
    <button
      type="button"
      onClick={onOpen}
      className={`flex w-full cursor-pointer flex-col gap-(--space-2) text-left hover:bg-(--color-bg-default-secondary) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-primary-default) rounded-(--radius-lg) border border-l-(length:--space-1) border-(--color-border-default-disabled) bg-(--color-bg-default-primary) px-(--space-4) py-(--space-3) ${style.accent}`}
    >
      <p
        className={`m-0 uppercase text-(length:--font-size-caption) leading-(--line-height-caption) font-semibold ${
          isCritical ? "text-(--color-red-700)" : "text-(--color-yellow-700)"
        }`}
      >
        {isCritical ? "Critical gap" : "Recommended"}
      </p>
      <p className="m-0 text-(length:--font-size-body-large) leading-(--line-height-body-large) font-semibold">
        {gap.question}
      </p>
      <p className="m-0 font-(family-name:--font-family-secondary) text-(length:--font-size-caption) leading-(--line-height-caption) text-(--color-text-default-subtle)">
        Why it matters: {gap.whyItMatters}
      </p>
      <div className="flex flex-wrap items-center gap-(--space-2) text-(length:--font-size-caption) leading-(--line-height-caption) text-(--color-text-default-subtle)">
        <span>Source:</span>
        <span className={badgeClass.grey}>{gap.source}</span>
        <span className={style.badge}>{style.label}</span>
      </div>
    </button>
  );
}