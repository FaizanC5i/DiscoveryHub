import type { ReactNode } from "react";
import { EyebrowLabel } from "@/components/ui/EyebrowLabel";

interface DashboardHeadingProps {
  firstName: string;
  action?: ReactNode;
}

export function DashboardHeading({ firstName, action }: DashboardHeadingProps) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <header className="flex flex-col gap-2">
        <EyebrowLabel rule>Workspace</EyebrowLabel>
        <h1 className="display text-heading-6 font-semibold tracking-title text-fg">
          Welcome back, {firstName}.
        </h1>
        <p className="text-body-large text-fg-muted">
          Pick up a project, or start a new one from your documents.
        </p>
      </header>
      {action}
    </div>
  );
}
