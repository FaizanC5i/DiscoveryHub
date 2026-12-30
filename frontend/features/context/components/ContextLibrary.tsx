"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ChecklistIcon, CloseIcon } from "@/components/icons";
import { InlineLoading } from "@/components/feedback/AgentActivity";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { DiscoveryProgressCard } from "@/features/discovery/components/DiscoveryProgressCard";
import { useDiscoveryProgress } from "@/features/discovery/hooks/useDiscoveryProgress";
import { QuestionSidePanel } from "@/features/user-discovery/components/QuestionSidePanel";
import { UserDiscoveryChecklist } from "@/features/user-discovery/components/UserDiscoveryChecklist";
import type { DiscoveryPillarKey } from "@/features/user-discovery/services/userDiscoveryService";
import type { CheckpointCard } from "@/features/user-discovery/types/userDiscovery";
import { usePendingProposalCount } from "@/features/user-discovery/hooks/usePendingProposalCount";
import { useUserDiscovery } from "@/features/user-discovery/hooks/useUserDiscovery";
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
  const [isChecklistOpen, setIsChecklistOpen] = useState(false);
  // A question opened from the checklists. The checklists stay open and slide left; the panel
  // opens beside them as its own dialog, so it is never nested inside the checklists dialog.
  const [openQuestion, setOpenQuestion] = useState<{ code: string; pillar: DiscoveryPillarKey; card: CheckpointCard } | null>(null);
  const pendingCount = usePendingProposalCount(projectId);
  const { progress, refresh: refreshProgress } = useDiscoveryProgress(projectId);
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

  function openFromChecklist(card: CheckpointCard, pillar: DiscoveryPillarKey) {
    setOpenQuestion({ code: card.checkpoint.code, pillar, card });
  }

  function closeQuestion() {
    setOpenQuestion(null);
  }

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
        <InlineLoading label="Loading discovery…" />
      )}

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

      <Modal
        open={isChecklistOpen}
        className={`transition-transform duration-300 ease-out ${openQuestion ? "-translate-x-[200px]" : ""}`}
        onClose={() => {
          setIsChecklistOpen(false);
          void refreshProgress();
        }}
        title="Discovery checklists"
        hideTitle
        surface="page"
      >
        <div className="flex flex-col gap-8">
          <UserDiscoveryChecklist projectId={projectId} layout="carousel" pillar="user" onOpenQuestion={(card) => openFromChecklist(card, "user")} />
          <UserDiscoveryChecklist projectId={projectId} layout="carousel" pillar="tech" onOpenQuestion={(card) => openFromChecklist(card, "tech")} />
          <UserDiscoveryChecklist projectId={projectId} layout="carousel" pillar="data" onOpenQuestion={(card) => openFromChecklist(card, "data")} />
        </div>
      </Modal>

      {openQuestion ? (
        <QuestionSidePanel
          key={`${openQuestion.pillar}-${openQuestion.code}`}
          projectId={projectId}
          code={openQuestion.code}
          pillar={openQuestion.pillar}
          initialCard={openQuestion.card}
          dimBackdrop={false}
          onClose={closeQuestion}
          onChanged={() => void refreshProgress()}
        />
      ) : null}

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
