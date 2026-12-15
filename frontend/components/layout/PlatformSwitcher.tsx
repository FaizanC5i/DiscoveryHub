"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { BUILD_PLATFORM_URL, ROUTES } from "@/lib/constants";
import { cn } from "@/lib/cn";

/** The application this header belongs to. */
const CURRENT_PLATFORM = "discovery" as const;

/**
 * Header control that shows the current platform and lists the others. Discovery Platform is this
 * app; Build Platform opens the Build app at BUILD_PLATFORM_URL.
 */
export function PlatformSwitcher() {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const currentLabel = CURRENT_PLATFORM === "discovery" ? "Discovery Platform" : "Build Platform";

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((value) => !value)}
        className="inline-flex h-10 items-center gap-2 rounded-control px-3 text-title-small font-semibold text-fg hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-border-brand-strong"
      >
        {currentLabel}
        <svg aria-hidden="true" viewBox="0 0 16 16" className={cn("size-4 transition-transform", open && "rotate-180")} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 6l4 4 4-4" />
        </svg>
      </button>

      {open ? (
        <div
          id={menuId}
          role="menu"
          aria-label="Switch application"
          className="absolute left-0 top-full z-40 mt-2 w-64 rounded-card border border-border-subtle bg-surface p-2 shadow-lg"
        >
          <p className="m-0 px-3 pb-2 pt-1 text-caption font-semibold uppercase tracking-[0.14em] text-fg-muted">
            Switch application
          </p>
          <Link
            role="menuitem"
            href={ROUTES.dashboard}
            onClick={() => setOpen(false)}
            aria-current={CURRENT_PLATFORM === "discovery" ? "page" : undefined}
            className={cn(
              "block rounded-control px-3 py-2.5 text-title-small font-semibold text-fg",
              CURRENT_PLATFORM === "discovery" ? "bg-surface-brand-subtle" : "hover:bg-surface-muted",
            )}
          >
            Discovery Platform
          </Link>
          {BUILD_PLATFORM_URL ? (
            <a
              role="menuitem"
              href={BUILD_PLATFORM_URL}
              onClick={() => setOpen(false)}
              className="block rounded-control px-3 py-2.5 text-title-small font-semibold text-fg hover:bg-surface-muted"
            >
              Build Platform
            </a>
          ) : (
            <span
              role="menuitem"
              aria-disabled="true"
              title="The Build platform address is not configured yet"
              className="block cursor-not-allowed rounded-control px-3 py-2.5 text-title-small font-semibold text-fg-muted"
            >
              Build Platform
            </span>
          )}
        </div>
      ) : null}
    </div>
  );
}
