"use client";

import { useCallback, useEffect, useState } from "react";
import { listProjectDocuments } from "../services/project-document.service";
import type { ProjectDocument } from "../types/project-document.types";
import { type GenerationState, generationStateOf } from "../utils/generation-state";

/** While an agent is writing, the states are read again this often. */
const POLL_INTERVAL_MS = 5_000;

/**
 * The generation state of every project document, keyed by slug ("solution-architecture",
 * "data-model"). Loaded when the page opens; read again while any document is generating.
 */
export function useProjectDocumentStates(projectId: string) {
  const [documents, setDocuments] = useState<ProjectDocument[]>([]);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    listProjectDocuments(projectId)
      .then((list) => {
        if (!cancelled) setDocuments(list);
      })
      .catch(() => {
        // The cards keep their last known state; the page itself reports load errors.
      });
    return () => {
      cancelled = true;
    };
  }, [projectId, reloadKey]);

  const anyGenerating = documents.some((doc) => doc.status === "GENERATING");
  useEffect(() => {
    if (!anyGenerating) return;
    const timer = setTimeout(() => setReloadKey((key) => key + 1), POLL_INTERVAL_MS);
    return () => clearTimeout(timer);
  }, [anyGenerating, reloadKey]);

  const stateOf = useCallback(
    (slug: string): GenerationState => generationStateOf(documents.find((doc) => doc.documentType === slug)?.status),
    [documents],
  );

  return { stateOf };
}
