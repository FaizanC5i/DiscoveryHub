import Link from "next/link";
import type { PillarId } from "@/features/discovery/types/discovery.types";
import { cn } from "@/lib/cn";
import { discoveryPageHref } from "../utils/pillar-slug";

const SECTIONS: { pillarId: PillarId; label: string }[] = [
  { pillarId: "USER", label: "User Discovery" },
  { pillarId: "DATA", label: "Data Discovery" },
  { pillarId: "TECH", label: "Tech Discovery" },
];

interface DiscoverySectionSwitchProps {
  projectId: string;
  /** The discovery section on screen; it is highlighted. */
  active: PillarId;
}

/** Segmented control to move between the discovery sections of a project, keeping the project. */
export function DiscoverySectionSwitch({ projectId, active }: DiscoverySectionSwitchProps) {
  return (
    <nav aria-label="Discovery sections" className="inline-flex rounded-control bg-surface-muted p-1">
      {SECTIONS.map(({ pillarId, label }) => {
        const isActive = pillarId === active;
        return (
          <Link
            key={pillarId}
            href={discoveryPageHref(projectId, pillarId)}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "rounded-control px-3 py-1.5 text-title-small motion-interactive",
              "focus-visible:outline-2 focus-visible:outline-focus",
              isActive ? "bg-surface font-semibold text-fg-brand shadow-[var(--elevation-1)]" : "font-normal text-fg-muted hover:text-fg-secondary",
            )}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
