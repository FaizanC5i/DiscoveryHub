"use client";

import { useCallback, useEffect, useState } from "react";
import { DISCOVERY_CHANGED_EVENT } from "@/features/user-discovery/services/userDiscoveryService";
import { getDiscoveryOverview } from "../services/discovery.service";
import type { DiscoveryOverview } from "../types/discovery.types";

/** Loads a project's discovery overview and keeps its source list current after uploads. */
export function useDiscoveryOverview(projectId: string) {
  const [overview, setOverview] = useState<DiscoveryOverview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    getDiscoveryOverview(projectId)
      .then((result) => {
        if (!cancelled) setOverview(result);
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "Could not load discovery data.");
      });
    return () => {
      cancelled = true;
    };
  }, [projectId, reloadKey]);

  function retry() {
    setError(null);
    setOverview(null);
    setReloadKey((k) => k + 1);
  }

  /** Reload in the background, keeping the current numbers on screen. */
  const refresh = useCallback(() => setReloadKey((k) => k + 1), []);

  // Any answer change elsewhere (checklist, side panel, modal) reloads the Hub.
  useEffect(() => {
    window.addEventListener(DISCOVERY_CHANGED_EVENT, refresh);
    return () => window.removeEventListener(DISCOVERY_CHANGED_EVENT, refresh);
  }, [refresh]);

  return { overview, error, retry, refresh };
}
