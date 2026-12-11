"use client";

import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { useContextLibraryVisibility } from "../hooks/useContextLibraryVisibility";
import type { Source } from "../types/source";
import { ContextLibrary } from "./ContextLibrary";

interface ContextLibraryWorkspaceProps {
  projectId: number;
  sources: Source[];
  children: ReactNode;
  /** Shown full width at the bottom of the page, below the content and the library. */
  footer?: ReactNode;
}

/**
 * The page content on the left and the context library on the right. Every project
 * tab uses this, so the library looks and behaves the same everywhere.
 */
export function ContextLibraryWorkspace({ projectId, sources, children, footer }: ContextLibraryWorkspaceProps) {
  // Inside the project shell the tab bar owns the toggle; elsewhere the workspace keeps its own.
  const sharedVisibility = useContextLibraryVisibility();
  const [isLibraryOpen, setIsLibraryOpen] = useState(true);

  const libraryOpen = sharedVisibility?.isLibraryOpen ?? isLibraryOpen;
  const toggleLibrary = sharedVisibility?.toggleLibrary ?? (() => setIsLibraryOpen((open) => !open));
  const hideLibrary = sharedVisibility?.hideLibrary ?? (() => setIsLibraryOpen(false));

  return (
    <div className="flex flex-col gap-4">
      {sharedVisibility ? null : (
        <div className="flex justify-end">
          <Button variant="outline" size="sm" onClick={toggleLibrary}>
            {libraryOpen ? "Hide context library" : "Show context library"}
          </Button>
        </div>
      )}

      <div
        className={cn(
          "grid gap-6",
          libraryOpen && "lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start",
        )}
      >
        <div className="flex min-w-0 flex-col gap-6">{children}</div>

        {libraryOpen ? (
          <div className="lg:sticky lg:top-6">
            <ContextLibrary projectId={projectId} sources={sources} onHide={hideLibrary} />
          </div>
        ) : null}
      </div>

      {footer}
    </div>
  );
}
