import { cn } from "@/lib/cn";

const LINE_WIDTHS = [100, 92, 64];

/**
 * Shown in an overview card while the agent is still writing its answer. Pulsing lines hold
 * the card's shape until the real text arrives, so the layout does not jump.
 */
export function GeneratingPlaceholder({ className }: { className?: string }) {
  return (
    <div
      role="status"
      aria-label="Generating"
      className={cn(
        "flex flex-col gap-3 rounded-card border border-dashed border-border-subtle bg-page px-4 py-6",
        className,
      )}
    >
      <div className="flex items-center gap-2">
        <span aria-hidden="true" className="size-2 animate-pulse rounded-full bg-accent motion-reduce:animate-none" />
        <p className="text-body-small font-medium text-fg-muted">Generating from your sources…</p>
      </div>
      {LINE_WIDTHS.map((width) => (
        <div
          key={width}
          aria-hidden="true"
          className="h-3 animate-pulse rounded-full bg-surface-muted motion-reduce:animate-none"
          style={{ width: `${width}%` }}
        />
      ))}
    </div>
  );
}
