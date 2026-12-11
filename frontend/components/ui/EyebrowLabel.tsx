import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

interface EyebrowLabelProps {
  children: ReactNode;
  /** Shows a short rule before the label. */
  rule?: boolean;
  className?: string;
}

/** Tracked uppercase micro-label used above display headings and section titles. */
export function EyebrowLabel({ children, rule = false, className }: EyebrowLabelProps) {
  return (
    <p className={cn("eyebrow flex items-center gap-2", className)}>
      {rule ? <span aria-hidden="true" className="h-px w-4 bg-current opacity-60" /> : null}
      {children}
    </p>
  );
}
