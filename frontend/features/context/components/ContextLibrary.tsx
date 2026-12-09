"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
<<<<<<< HEAD
import { CloseIcon } from "@/components/icons";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { YetToBeDone } from "@/components/ui/YetToBeDone";
import { ProposedAnswersDialog } from "@/features/user-discovery/components/ProposedAnswersDialog";
import { usePendingProposalCount } from "@/features/user-discovery/hooks/usePendingProposalCount";
=======
import { ChecklistIcon, CloseIcon } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { DiscoveryProgressCard } from "@/features/discovery/components/DiscoveryProgressCard";
import { useDiscoveryProgress } from "@/features/discovery/hooks/useDiscoveryProgress";
import { UserDiscoveryChecklist } from "@/features/user-discovery/components/UserDiscoveryChecklist";
import { usePendingProposalCount } from "@/features/user-discovery/hooks/usePendingProposalCount";
import { useUserDiscovery } from "@/features/user-discovery/hooks/useUserDiscovery";
>>>>>>> a042ebb222297955f6a8f60baecd8bfd49df05d2
import { useLiveSources } from "../hooks/useLiveSources";
import { useSourceSearch } from "../hooks/useSourceSearch";
import { createNote } from "../services/contextService";
import type { NoteInput } from "../types/note";
import type { Source } from "../types/source";
import { filterSourcesByType, isWorking, type SourceTypeFilter } from "../utils/sourceFilters";
import { AddNoteDialog } from "./AddNoteDialog";
import { ContextActions } from "./ContextActions";
import { ContextEntryList } from "./ContextEntryList";
import { ContextFilters } from "./ContextFilters";
import { NoteDetailDialog } from "./NoteDetailDialog";
import { AnalyzingIndicator, ProcessingPanel } from "./ProcessingIndicator";

interface ContextLibraryProps {
  projectId: number;
  sources: Source[];
  onHide: () => void;
}

/**
 * The right-hand panel: Add Files, Add Note, filters, and every file and note.
 * Sources come from the server. Notes are created, opened, and edited through the same API.
 */
