"use client";

import { Button } from "./Button";
import { Modal } from "./Modal";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  isConfirming?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

/** A confirmation dialog built on Modal, for actions that need an explicit yes/no. */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  isConfirming = false,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  return (
    <Modal open={open} onClose={onClose} title={title} dismissible={!isConfirming} size="sm">
      <div className="flex flex-col gap-6">
        <p className="m-0 text-body-large text-fg-muted">{description}</p>
        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={onClose} disabled={isConfirming}>
            {cancelLabel}
          </Button>
          <Button onClick={onConfirm} loading={isConfirming}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
