"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  approveAllProposals,
  type ApproveAllResult,
  approveProposal,
  DISCOVERY_CHANGED_EVENT,
  type DiscoveryPillarKey,
  getUserDiscovery,
  notifyDiscoveryChanged,
  regenerateCheckpoint,
  startUserDiscoveryRun,
  submitOwnerInput,
} from "../services/userDiscoveryService";
import { FEATURED } from "../constants/featuredCheckpoints";
import type { CheckpointCard, UserDiscoveryOverview } from "../types/userDiscovery";

const POLL_MS = 3000;
const FEATURED_CODES: readonly string[] = Object.values(FEATURED);

function messageOf(err: unknown): string {
  return err instanceof Error ? err.message : "Something went wrong. Please try again.";
}

function hasAnswer(card: CheckpointCard): boolean {
  return Boolean(card.current_answer?.text?.trim() || card.pending_proposal);
}

/** The featured Overview cards on the User pillar (where they are shown). */
function featuredCards(overview: UserDiscoveryOverview | null, pillar: DiscoveryPillarKey): CheckpointCard[] {
  if (!overview || pillar !== "user") return [];
  return overview.checkpoints.filter((card) => FEATURED_CODES.includes(card.checkpoint.code));
}

/**
 * Featured cards still waiting for the agent: they have evidence but no answer. Once any one of the
 * four has an answer, nothing is waiting, so the loaders stop.
 */
function featuredAwaiting(overview: UserDiscoveryOverview | null, pillar: DiscoveryPillarKey): string[] {
  const cards = featuredCards(overview, pillar);
  if (cards.some(hasAnswer)) return [];
  return cards.filter((card) => card.chunk_count > 0 && !hasAnswer(card)).map((card) => card.checkpoint.code);
}

/** Loads and drives one discovery agent's checklist. pillar "user" (default), "tech" or "data". */
export function useUserDiscovery(projectId: number, pillar: DiscoveryPillarKey = "user") {
  const [overview, setOverview] = useState<UserDiscoveryOverview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [watching, setWatching] = useState(false);
  const [busy, setBusy] = useState(false);
  const wasRunning = useRef(false);

  const load = useCallback(async () => {
    try {
      const next = await getUserDiscovery(projectId, pillar);
      setOverview(next);
      setError(null);
      if (next.running || next.pending_mapping_chunks > 0 || featuredAwaiting(next, pillar).length > 0) {
        setWatching(true);
      }
      // A background run just finished, so its answers are new and the numbers elsewhere are stale.
      if (wasRunning.current && !next.running) notifyDiscoveryChanged();
      wasRunning.current = next.running;
      return next;
    } catch (err) {
      setError(messageOf(err));
      return null;
    }
  }, [projectId, pillar]);

  useEffect(() => {
    void load();
  }, [load]);

  // Something else changed the project (a file was uploaded, a note added, a run started elsewhere).
  // Reload, so pending mapping and the agent's answer show without a page refresh.
  useEffect(() => {
    window.addEventListener(DISCOVERY_CHANGED_EVENT, load);
    return () => window.removeEventListener(DISCOVERY_CHANGED_EVENT, load);
  }, [load]);

  // Poll while a run is in progress or chunks are still being mapped, however long that takes
  // (large uploads can take well over ten minutes). Stop only when the server reports nothing
  // is pending. Two polls at minimum, so a run that has just started is not mistaken for a finished one.
  useEffect(() => {
    if (!watching) return;
    let ticks = 0;
    const timer = setInterval(async () => {
      ticks += 1;
      const next = await load();
      const settled =
        next !== null && !next.running && next.pending_mapping_chunks === 0 && featuredAwaiting(next, pillar).length === 0;
      if (settled && ticks >= 2) setWatching(false);
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [watching, load, pillar]);

  async function perform(action: () => Promise<unknown>, watchAfter: boolean): Promise<boolean> {
    setBusy(true);
    setError(null);
    try {
      await action();
      if (watchAfter) setWatching(true);
      await load();
      notifyDiscoveryChanged();
      return true;
    } catch (err) {
      setError(messageOf(err));
      return false;
    } finally {
      setBusy(false);
    }
  }

  // Work still going on for this project: a run, or chunks still being mapped.
  const analysisActive = overview !== null && (overview.running || overview.pending_mapping_chunks > 0);

  /** Approves every pending proposal of this pillar. Returns the counts, or null if the request failed. */
  async function approveAll(): Promise<ApproveAllResult | null> {
    let result: ApproveAllResult | null = null;
    await perform(async () => {
      result = await approveAllProposals(projectId, pillar);
    }, false);
    return result;
  }

  /** True while this featured card has evidence but no answer yet. The card keeps its loader until the answer appears. */
  const isAwaitingAnswer = (code: string) => featuredAwaiting(overview, pillar).includes(code);
  /** True once any featured card has an answer. The loaders on all featured cards then stop. */
  const featuredAnswered = featuredCards(overview, pillar).some(hasAnswer);

  return {
    overview,
    analysisActive,
    isAwaitingAnswer,
    featuredAnswered,
    approveAll,
    error,
    busy,
    startRun: () => perform(() => startUserDiscoveryRun(projectId, pillar), true),
    regenerate: (checkpointId: number) =>
      perform(() => regenerateCheckpoint(projectId, checkpointId, pillar), true),
    submitInput: (checkpointId: number, text: string) =>
      perform(() => submitOwnerInput(projectId, checkpointId, text, pillar), true),
    approve: (proposalId: number, overrideText?: string) =>
      perform(() => approveProposal(projectId, proposalId, overrideText, pillar), false),
  };
}