import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

/** violet = an approved answer that has a new proposal waiting for approval. */
export type BadgeTone = "brand" | "neutral" | "success" | "warning" | "error" | "violet" | "signal";

const toneClasses: Record<BadgeTone, string> = {
  brand: "bg-badge-brand-bg text-badge-brand-fg",
  neutral: "bg-badge-neutral-bg text-badge-neutral-fg",
  success: "bg-badge-success-bg text-badge-success-fg",
  warning: "bg-badge-warning-bg text-badge-warning-fg",
  error: "bg-badge-error-bg text-badge-error-fg",
  violet: "bg-badge-violet-bg text-badge-violet-fg",
  signal: "bg-signal-muted text-signal-emphasis",
};

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  /** "sm" is the default chip; "md" is the larger summary pill. */
  size?: "sm" | "md";
  /** "chip" uses the rounded-chip radius; "pill" is fully rounded. */
  shape?: "chip" | "pill";
  /** Shows a leading status dot in the current text colour. */
  dot?: boolean;
}

const sizeClasses: Record<NonNullable<BadgeProps["size"]>, string> = {
  sm: "px-2 py-0.5 text-caption",
  md: "px-3 py-1 text-body-small",
};

const shapeClasses: Record<NonNullable<BadgeProps["shape"]>, string> = {
  chip: "rounded-chip",
  pill: "rounded-pill",
};

export function Badge({
  tone = "neutral",
  size = "sm",
  shape = "chip",
  dot = false,
  className,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap font-medium",
        sizeClasses[size],
        shapeClasses[shape],
        toneClasses[tone],
        className,
      )}
      {...props}
    >
      {dot ? <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-current" /> : null}
      {children}
    </span>
  );
}
