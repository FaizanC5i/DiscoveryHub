"use client";

import { useCallback, useEffect, useState } from "react";
import { DISCOVERY_CHANGED_EVENT } from "@/features/user-discovery/services/userDiscoveryService";
import { getDiscoveryStats } from "../utils/discovery-stats";
import { getDiscoveryOverview } from "../services/discovery.service";
import type { DiscoveryStats, Pillar } from "../types/discovery.types";

export interface DiscoveryProgress {
  pillars: Pillar[];
  stats: DiscoveryStats;
}

/**
 * Per-pillar progress for the context library. Loads on mount; call refresh after
 * an approval so the bars catch up. Keeps the last good value if a reload fails.
 */
export function useDiscoveryProgress(projectId: number) {
  const [progress, setProgress] = useState<DiscoveryProgress | null>(null);

  const refresh = useCallback(async () => {
    try {
      const overview = await getDiscoveryOverview(String(projectId));
      setProgress({ pillars: overview.pillars, stats: getDiscoveryStats(overview.pillars) });
    } catch {
      // Keep the last known progress.
    }
  }, [projectId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // Any answer change elsewhere (checklist, side panel, modal) reloads the bars.
  useEffect(() => {
    window.addEventListener(DISCOVERY_CHANGED_EVENT, refresh);
    return () => window.removeEventListener(DISCOVERY_CHANGED_EVENT, refresh);
  }, [refresh]);

  return { progress, refresh };
}
