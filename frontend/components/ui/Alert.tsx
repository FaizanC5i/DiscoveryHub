import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type AlertTone = "error" | "warning" | "success" | "info";

interface AlertProps {
  children: ReactNode;
  className?: string;
  /** Defaults to error, matching the v1 behaviour. */
  tone?: AlertTone;
}

const toneClasses: Record<AlertTone, string> = {
  error: "border-error bg-error-subtle text-fg",
  warning: "border-warning bg-warning-subtle text-fg",
  success: "border-success bg-success-subtle text-fg",
  info: "border-border-brand-subtle bg-surface-brand-subtle text-fg",
};

/** Inline message for form-level and page-level feedback. */
export function Alert({ children, className, tone = "error" }: AlertProps) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "rounded-control border px-4 py-3 text-body-medium",
        toneClasses[tone],
        className,
      )}
    >
      {children}
    </div>
  );
}
