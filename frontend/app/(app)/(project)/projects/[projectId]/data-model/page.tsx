import type { Metadata } from "next";
import { Suspense } from "react";
import { ProjectDocumentView } from "@/features/project-documents/components/ProjectDocumentView";

export const metadata: Metadata = {
  title: "Data Model / ER Diagram",
};

interface DataModelPageProps {
  params: Promise<{ projectId: string }>;
}

/**
 * Route: /projects/[projectId]/data-model
 * Opened from the "Create" button of the Data Model / ER Diagram on Data Discovery.
 * cacheComponents is on, so URL values must be read inside Suspense.
 */
export default function DataModelPage({ params }: DataModelPageProps) {
  return (
    <Suspense fallback={null}>
      {params.then(({ projectId }) => (
        <ProjectDocumentView projectId={projectId} documentSlug="data-model" />
      ))}
    </Suspense>
  );
}
