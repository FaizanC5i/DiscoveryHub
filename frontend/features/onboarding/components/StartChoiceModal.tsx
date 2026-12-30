"use client";

import { Modal } from "@/components/ui/Modal";

interface StartChoiceModalProps {
  open: boolean;
  /** Discover: the user goes to the dashboard. */
  onDiscover: () => void;
  /** Close (×, Escape, backdrop). The user stays on the sign-in page. */
  onClose: () => void;
}

/**
 * "Where would you like to start?" shown on the sign-in page after a successful sign-in.
 * Discover goes to the dashboard. Build is shown for the choice, but it does not navigate anywhere yet.
 */
export function StartChoiceModal({ open, onDiscover, onClose }: StartChoiceModalProps) {
  return (
    <Modal open={open} onClose={onClose} title="Where would you like to start?" hideTitle>
      <div className="flex flex-col gap-6">
        {/* Pulled up beside the close button, so the eyebrow and heading sit at the top as in the design. */}
        <div className="-mt-14 flex flex-col gap-2 pr-12">
          <p className="m-0 text-caption font-semibold uppercase tracking-[0.18em] text-fg-muted">Sign in successful</p>
          <p
            aria-hidden="true"
            className="m-0 text-(length:--font-size-heading-4) leading-(--line-height-heading-4) font-normal tracking-tight text-fg"
          >
            Where would you like to start?
          </p>
          <p className="m-0 text-body-medium text-fg-muted">
            Your credentials give you secure access to both AI workspaces.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <button
            type="button"
            onClick={onDiscover}
            className="group flex flex-col gap-4 rounded-card border border-border-subtle bg-surface p-5 text-left transition-colors hover:border-border-brand-strong focus-visible:outline-2 focus-visible:outline-border-brand-strong"
          >
            <span className="flex items-center justify-between">
              <span className="inline-flex size-11 items-center justify-center rounded-card bg-surface-brand-subtle text-accent">
                <SparkleIcon />
              </span>
              <ArrowIcon className="text-accent transition-transform group-hover:translate-x-1" />
            </span>
            <span className="flex flex-col gap-1.5">
              <span className="text-caption font-semibold uppercase tracking-[0.14em] text-fg-muted">Project intelligence</span>
              <span className="text-title-small font-semibold text-fg">Discover</span>
              <span className="text-body-small text-fg-muted">Shape project context into validated requirements and essential artefacts.</span>
            </span>
          </button>

          <div className="flex flex-col gap-4 rounded-card border border-border-subtle bg-surface p-5">
            <span className="flex items-center justify-between">
              <span className="inline-flex size-11 items-center justify-center rounded-card bg-surface-muted text-accent">
                <CodeIcon />
              </span>
              <ArrowIcon className="text-accent" />
            </span>
            <span className="flex flex-col gap-1.5">
              <span className="text-caption font-semibold uppercase tracking-[0.14em] text-fg-muted">AI-driven delivery</span>
              <span className="text-title-small font-semibold text-fg">Build</span>
              <span className="text-body-small text-fg-muted">Turn approved requirements into planned, reviewed, and built applications.</span>
            </span>
          </div>
        </div>

        <p className="m-0 text-center text-caption text-fg-muted">You can switch platforms later without signing in again.</p>
      </div>
    </Modal>
  );
}

function ArrowIcon({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={`size-5 shrink-0 ${className ?? ""}`} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

function SparkleIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="currentColor">
      <path d="M11 3l1.9 5.1L18 10l-5.1 1.9L11 17l-1.9-5.1L4 10l5.1-1.9L11 3zM18 14l.9 2.1L21 17l-2.1.9L18 20l-.9-2.1L15 17l2.1-.9L18 14z" />
    </svg>
  );
}

function CodeIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16" />
    </svg>
  );
}
