"use client";

import { useEffect, useRef, type MouseEvent, type ReactNode, type SyntheticEvent } from "react";
import { cn } from "@/lib/cn";

interface DrawerProps {
  /** Accessible name of the drawer. */
  label: string;
  /** Called on Escape, or a backdrop click, unless dismissible is false. */
  onClose: () => void;
  /** When false, Escape and the backdrop are ignored (for example while a request is running). */
  dismissible?: boolean;
  /** Dims the page behind the drawer (default). Off when another dialog should stay visible beside it. */
  dim?: boolean;
  /** Width of the drawer: "sm" 420px, "md" 520px (default), "lg" 680px. */
  size?: "sm" | "md" | "lg";
  className?: string;
  children: ReactNode;
}

const sizeClasses: Record<NonNullable<DrawerProps["size"]>, string> = {
  sm: "max-w-[420px]",
  md: "max-w-[520px]",
  lg: "max-w-[680px]",
};

/**
 * A panel docked to the right edge of the window, opened as a native modal <dialog>.
 *
 * Why a native dialog: a dialog opened with showModal() lives in the browser's top layer, so a drawer
 * opened from inside another dialog (such as the Discovery checklists) still covers the whole window.
 * A plain fixed element would be positioned against that outer dialog instead.
 *
 * Mount it to open it, unmount it to close it.
 */
export function Drawer({ label, onClose, dismissible = true, dim = true, size = "md", className, children }: DrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);

  // Escape fires "cancel" first. Preventing it keeps the drawer open while it is not dismissible.
  function handleCancel(event: SyntheticEvent<HTMLDialogElement>) {
    event.preventDefault();
    if (dismissible) onClose();
  }

  function handleBackdropClick(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === event.currentTarget && dismissible) onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      aria-label={label}
      onCancel={handleCancel}
      onClick={handleBackdropClick}
      className={cn(
        "motion-slide-in m-0 ml-auto h-dvh max-h-dvh w-full overflow-hidden border-l border-border-subtle bg-surface p-0 text-fg shadow-[var(--elevation-3)]",
        sizeClasses[size],
        dim ? "backdrop:bg-surface-overlay/60 backdrop:backdrop-blur-[2px]" : "backdrop:bg-transparent",
        className,
      )}
    >
      {children}
    </dialog>
  );
}
