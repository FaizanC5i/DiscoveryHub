"use client";

import { useEffect, useId, useRef, type MouseEvent, type ReactNode, type SyntheticEvent } from "react";
import { CloseIcon } from "@/components/icons";
import { cn } from "@/lib/cn";

interface ModalProps {
  open: boolean;
  /** Called on Escape, the close button, or a backdrop click, unless dismissible is false. */
  onClose: () => void;
  title: string;
  /** Keeps the title as the dialog's accessible name but hides it visually. */
  hideTitle?: boolean;
  children: ReactNode;
  className?: string;
  /** Classes for the content wrapper inside the dialog, for example a fixed height with a scrolling body. */
  contentClassName?: string;
  /** Dialog background: the card surface (default) or the page background. */
  surface?: "default" | "page";
  /**
   * When false, Escape, the backdrop, and the close button are ignored.
   * Use this while work is running, such as an upload.
   */
  dismissible?: boolean;
}

/**
 * Dialog built on the browser's native <dialog> element.
 *
 * Analogy: a glass display case in front of the counter. The native dialog
 * blocks the page behind it and keeps focus inside. We decide when the case is
 * open and whether a visitor is allowed to close it.
 */
export function Modal({
  open,
  onClose,
  title,
  hideTitle = false,
  children,
  className,
  contentClassName,
  surface = "default",
  dismissible = true,
}: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  function requestClose() {
    if (dismissible) onClose();
  }

  // Escape fires "cancel" before the browser closes the dialog. Preventing it keeps the dialog open.
  function handleCancel(event: SyntheticEvent<HTMLDialogElement>) {
    if (!dismissible) event.preventDefault();
  }

  function handleBackdropClick(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === event.currentTarget) requestClose();
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={handleCancel}
      onClose={onClose}
      onClick={handleBackdropClick}
      className={cn(
        "m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-3xl overflow-y-auto rounded-modal border p-0 text-fg backdrop:bg-surface-overlay/60 backdrop:backdrop-blur-[2px]",
        surface === "page" ? "bg-page" : "glass-3",
        className,
      )}
    >
      {open ? (
        <div className={cn("motion-scale-in flex flex-col gap-8 p-6 sm:p-8", contentClassName)}>
          <div className="flex items-start justify-between gap-4">
            <h2 id={titleId} className={cn("text-title-medium font-semibold text-fg", hideTitle && "sr-only")}>
              {title}
            </h2>
            <button
              type="button"
              onClick={requestClose}
              disabled={!dismissible}
              aria-label="Close"
              className="ml-auto inline-flex size-9 shrink-0 items-center justify-center rounded-control text-icon hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-border-brand-strong disabled:pointer-events-none disabled:opacity-50 pointer-coarse:size-11"
            >
              <CloseIcon className="size-5" />
            </button>
          </div>
          {children}
        </div>
      ) : null}
    </dialog>
  );
}