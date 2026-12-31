"use client";

import { useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { Modal } from "@/components/ui/Modal";
import { Textarea } from "@/components/ui/Textarea";

/**
 * The question the user's instruction is filed under. The agent reads it as a clarification,
 * next to the current section text, so the question must say what the answer is for.
 */
export const REQUESTED_CHANGE_QUESTION = "What should change in this section, or what additional information is being given?";

interface RegenerateDialogProps {
  open: boolean;
  sectionTitle: string;
  isSending: boolean;
  error: string | null;
  /** Called with the user's instruction. The dialog stays open until the parent closes it. */
  onSubmit: (instruction: string) => void;
  onClose: () => void;
}

/**
 * Regenerate popup: asks what must change or what new information is being given, then the
 * section is rewritten from that text and its current content.
 */
export function RegenerateDialog({ open, sectionTitle, isSending, error, onSubmit, onClose }: RegenerateDialogProps) {
  const [instruction, setInstruction] = useState("");

  // Every way of closing (Cancel, Escape, backdrop) clears the prompt, so an old instruction is never sent by accident.
  function handleClose() {
    setInstruction("");
    onClose();
  }

  const trimmed = instruction.trim();

  return (
    <Modal open={open} onClose={handleClose} title="What should change?" dismissible={!isSending}>
      <form
        className="flex flex-col gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          if (trimmed && !isSending) onSubmit(trimmed);
        }}
      >
        <p className="eyebrow m-0">Regenerate · {sectionTitle}</p>

        <p className="m-0 text-body-large text-fg-muted">
          Describe what to change, or the new information to add. The agent rewrites this section from your
          note and the current text.
        </p>

        <FormField label="What additional information are you giving, or what exactly do you need to change?">
          {(controlProps) => (
            <Textarea
              {...controlProps}
              value={instruction}
              onChange={(event) => setInstruction(event.target.value)}
              placeholder="For example: add the two new reporting regions, and drop the manual approval step."
              rows={6}
              disabled={isSending}
              autoFocus
            />
          )}
        </FormField>

        {error && <Alert>{error}</Alert>}

        <div className="flex justify-end gap-3">
          <Button variant="subtle" onClick={handleClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSending || !trimmed} loading={isSending}>
            {isSending ? "Regenerating…" : "Regenerate"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