export function ContextLibrary({ projectId, sources: serverSources, onHide }: ContextLibraryProps) {
  // The library stays in its analyzing state until the agent has answered, not just until mapping ends.
  const { analysisActive } = useUserDiscovery(projectId);
  const { sources, addSaved } = useLiveSources(projectId, serverSources, analysisActive);
  const router = useRouter();
  const [isNoteDialogOpen, setIsNoteDialogOpen] = useState(false);
<<<<<<< HEAD
  const [isProposalsOpen, setIsProposalsOpen] = useState(false);
  const pendingCount = usePendingProposalCount(projectId);
=======
  const [isChecklistOpen, setIsChecklistOpen] = useState(false);
  const pendingCount = usePendingProposalCount(projectId);
  const { progress, refresh: refreshProgress } = useDiscoveryProgress(projectId);
>>>>>>> a042ebb222297955f6a8f60baecd8bfd49df05d2
  const [selectedNoteId, setSelectedNoteId] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<SourceTypeFilter>("all");

  const workingCount = useMemo(() => sources.filter(isWorking).length, [sources]);

  const { visible: searched, error: searchError } = useSourceSearch(projectId, query, sources);
  const visibleSources = useMemo(() => filterSourcesByType(searched, typeFilter), [searched, typeFilter]);

  const emptyMessage =
    sources.length === 0
      ? "No documents or notes yet. Add files or a note to start."
      : "Nothing matches your search or filter.";

  async function handleSaveNote(input: NoteInput) {
    addSaved([await createNote(projectId, input)]);
    router.refresh();
  }

  return (
    <aside
      aria-label="Context library"
      className="flex flex-col gap-5 rounded-card border border-border-subtle bg-surface p-6"
    >
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-title-small font-semibold text-fg">Context library</h2>
        <button
          type="button"
          onClick={onHide}
          aria-label="Hide context library"
          className="inline-flex size-9 shrink-0 items-center justify-center rounded-control text-icon hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-border-brand-strong"
        >
          <CloseIcon className="size-5" />
        </button>
      </div>

<<<<<<< HEAD
      <div className="flex flex-col gap-2 rounded-card bg-page p-4">
        <div className="flex items-center justify-between gap-3">
          <p className="text-body-small font-semibold text-fg">Discovery progress</p>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setIsProposalsOpen(true)}
            aria-label={`Proposed answers${pendingCount > 0 ? `, ${pendingCount} waiting for review` : ""}`}
          >
            Proposed answers
            {pendingCount > 0 ? (
              <Badge tone="brand" className="rounded-full px-2">
                {pendingCount}
              </Badge>
            ) : null}
          </Button>
        </div>
        <YetToBeDone />
      </div>
=======
      {progress ? (
        <DiscoveryProgressCard
          pillars={progress.pillars}
          stats={progress.stats}
          action={
            <button
              type="button"
              onClick={() => setIsChecklistOpen(true)}
              aria-label={`Open discovery checklists${pendingCount > 0 ? `, ${pendingCount} proposal(s) waiting for approval` : ""}`}
              title="Discovery checklists"
              className="relative inline-flex size-9 shrink-0 items-center justify-center rounded-control text-icon hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-border-brand-strong"
            >
              <ChecklistIcon className="size-5" />
              {pendingCount > 0 ? (
                <span
                  aria-hidden="true"
                  className="absolute -right-1 -top-1 min-w-5 rounded-full bg-(--color-status-warning) px-1 text-center text-caption font-semibold text-fg"
                >
                  {pendingCount}
                </span>
              ) : null}
            </button>
          }
        />
      ) : (
        <p className="text-body-small text-fg-muted">Loading discovery…</p>
      )}
>>>>>>> a042ebb222297955f6a8f60baecd8bfd49df05d2

      <ContextActions projectId={projectId} onAddNote={() => setIsNoteDialogOpen(true)} onSaved={addSaved} />

      <ContextFilters
        query={query}
        onQueryChange={setQuery}
        typeFilter={typeFilter}
        onTypeFilterChange={setTypeFilter}
      />

      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h3 className="text-body-medium font-semibold text-fg">Project sources</h3>
          <span className="text-caption text-fg-muted">{sources.length} total</span>
        </div>
        {workingCount > 0 ? <ProcessingPanel count={workingCount} /> : null}
        {workingCount === 0 && analysisActive ? (
          <div className="rounded-card bg-page p-4">
            <AnalyzingIndicator />
          </div>
        ) : null}
        {searchError ? (
          <p role="alert" className="text-caption text-error">
            {searchError}
          </p>
        ) : null}
        <ContextEntryList
          projectId={projectId}
          sources={visibleSources}
          emptyMessage={emptyMessage}
          onOpenNote={setSelectedNoteId}
        />
      </section>

<<<<<<< HEAD
      <ProposedAnswersDialog
        projectId={projectId}
        open={isProposalsOpen}
        onClose={() => setIsProposalsOpen(false)}
      />
=======
      <Modal
        open={isChecklistOpen}
        onClose={() => {
          setIsChecklistOpen(false);
          void refreshProgress();
        }}
        title="Discovery checklists"
      >
        <div className="flex flex-col gap-8">
          <UserDiscoveryChecklist projectId={projectId} layout="stack" pillar="user" />
          <UserDiscoveryChecklist projectId={projectId} layout="stack" pillar="tech" />
          <UserDiscoveryChecklist projectId={projectId} layout="stack" pillar="data" />
        </div>
      </Modal>
>>>>>>> a042ebb222297955f6a8f60baecd8bfd49df05d2

      <AddNoteDialog
        open={isNoteDialogOpen}
        onClose={() => setIsNoteDialogOpen(false)}
        onSave={handleSaveNote}
      />

      {selectedNoteId !== null ? (
        <NoteDetailDialog
          key={selectedNoteId}
          projectId={projectId}
          sourceId={selectedNoteId}
          onClose={() => setSelectedNoteId(null)}
        />
      ) : null}
    </aside>
  );
}
