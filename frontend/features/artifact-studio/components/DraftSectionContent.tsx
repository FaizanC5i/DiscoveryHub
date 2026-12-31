"use client";

import { useState } from "react";
import { AgentWorking } from "@/components/feedback/AgentActivity";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { Textarea } from "@/components/ui/Textarea";
import { MarkdownPreview } from "@/features/mom-assistant/components/MarkdownPreview";
import type { ClarificationAnswer, DraftSection } from "../types/artifact-studio.types";
import { SECTION_STATUS, sectionNumber } from "../utils/section-status";
import { ClarifyDialog } from "./ClarifyDialog";
import { REQUESTED_CHANGE_QUESTION, RegenerateDialog } from "./RegenerateDialog";

interface DraftSectionContentProps {
  section: DraftSection;
  /** True while the agent works on any part of the document: actions wait until it is done. */
  isBusy: boolean;
  onSave: (content: string) => Promise<void>;
  onRegenerate: (answers: ClarificationAnswer[]) => Promise<void>;
  onClarify: () => Promise<void>;
  onEditingChange: (isEditing: boolean) => void;
}

/**
 * One section of the draft: title, Regenerate / Clarify / Edit, and its text.
 * Regenerate: a dialog asks what must change or what new information there is; the agent rewrites
 * the section from that text and the current section (saved answers are reused).
 * Clarify: a dialog with the agent's questions (fetched first if there are none), an answer box
 * each, and Generate, which sends the answers to the agent to rewrite the section.
 */
