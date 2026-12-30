import type { ReactNode } from "react";
import Link from "next/link";
import { EmptyState } from "@/components/feedback/EmptyState";
import { FolderIcon } from "@/components/icons";
import { ROUTES } from "@/lib/constants";
import type { Project } from "@/types/project";
import { ProjectCard } from "./ProjectCard";

interface RecentProjectsProps {
  projects: Project[];
  /** Shown in the empty state, for example a "Create your first project" button. */
  emptyAction?: ReactNode;
}

export function RecentProjects({ projects, emptyAction }: RecentProjectsProps) {
  return (
    <section aria-labelledby="recent-projects-heading" className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 id="recent-projects-heading" className="text-title-small font-semibold text-fg">
            Recent projects
          </h2>
          <p className="text-body-small text-fg-muted">Continue where you left off</p>
        </div>
        <Link
          href={ROUTES.projects}
          aria-label="View all projects"
          title="View all projects"
          className="inline-flex size-10 shrink-0 items-center justify-center rounded-control border border-border-subtle bg-surface text-icon transition-colors hover:border-border-brand hover:text-fg-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-brand-strong pointer-coarse:size-11"
        >
          <FolderIcon className="size-5" />
        </Link>
      </div>

      {projects.length > 0 ? (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {projects.map((project) => (
            <li key={project.id} className="h-full">
              <ProjectCard project={project} />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          title="No projects yet"
          description="Create a project to start discovery from your documents."
          action={emptyAction}
        />
      )}
    </section>
  );
}
