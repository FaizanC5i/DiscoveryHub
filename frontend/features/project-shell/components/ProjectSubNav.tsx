"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PageSubNav } from "@/components/navigation/PageSubNav";
import { Button } from "@/components/ui/Button";
import { useContextLibraryVisibility } from "@/features/context/hooks/useContextLibraryVisibility";
import { cn } from "@/lib/cn";
import { PROJECT_TABS } from "../constants";
import { ROUTES } from "@/lib/constants";

export function ProjectSubNav({ projectId }: { projectId: string }) {
  const pathname = usePathname();
  const libraryVisibility = useContextLibraryVisibility();

  const tabs = (
    <nav aria-label="Project sections" className="flex h-full">
      {PROJECT_TABS.map(({ label, segment }) => {
        const href = ROUTES.projectSection(projectId, segment);
        const isActive = pathname === href || pathname.startsWith(`${href}/`);

        return (
          <Link
            key={segment}
            href={href}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "inline-flex h-full items-center border-b-2 px-4 text-title-medium motion-interactive",
              "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus",
              isActive
                ? "border-accent bg-surface-brand-subtle font-semibold text-accent"
                : "border-transparent font-normal text-fg-muted hover:bg-surface-muted hover:text-fg-secondary",
            )}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <PageSubNav
      backHref={ROUTES.dashboard}
      backLabel="Home"
      backVariant="brand"
      center={tabs}
      trailing={
        libraryVisibility ? (
          <Button variant="subtle" size="sm" onClick={libraryVisibility.toggleLibrary}>
            {libraryVisibility.isLibraryOpen ? "Hide context library" : "Show context library"}
          </Button>
        ) : null
      }
    />
  );
}