export function DraftSectionContent({
  section,
  isBusy,
  onSave,
  onRegenerate,
  onClarify,
  onEditingChange,
}: DraftSectionContentProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [text, setText] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [isClarifyOpen, setIsClarifyOpen] = useState(false);
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [isRegenerateOpen, setIsRegenerateOpen] = useState(false);
  const [regenerateError, setRegenerateError] = useState<string | null>(null);
  const [isRegenerateSending, setIsRegenerateSending] = useState(false);
  /** Questions shown when we asked the agent for new ones; cleared when different ones arrive. */
  const [waitingFrom, setWaitingFrom] = useState<string | null>(null);

  const content = section.content ?? section.bullets.map((b) => `- ${b}`).join("\n");
  const questions = section.clarificationQuestions ?? [];
  const actionsDisabled = isBusy || isSending || Boolean(section.isWorking);
  const status = SECTION_STATUS[section.status];
  const questionsKey = questions.join(" | ");
  // Waiting for new questions until different ones arrive, or the run ends with an error.
  const isWaitingForQuestions = waitingFrom !== null && questionsKey === waitingFrom && !section.lastError;
  const isPreparing = isWaitingForQuestions || (Boolean(section.isWorking) && questions.length === 0);

  function startEditing() {
    setText(content);
    setNotice(null);
    setIsEditing(true);
    onEditingChange(true);
  }

  function stopEditing() {
    setIsEditing(false);
    onEditingChange(false);
  }

  async function run(action: () => Promise<void>, onDone?: () => void) {
    setIsSending(true);
    setNotice(null);
    try {
      await action();
      onDone?.();
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    } finally {
      setIsSending(false);
    }
  }

  async function askForQuestions() {
    setDialogError(null);
    setWaitingFrom(questionsKey);
    try {
      await onClarify();
    } catch (e) {
      setWaitingFrom(null);
      setDialogError(e instanceof Error ? e.message : "Could not ask the agent for questions.");
    }
  }

  function openClarify() {
    setNotice(null);
    setDialogError(null);
    setIsClarifyOpen(true);
    if (questions.length === 0 && !section.isWorking) void askForQuestions();
  }

  function openRegenerate() {
    setNotice(null);
    setRegenerateError(null);
    setIsRegenerateOpen(true);
  }

  /** The instruction goes to the agent as one answer, with the section's current text. */
  async function regenerateWithInstruction(instruction: string) {
    setIsRegenerateSending(true);
    setRegenerateError(null);
    try {
      await onRegenerate([{ question: REQUESTED_CHANGE_QUESTION, answer: instruction }]);
      setIsRegenerateOpen(false);
    } catch (e) {
      setRegenerateError(e instanceof Error ? e.message : "Could not start the regeneration. Please try again.");
    } finally {
      setIsRegenerateSending(false);
    }
  }

  async function generateWithAnswers(answers: ClarificationAnswer[]) {
    setIsSending(true);
    setDialogError(null);
    try {
      await onRegenerate(answers);
      setIsClarifyOpen(false);
    } catch (e) {
      setDialogError(e instanceof Error ? e.message : "Could not send the answers.");
    } finally {
      setIsSending(false);
    }
  }

  return (
    <section
      id={`section-${section.id}`}
      aria-labelledby={`section-${section.id}-title`}
      className="scroll-mt-10 border-0 border-l-2 border-border-brand pl-5"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h2 id={`section-${section.id}-title`} className="m-0 text-title-medium font-semibold">
            {sectionNumber(section.number)}&nbsp;&nbsp;{section.title}
          </h2>
          <Badge tone={status.tone}>{status.label}</Badge>
        </div>
        {!isEditing && (
          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="xs"
              disabled={actionsDisabled}
              loading={isSending}
              onClick={openRegenerate}
            >
              Regenerate
            </Button>
            <Button
              variant="secondary"
              size="xs"
              disabled={isBusy || isSending}
              onClick={openClarify}
            >
              Clarify
            </Button>
            <Button
              variant="secondary"
              size="xs"
              disabled={actionsDisabled}
              onClick={startEditing}
            >
              Edit
            </Button>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-3">
        {section.isWorking && (
          <AgentWorking label="The agent is working on this section. It will update by itself when it is done." />
        )}
        {section.lastError && !section.isWorking && <Alert>{section.lastError}</Alert>}
        {notice && <Alert>{notice}</Alert>}

        {isEditing ? (
          <div className="flex flex-col gap-3">
            <FormField label="Markdown: - bullet points, 1. numbered lists, **bold**, and | tables |">
              {(controlProps) => (
                <Textarea
                  {...controlProps}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  rows={12}
                  className="font-mono text-body-small"
                />
              )}
            </FormField>
            <div className="flex gap-2">
              <Button
                size="xs"
                disabled={isSending || !text.trim()}
                loading={isSending}
                onClick={() => void run(() => onSave(text.trim()), stopEditing)}
              >
                {isSending ? "Saving…" : "Save"}
              </Button>
              <Button variant="secondary" size="xs" onClick={stopEditing}>
                Cancel
              </Button>
            </div>
          </div>
        ) : content.trim() ? (
          <>
            {/* Shown in full: a clipped table or list hides rows the reviewer has to check. */}
            <MarkdownPreview markdown={content} />
            <div>
              <Badge tone={section.status === "APPROVED" ? "success" : "warning"}>
                {section.status === "APPROVED" ? "Approved content" : "Draft content · Review required"}
              </Badge>
            </div>
          </>
        ) : (
          <div className="flex flex-col gap-1">
            <p className="m-0 text-body-large text-fg-muted">
              No context available.
            </p>
            <p className="m-0 text-body-small text-fg-muted">
              Click Clarify to answer the agent&apos;s questions, or Regenerate to try again.
            </p>
          </div>
        )}
        {!isEditing && content.trim() && questions.length > 0 && (
          <p className="m-0 text-body-small text-fg-brand">
            The agent has questions for this section. Click Clarify to answer them.
          </p>
        )}
      </div>

      <RegenerateDialog
        open={isRegenerateOpen}
        sectionTitle={section.title}
        isSending={isRegenerateSending}
        error={regenerateError}
        onSubmit={(instruction) => void regenerateWithInstruction(instruction)}
        onClose={() => setIsRegenerateOpen(false)}
      />

      <ClarifyDialog
        open={isClarifyOpen}
        sectionTitle={section.title}
        questions={questions}
        missingReason={section.missingReason}
        isPreparing={isPreparing}
        isSending={isSending}
        error={dialogError ?? (section.lastError && !isPreparing ? section.lastError : null)}
        onGenerate={(answers) => void generateWithAnswers(answers)}
        onNewQuestions={() => void askForQuestions()}
        onClose={() => setIsClarifyOpen(false)}
      />
    </section>
  );
}
