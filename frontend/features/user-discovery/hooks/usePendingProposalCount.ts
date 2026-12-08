"use client";

import { useCallback, useEffect, useState } from "react";
import { DISCOVERY_CHANGED_EVENT, getUserDiscovery } from "../services/userDiscoveryService";
import type { CheckpointCard } from "../types/userDiscovery";

const POLL_MS = 15000;
const PILLARS = ["user", "tech", "data"] as const;

function pendingCountOf(cards: CheckpointCard[]): number {
  return cards.filter((card) => card.pending_proposal?.proposed_answer.trim()).length;
}

/**
 * How many proposed answers are waiting for review, across every discovery agent (User, Tech,
 * Data). Refreshes on a timer and whenever another part of the app reports a discovery change,
 * so background runs and approvals show up without a page refresh.
 */
export function usePendingProposalCount(projectId: number): number {
  const [count, setCount] = useState(0);

  const load = useCallback(async () => {
    try {
      const overviews = await Promise.all(PILLARS.map((pillar) => getUserDiscovery(projectId, pillar)));
      setCount(overviews.reduce((sum, overview) => sum + pendingCountOf(overview.checkpoints), 0));
    } catch {
      // Keep the last known count when the request fails.
    }
  }, [projectId]);

  useEffect(() => {
    void load();
    const timer = setInterval(load, POLL_MS);
    window.addEventListener(DISCOVERY_CHANGED_EVENT, load);
    return () => {
      clearInterval(timer);
      window.removeEventListener(DISCOVERY_CHANGED_EVENT, load);
    };
  }, [load]);

  return count;
}
