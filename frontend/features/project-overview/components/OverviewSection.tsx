import type { ReactNode } from "react";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/cn";

interface OverviewSectionProps {
  title: string;
  badge?: ReactNode;
  action?: ReactNode;
  className?: string;
  /** When set, clicking anywhere on the card opens the question's side panel. */
  onOpen?: () => void;
  children: ReactNode;
}

export function OverviewSection({ title, badge, action, className, onOpen, children }: OverviewSectionProps) {
  return (
    <Card
      onClick={onOpen}
      className={cn("flex flex-col gap-4 p-6", onOpen && "cursor-pointer hover:border-border-brand-strong", className)}
    >
      {/* Wraps on narrow cards: the title and badge take the free space, the action keeps its size. */}
      <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          <h2 className="min-w-0 text-title-small font-semibold text-fg">{title}</h2>
          {badge ? <div className="min-w-0 max-w-full">{badge}</div> : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </header>
      {children}
    </Card>
  );
}