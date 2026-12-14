import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProjectDocumentView } from "@/features/project-documents/components/ProjectDocumentView";
import { projectDocumentDefinition } from "@/features/project-documents/config/document-types";

interface DiscoveryDocumentPageProps {
  params: Promise<{ projectId: string; pillar: string; document: string }>;
}

export async function generateMetadata({ params }: DiscoveryDocumentPageProps): Promise<Metadata> {
  const { document } = await params;
  return { title: projectDocumentDefinition(document)?.title ?? "Document" };
}

/**
 * Route: /projects/[projectId]/discovery/[pillar]/[document]
 *   e.g. /projects/12/discovery/tech/solution-architecture and /projects/12/discovery/data/data-model
 * A document is served only under its own discovery pillar; any other pillar is a 404.
 * cacheComponents is on, so URL values are read inside Suspense.
 */
export default function DiscoveryDocumentPage({ params }: DiscoveryDocumentPageProps) {
  return (
    <Suspense fallback={null}>
      {params.then(({ projectId, pillar, document }) => {
        const definition = projectDocumentDefinition(document);
        if (!definition || pillar.toLowerCase() !== definition.parentPillar.toLowerCase()) notFound();
        return <ProjectDocumentView projectId={projectId} documentSlug={definition.slug} />;
      })}
    </Suspense>
  );
}
