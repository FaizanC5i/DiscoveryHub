import { Skeleton } from "@/components/ui/Skeleton";
import { Spinner } from "@/components/ui/Spinner";
import { buttonClass } from "../utils/class-names";

const wrapperClass =
  "flex flex-col items-center justify-center gap-(--space-4) py-(--space-10) px-(--space-7) text-center";

/**
 * Loading state while data is fetched (Design System v2, "Skeleton"): token-driven shimmer blocks
 * that hold the page's shape, with the label above them. The shimmer stops under reduced motion.
 */
export function PageLoading({ label }: { label: string }) {
  return (
    <div role="status" aria-live="polite" aria-label={label} className="mx-auto flex w-full max-w-xl flex-col gap-(--space-3) py-(--space-10) px-(--space-7)">
      <div className="flex items-center gap-2">
        <Spinner className="size-4 text-fg-muted" />
        <p className="m-0 text-(length:--font-size-body-small) leading-(--line-height-body-small) text-(--color-text-default-subtle)">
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
      <p className="m-0 text-(length:--font-size-title-medium) leading-(--line-height-title-medium) font-semibold text-(--color-text-default-primary)">
        Something went wrong
      </p>
      <p className="m-0 max-w-[60ch] text-(length:--font-size-body-medium) leading-(--line-height-body-medium) text-(--color-text-default-subtle)">
        {message}
      </p>
      <button type="button" onClick={onRetry} className={buttonClass.primary}>
        Try again
      </button>
    </div>
  );
}