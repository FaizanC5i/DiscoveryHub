"use client";

import { useState } from "react";
import { InfoIcon } from "@/components/icons";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { Modal } from "@/components/ui/Modal";
import { Textarea } from "@/components/ui/Textarea";
import type { ClarificationAnswer } from "../types/artifact-studio.types";

/** Shown in the "What is missing" box when the agent gave no reason. */
const fallbackMissing = (title: string) =>
  `The current ${title} draft is built on statements that no file or context confirms.`;

interface ClarifyDialogProps {
  open: boolean;
  sectionTitle: string;
  /** The agent's questions for this section (up to 3). Empty while they are being prepared. */
  questions: string[];
  /** Why the agent could not write the section, when it said so. */
  missingReason?: string;
  /** The agent is preparing the questions. */
  isPreparing: boolean;
  isSending: boolean;
  error: string | null;
  onGenerate: (answers: ClarificationAnswer[]) => void;
  /** Ask the agent for a fresh set of questions. */
  onNewQuestions: () => void;
  onClose: () => void;
}

/**
 * Clarify popup ("Help us get this section right"): the agent's questions for one section, an
 * answer box for each, and Submit & Regenerate, which sends the answers so the agent rewrites
 * the section with them. Shared by every artifact (BRD, PRD).
 */
export function ClarifyDialog({
  open,
  sectionTitle,
  questions,
  missingReason,
  isPreparing,
  isSending,
  error,
  onGenerate,
  onNewQuestions,
  onClose,
}: ClarifyDialogProps) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<string | null>(null);

  function generate() {
    const filled = questions
      .filter((q) => answers[q]?.trim())
      .map((q) => ({ question: q, answer: answers[q]!.trim() }));
    if (filled.length === 0) {
      setNotice("Answer at least one question first.");
      return;
    }
    setNotice(null);
    onGenerate(filled);
  }

  const message = notice ?? error;
  const hasAnswer = questions.some((q) => answers[q]?.trim());

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Help us get this section right"
      dismissible={!isSending && !isPreparing}
    >
      <div className="flex flex-col gap-5">
        <p className="eyebrow m-0">Clarify · {sectionTitle}</p>

        <Alert tone="warning">
          <div className="flex gap-3">
            <span className="mt-0.5 inline-flex shrink-0">
              <InfoIcon />
            </span>
            <div className="flex flex-col gap-1">
              <p className="m-0 font-semibold">What is missing</p>
              <p className="m-0">{missingReason || fallbackMissing(sectionTitle)}</p>
            </div>
          </div>
        </Alert>

        {questions.length === 0 ? (
          <p className="m-0 text-fg-muted">
            {isPreparing ? "The agent is preparing questions for this section…" : "No questions yet."}
          </p>
        ) : (
          <>
            <p className="m-0 text-body-large text-fg-muted">
              Answer what you can; unanswered questions are skipped. The section regenerates from your answers.
            </p>
            {questions.map((q) => (
              <FormField key={q} label={q}>
                {(controlProps) => (
                  <Textarea
                    {...controlProps}
                    value={answers[q] ?? ""}
                    onChange={(e) => setAnswers((current) => ({ ...current, [q]: e.target.value }))}
                    placeholder="Your answer…"
                    rows={4}
                    disabled={isSending}
                  />
                )}
              </FormField>
            ))}
          </>
        )}

        {message && <Alert>{message}</Alert>}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button
            variant="link"
            onClick={onNewQuestions}
            disabled={isPreparing || isSending}
          >
            Ask for new questions
          </Button>
          <div className="flex gap-3">
            <Button variant="subtle" onClick={onClose}>
              Cancel
            </Button>
            <Button
              onClick={generate}
              disabled={isSending || isPreparing || !hasAnswer}
              loading={isSending}
            >
              {isSending ? "Regenerating…" : "Submit & Regenerate"}
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
