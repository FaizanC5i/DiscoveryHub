import { cn } from "@/lib/cn";

interface SignalMarkProps {
  className?: string;
  /** Adds the soft drop-shadow glow used for AI and success moments. */
  glow?: boolean;
}

/**
 * The Signal: Discovery Hub's four-point discovery light. The points map to the four
 * discovery stages. It is the one decorative motif that repeats across the product.
 */
export function SignalMark({ className, glow = false }: SignalMarkProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      className={cn("size-5 text-signal", glow && "signal-glow", className)}
      fill="currentColor"
    >
      <path d="M12 1.5c.7 5.8 4.7 9.8 10.5 10.5-5.8.7-9.8 4.7-10.5 10.5C11.3 16.7 7.3 12.7 1.5 12 7.3 11.3 11.3 7.3 12 1.5Z" />
    </svg>
  );
}
