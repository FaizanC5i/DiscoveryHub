import type { Metadata } from "next";
import { BackLink } from "@/components/navigation/BackLink";
import { PageHeader } from "@/components/navigation/PageHeader";
import { EmptyState } from "@/components/feedback/EmptyState";
import { getCurrentUser } from "@/features/auth/services/currentUser";
import { ProjectCard } from "@/features/dashboard/components/ProjectCard";
import { CreateProjectButton } from "@/features/projects/components/CreateProjectButton";
import { listRecentProjects, PROJECT_LIST_MAX } from "@/features/projects/services/serverProjectService";
import { ROUTES } from "@/lib/constants";

export const metadata: Metadata = {
  title: "All projects",
};

export const instant = false;

/** Route: /projects. Every project of the signed-in user, most recently updated first. */
export default async function AllProjectsPage() {
  const [user, projects] = await Promise.all([getCurrentUser(), listRecentProjects(PROJECT_LIST_MAX)]);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4">
        <BackLink href={ROUTES.dashboard} label="Back to dashboard" />
        <PageHeader
          eyebrow="Projects"
          title="All projects"
          description={`${projects.length} ${projects.length === 1 ? "project" : "projects"}${user.name ? ` for ${user.name}` : ""}, most recently updated first.`}
          action={<CreateProjectButton className="self-start sm:self-auto" />}
        />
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
          action={<CreateProjectButton label="Create your first project" />}
        />
      )}
    </div>
  );
}
