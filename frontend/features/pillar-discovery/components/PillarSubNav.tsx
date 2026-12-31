"use client";

import { PageSubNav } from "@/components/navigation/PageSubNav";
import { Button } from "@/components/ui/Button";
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
    <PageSubNav
      backHref={ROUTES.projectSection(projectId, "discovery")}
      backLabel="Discovery Hub"
      center={<DiscoverySectionSwitch projectId={projectId} active={pillarId} />}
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
