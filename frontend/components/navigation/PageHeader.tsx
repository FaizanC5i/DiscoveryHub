import type { ReactNode } from "react";
import { EyebrowLabel } from "@/components/ui/EyebrowLabel";
import { cn } from "@/lib/cn";

interface PageHeaderProps {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  /** "md" is the standard page title; "lg" is used by workspace-level pages. */
  size?: "md" | "lg";
  className?: string;
}

/** Standard page header: optional eyebrow, display title, one-line description and a trailing action. */
export function PageHeader({
  eyebrow,
  title,
  description,
  action,
  size = "md",
  className,
}: PageHeaderProps) {
  return (
    <header
      className={cn(
        "flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between",
        className,
      )}
    >
      <div className="flex flex-col gap-2">
        {eyebrow ? <EyebrowLabel rule>{eyebrow}</EyebrowLabel> : null}
        <h1
          className={cn(
            "display font-semibold tracking-heading text-fg",
            size === "lg" ? "text-heading-4" : "text-heading-6",
          )}
        >
          {title}
        </h1>
        {description ? <p className="text-body-large text-fg-muted">{description}</p> : null}
      </div>
      {action}
    </header>
  );
}
