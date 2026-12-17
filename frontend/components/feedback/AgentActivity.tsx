import { SignalMark } from "@/components/ui/SignalMark";
import { Spinner } from "@/components/ui/Spinner";
import { cn } from "@/lib/cn";

/**
 * A spinner with its label, for a section or a control that is loading. Use it wherever a
 * wait used to be plain text, so every wait shows motion (style guide: Spinner).
 */
export function InlineLoading({ label, className }: { label: string; className?: string }) {
  return (
    <div role="status" aria-label={label} className={cn("flex items-center gap-2 text-body-small text-fg-muted", className)}>
      <Spinner className="size-4 text-fg-muted" />
      <span>{label}</span>
    </div>
  );
}

/**
 * The "agent is working" chip from the style guide: the Signal and a label on the AI glow.
 * Use it wherever an agent run is in progress on something the user can see.
 */
export function AgentWorking({ label, className }: { label: string; className?: string }) {
  return (
    <div
      role="status"
      aria-label={label}
      className={cn("ai-glow inline-flex items-center gap-2 self-start rounded-control bg-surface px-4 py-2", className)}
    >
      <SignalMark className="animate-pulse motion-reduce:animate-none" />
      <span className="text-body-small font-medium text-fg">{label}</span>
    </div>
  );
}
