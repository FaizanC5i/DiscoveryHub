import { Button } from "@/components/ui/Button";
import { Spinner } from "@/components/ui/Spinner";

const wrapperClass =
  "flex flex-col items-center justify-center gap-(--space-4) py-(--space-10) px-(--space-7) text-center";

/**
 * Loading state while data is fetched (Design System v2, "Skeleton"): token-driven shimmer blocks
 * that hold the page's shape, with the label above them. The shimmer stops under reduced motion.
 */
export function PageLoading({ label }: { label: string }) {
  return (
    <div role="status" aria-live="polite" className={wrapperClass}>
      <Spinner className="size-(--space-10)" />
      <p className="m-0 text-(length:--font-size-body-large) leading-(--line-height-body-large) text-(--color-text-default-subtle)">
        {label}
      </p>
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
      <Button onClick={onRetry}>Try again</Button>
    </div>
  );
}