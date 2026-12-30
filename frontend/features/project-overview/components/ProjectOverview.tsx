"use client";

import { ContextLibraryWorkspace } from "@/features/context/components/ContextLibraryWorkspace";
import type { DraftArtifact } from "@/features/artifact-studio/services/serverArtifactService";
import type { Source } from "@/features/context/types/source";
import type { Project } from "@/types/project";
import { ArtifactsCard } from "./ArtifactsCard";
import { DiscoveryCard } from "./DiscoveryCard";
import { FeaturedDiscoverySection } from "./FeaturedDiscoverySection";
import { ProjectSummaryCard } from "./ProjectSummaryCard";

interface ProjectOverviewProps {
  project: Project;
  sources: Source[];
  drafts: DraftArtifact[];
}

/** The overview content, beside the shared context library. */
export function ProjectOverview({ project, sources, drafts }: ProjectOverviewProps) {
  return (
    <ContextLibraryWorkspace
      projectId={project.id}
      sources={sources}
      footer={<ArtifactsCard projectId={project.id} drafts={drafts} />}
    >
      <ProjectSummaryCard project={project} />
      <FeaturedDiscoverySection projectId={project.id} />
      <DiscoveryCard projectId={project.id} />
    </ContextLibraryWorkspace>
  );
}
