"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  addProjectDocumentToContextLibrary,
  approveProjectDocument,
  generateProjectDocument,
  getProjectDocument,
  saveProjectDocument,
} from "../services/project-document.service";
import type { ProjectDocument } from "../types/project-document.types";
import { documentActions } from "../utils/status";

/** While the agent works, the workspace asks the server again this often. */
const POLL_INTERVAL_MS = 5_000;

export type PendingAction = "generate" | "refresh" | "save" | "approve" | "add";

interface WorkspaceState {
  document: ProjectDocument | null;
  /** The text in the editor. Equal to document.content when there are no unsaved edits. */
  draft: string;
}

/**
 * Applies a document from the server. Unsaved edits are kept: a background refresh or the
 * reply to a save never throws away text the user is still typing.
 */
function withDocument(previous: WorkspaceState, next: ProjectDocument): WorkspaceState {
  const previousDocument = previous.document;
  const hadUnsavedEdits = previousDocument?.content != null && previous.draft !== previousDocument.content;
  return { document: next, draft: hadUnsavedEdits ? previous.draft : (next.content ?? "") };
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

/**
 * One project document's state and actions. Opening the workspace starts generation once when
 * there is no document yet and approved answers exist. A running generation is polled until it
 * ends. Nothing here approves or adds the document: those are explicit user actions.
 */
export function useProjectDocument(projectId: string, slug: string) {
  const [state, setState] = useState<WorkspaceState>({ document: null, draft: "" });
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [pending, setPending] = useState<PendingAction | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const autoStarted = useRef(false);

  const { document, draft } = state;
  const isDirty = document?.content != null && draft !== document.content;

  const runAction = useCallback(
    async (action: PendingAction, request: () => Promise<ProjectDocument>) => {
      setPending(action);
      setActionError(null);
      try {
        const next = await request();
        setState((previous) => withDocument(previous, next));
      } catch (error) {
        setActionError(messageOf(error));
        // The server may have changed under us (another run, another tab): show its current state.
        setReloadKey((key) => key + 1);
      } finally {
        setPending(null);
      }
    },
    [],
  );

  // Load, and load again when something asks for a fresh copy. Opening the workspace starts
  // generation once, when nothing has been generated yet and approved answers exist.
  useEffect(() => {
    let cancelled = false;
    getProjectDocument(projectId, slug)
      .then((next) => {
        if (cancelled) return;
        setLoadError(null);
        setState((previous) => withDocument(previous, next));
        if (next.status === "NOT_STARTED" && next.approvedAnswerCount > 0 && !autoStarted.current) {
          autoStarted.current = true;
          void runAction("generate", () => generateProjectDocument(projectId, slug));
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) setLoadError(messageOf(error));
      });
    return () => {
      cancelled = true;
    };
  }, [projectId, slug, reloadKey, runAction]);

  // While the agent writes, check again every few seconds.
  const status = document?.status;
  useEffect(() => {
    if (status !== "GENERATING") return;
    const timer = setTimeout(() => setReloadKey((key) => key + 1), POLL_INTERVAL_MS);
    return () => clearTimeout(timer);
  }, [status, reloadKey]);

  const actions = document ? documentActions(document, isDirty) : null;

  return {
    document,
    draft,
    isDirty,
    loadError,
    actionError,
    pending,
    actions,
    setDraft: (text: string) => setState((previous) => ({ ...previous, draft: text })),
    retry: () => {
      setLoadError(null);
      setReloadKey((key) => key + 1);
    },
    generate: () => runAction("generate", () => generateProjectDocument(projectId, slug)),
    /** Rebuilds the text from the latest approved answers. Unsaved edits are discarded with the old text. */
    refresh: () => {
      setState((previous) => ({ ...previous, draft: previous.document?.content ?? previous.draft }));
      return runAction("refresh", () => generateProjectDocument(projectId, slug));
    },
    save: () => {
      const text = draft;
      return runAction("save", () => saveProjectDocument(projectId, slug, text));
    },
    approve: () => {
      if (!document) return Promise.resolve();
      const version = document.version;
      return runAction("approve", () => approveProjectDocument(projectId, slug, version));
    },
    addToContextLibrary: () => {
      if (!document) return Promise.resolve();
      const version = document.version;
      return runAction("add", () => addProjectDocumentToContextLibrary(projectId, slug, version));
    },
  };
}
