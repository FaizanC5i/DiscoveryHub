"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";

/** Interactive part of the style guide: the dialog and its states. */
export function ModalDemo() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>
        Open dialog
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title="Generate the BRD?">
        <p className="text-body-medium text-fg-secondary">
          This is the v2 glass-3 tier: the highest surface, used for overlays. The backdrop is
          the only second blur layer allowed.
        </p>
        <Input placeholder="Optional note for the run" aria-label="Optional note" />
        <div className="flex justify-end gap-2">
          <Button variant="subtle" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={() => setOpen(false)}>Generate</Button>
        </div>
      </Modal>
    </>
  );
}
