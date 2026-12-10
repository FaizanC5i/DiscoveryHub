import type { Metadata } from "next";
import { Suspense } from "react";
import { ProjectDocumentView } from "@/features/project-documents/components/ProjectDocumentView";

export const metadata: Metadata = {
  title: "Solution Architecture Document",
};

interface SolutionArchitecturePageProps {
  params: Promise<{ projectId: string }>;
}

/**
 * Route: /projects/[projectId]/solution-architecture
 * Opened from the "Create" button of the Solution Architecture Document on Tech Discovery.
 * cacheComponents is on, so URL values must be read inside Suspense.
 */
export default function SolutionArchitecturePage({ params }: SolutionArchitecturePageProps) {
  return (
    <Suspense fallback={null}>
      {params.then(({ projectId }) => (
        <ProjectDocumentView projectId={projectId} documentSlug="solution-architecture" />
      ))}
    </Suspense>
  );
}
