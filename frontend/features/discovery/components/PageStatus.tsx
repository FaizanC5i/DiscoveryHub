import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { Spinner } from "@/components/ui/Spinner";

const wrapperClass =
  "flex flex-col items-center justify-center gap-4 py-10 px-7 text-center";

/**
 * Loading state while data is fetched (Design System v2, "Skeleton"): token-driven shimmer blocks
 * that hold the page's shape, with the label above them. The shimmer stops under reduced motion.
 */
export function PageLoading({ label }: { label: string }) {
  return (
    <div role="status" aria-live="polite" aria-label={label} className="mx-auto flex w-full max-w-xl flex-col gap-3 py-10 px-7">
      <div className="flex items-center gap-2">
        <Spinner className="size-4 text-fg-muted" />
        <p className="m-0 text-body-small text-fg-muted">
          {label}
        </p>
      </div>
      <Skeleton className="h-6 w-1/2" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-5/6" />
      <Skeleton className="h-4 w-2/3" />
    </div>
  );
}

/** Full-page error message with a retry button. */
export function PageError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className={wrapperClass}>
      <p className="m-0 text-title-medium font-semibold text-fg">
        Something went wrong
      </p>
      <p className="m-0 max-w-[60ch] text-body-medium text-fg-muted">
        {message}
      </p>
      <Button onClick={onRetry}>Try again</Button>
    </div>
  );
}
