import { Badge } from "@/components/ui/Badge";
import type { Gap, GapStatus } from "../types/discovery.types";

/** Left accent per status: red for open gaps, yellow awaiting approval, violet updated. */
const STATUS_ACCENT: Record<GapStatus, string> = {
  "no-evidence": "border-l-error",
  "needs-answer": "border-l-error",
  "awaiting-review": "border-l-warning",
  "updated-after-approval": "border-l-info",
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
      className={`flex h-full w-full cursor-pointer flex-col gap-1 rounded-card border border-l-4 border-border-disabled bg-page px-4 pt-3 pb-2 text-left hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${accent}`}
    >
      <div className="mb-1 flex flex-wrap items-center gap-2 text-caption">
        <Badge tone={isCritical ? "error" : "warning"}>
          {isCritical ? "Critical gap" : "Recommended"}
        </Badge>
      </div>
      <p className="m-0 line-clamp-2 text-body-medium font-semibold">
        {gap.question}
      </p>
      {isAnswered && (
        <div className="mt-auto flex flex-wrap items-center gap-2 text-caption">
          <Badge tone="success">Answered</Badge>
        </div>
      )}
    </button>
  );
}
