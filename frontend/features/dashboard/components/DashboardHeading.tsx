import type { ReactNode } from "react";
import { PageHeader } from "@/components/navigation/PageHeader";

interface DashboardHeadingProps {
  firstName: string;
  action?: ReactNode;
}

export function DashboardHeading({ firstName, action }: DashboardHeadingProps) {
  return (
    <PageHeader
      eyebrow="Workspace"
      title={`Welcome back, ${firstName}.`}
      description="Pick up a project, or start a new one from your documents."
      action={action}
    />
  );
}
