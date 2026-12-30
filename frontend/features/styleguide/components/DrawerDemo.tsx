"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Drawer } from "@/components/ui/Drawer";
import { SegmentedControl } from "@/components/ui/SegmentedControl";

/** Interactive showcase for Drawer, SegmentedControl and ConfirmDialog. */
export function DrawerDemo() {
  const [mode, setMode] = useState<"glass" | "solid">("glass");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <div className="flex flex-wrap items-center gap-3">
      <SegmentedControl<"glass" | "solid">
        label="Surface mode"
        options={[
          { value: "glass", label: "Glass" },
          { value: "solid", label: "Solid" },
        ]}
        value={mode}
        onChange={setMode}
      />
      <Button variant="secondary" size="sm" onClick={() => setDrawerOpen(true)}>
        Open drawer
      </Button>
      <Button variant="outline" size="sm" onClick={() => setConfirmOpen(true)}>
        Open confirm dialog
      </Button>

      {drawerOpen ? (
        <Drawer label="Example drawer" onClose={() => setDrawerOpen(false)}>
          <div className="flex h-full flex-col gap-4 p-6">
            <h2 className="m-0 text-title-small font-semibold text-fg">Drawer</h2>
            <p className="m-0 text-body-medium text-fg-muted">
              Right-docked native dialog panel. Current surface mode: {mode}.
            </p>
            <div>
              <Button variant="subtle" onClick={() => setDrawerOpen(false)}>
                Close
              </Button>
            </div>
          </div>
        </Drawer>
      ) : null}

      <ConfirmDialog
        open={confirmOpen}
        title="Confirm this action?"
        description="This is the shared confirmation dialog built on Modal."
        confirmLabel="Confirm"
        onConfirm={() => setConfirmOpen(false)}
        onClose={() => setConfirmOpen(false)}
      />
    </div>
  );
}
