"use client";

import Link from "next/link";
import { ChevronLeftIcon } from "@/components/icons";
import { Button, buttonStyles } from "@/components/ui/Button";
import { useContextLibraryVisibility } from "@/features/context/hooks/useContextLibraryVisibility";
import { ROUTES } from "@/lib/constants";
import type { PillarId } from "@/features/discovery/types/discovery.types";
import { DiscoverySectionSwitch } from "./DiscoverySectionSwitch";

interface PillarSubNavProps {
  projectId: string;
  pillarId: PillarId;
}

/** Bar under the header: back to the Discovery Hub, the section switcher, and the context library toggle. */
export function PillarSubNav({ projectId, pillarId }: PillarSubNavProps) {
  const libraryVisibility = useContextLibraryVisibility();

  return (
    <div className="sticky top-0 z-10 border-b border-border-subtle bg-surface">
      <div className="grid h-14 grid-cols-[1fr_auto_1fr] items-center gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex">
          <Link
            href={ROUTES.projectSection(projectId, "discovery")}
            className={buttonStyles({ variant: "subtle", size: "sm" })}
          >
            <ChevronLeftIcon className="size-4" />
            Discovery Hub
          </Link>
        </div>

        <div className="flex justify-center">
          <DiscoverySectionSwitch projectId={projectId} active={pillarId} />
        </div>

        <div className="flex justify-end">
          {libraryVisibility ? (
            <Button variant="subtle" size="sm" onClick={libraryVisibility.toggleLibrary}>
              {libraryVisibility.isLibraryOpen ? "Hide context library" : "Show context library"}
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
