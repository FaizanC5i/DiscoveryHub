import { Skeleton } from "@/components/ui/Skeleton";
import { Spinner } from "@/components/ui/Spinner";

/**
 * Whole-page loading state (Design System v2, "Skeleton"): the label and shimmer blocks, centred.
 * Used while a route or the session loads. The shimmer stops under reduced motion.
 */
export function FullPageLoader({ label = "Loading" }: { label?: string }) {
  return (
    <div role="status" aria-label={label} className="flex min-h-dvh items-center justify-center px-6">
      <div className="flex w-full max-w-sm flex-col gap-3">
        <div className="flex items-center gap-2">
          <Spinner className="size-4 text-fg-muted" />
          <p className="m-0 text-body-small text-fg-muted">{label}…</p>
        </div>
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
      </div>
    </div>
  );
}
