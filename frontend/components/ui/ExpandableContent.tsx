"use client";

import { type ReactNode, useId, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

/** The standard height of a collapsed content block, in pixels. Shorter content shows in full. */
export const COLLAPSED_HEIGHT_PX = 384;

/** The largest height of expanded content. Anything taller scrolls inside this box. */
export const EXPANDED_MAX_HEIGHT_PX = 480;

interface ExpandableContentProps {
  children: ReactNode;
  collapsedHeight?: number;
  /** Maximum height once expanded; longer content scrolls inside it. */
  expandedMaxHeight?: number;
  className?: string;
}

/**
 * Keeps content to one common height. Content taller than that gets a Show more / Show less
 * toggle, and short content shows in full with no empty space. Each instance works on its own.
 */
export function ExpandableContent({
  children,
  collapsedHeight = COLLAPSED_HEIGHT_PX,
  expandedMaxHeight = EXPANDED_MAX_HEIGHT_PX,
  className,
}: ExpandableContentProps) {
  const innerRef = useRef<HTMLDivElement>(null);
  const contentId = useId();
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(false);

  // Measure the inner block, which is never clamped, so the check works while collapsed too.
  // The observer re-measures when the content changes, for example after a regenerate or a save.
  useLayoutEffect(() => {
    const inner = innerRef.current;
    if (!inner) return;
    const measure = () => setOverflows(inner.offsetHeight > collapsedHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(inner);
    return () => observer.disconnect();
  }, [collapsedHeight]);

  const clamped = overflows && !expanded;

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div
        id={contentId}
        className={cn("relative", expanded && overflows ? "overflow-y-auto" : "overflow-hidden")}
        style={
          clamped
            ? { maxHeight: collapsedHeight }
            : expanded && overflows
              ? { maxHeight: expandedMaxHeight }
              : undefined
        }
      >
        <div ref={innerRef}>{children}</div>
        {clamped ? (
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-linear-to-t from-page to-transparent" />
        ) : null}
      </div>
      {overflows ? (
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={contentId}
          onClick={() => setExpanded((open) => !open)}
          className="self-start rounded-control text-body-small font-semibold text-fg-brand hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-brand-strong"
        >
          {expanded ? "Show less" : "Show more"}
        </button>
      ) : null}
    </div>
  );
}
