"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

export interface ContextLibraryVisibility {
  isLibraryOpen: boolean;
  toggleLibrary: () => void;
  hideLibrary: () => void;
}

const ContextLibraryVisibilityContext = createContext<ContextLibraryVisibility | null>(null);

/**
 * Shares the context library's open/hidden state between the project tab bar
 * (which holds the toggle button) and the pages that render the library.
 */
export function ContextLibraryVisibilityProvider({ children }: { children: ReactNode }) {
  const [isLibraryOpen, setIsLibraryOpen] = useState(true);

  const value = useMemo<ContextLibraryVisibility>(
    () => ({
      isLibraryOpen,
      toggleLibrary: () => setIsLibraryOpen((open) => !open),
      hideLibrary: () => setIsLibraryOpen(false),
    }),
    [isLibraryOpen],
  );

  return (
    <ContextLibraryVisibilityContext.Provider value={value}>
      {children}
    </ContextLibraryVisibilityContext.Provider>
  );
}

/** Returns null outside the project shell, where each library keeps its own local state. */
export function useContextLibraryVisibility(): ContextLibraryVisibility | null {
  return useContext(ContextLibraryVisibilityContext);
}
