import { AIGlow } from "@/components/ui/AIGlow";
import { SignalMark } from "@/components/ui/SignalMark";
import { Skeleton } from "@/components/ui/Skeleton";
import { cn } from "@/lib/cn";

const LINE_WIDTHS = [100, 92, 64];

/**
 * Shown in an overview card while the agent is still writing its answer. The Signal and the
 * v2 shimmer hold the card's shape until the real text arrives, so the layout does not jump.
 */
export function GeneratingPlaceholder({
  className,
  label = "Generating from your sources…",
}: {
  className?: string;
  /** What is being written, shown beside the Signal. */
  label?: string;
}) {
  return (
    <AIGlow className={cn("rounded-card", className)}>
      <div
        role="status"
        aria-label={label}
        className="flex flex-col gap-3 rounded-card border border-dashed border-border-subtle bg-page px-4 py-6"
      >
        <div className="flex items-center gap-2">
          <SignalMark glow className="size-4 text-signal" />
          <p className="text-body-small font-medium text-fg-muted">{label}</p>
        </div>
        {LINE_WIDTHS.map((width) => (
          <div key={width} aria-hidden="true" style={{ width: `${width}%` }}>
            <Skeleton className="h-3 rounded-full" />
          </div>
        ))}
      </div>
    </AIGlow>
  );
}
