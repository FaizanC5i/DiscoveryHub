"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { InlineLoading } from "@/components/feedback/AgentActivity";

type MermaidApi = typeof import("mermaid").default;

let mermaidPromise: Promise<MermaidApi> | null = null;
let renderCount = 0;

/** Mermaid is large, so it loads the first time a diagram is shown. Strict security: no scripts or HTML labels. */
function loadMermaid(): Promise<MermaidApi> {
  mermaidPromise ??= import("mermaid").then((module) => {
    module.default.initialize({ startOnLoad: false, securityLevel: "strict", theme: "neutral" });
    return module.default;
  });
  return mermaidPromise;
}

type RenderState =
  | { status: "loading" }
  | { status: "ready"; svg: string }
  | { status: "error"; message: string };

/**
 * One Mermaid diagram. The diagram keeps its natural size: a wide architecture diagram scrolls
 * sideways rather than being squeezed. Invalid syntax shows a message and the source, and the
 * rest of the document is unaffected.
 */
export function MermaidDiagram({ code }: { code: string }) {
  const reactId = useId().replace(/[^a-zA-Z0-9]/g, "");
  const [state, setState] = useState<RenderState>({ status: "loading" });
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    renderCount += 1;
    const elementId = `mermaid-${reactId}-${renderCount}`;

    loadMermaid()
      .then((mermaid) => mermaid.render(elementId, code))
      .then(({ svg }) => {
        if (!cancelled) setState({ status: "ready", svg });
      })
      .catch((error: unknown) => {
        // Mermaid leaves its own error element in the page when a render fails. Remove it.
        document.getElementById(elementId)?.remove();
        if (cancelled) return;
        const detail = error instanceof Error ? error.message.split("\n")[0] : "";
        setState({ status: "error", message: detail || "The diagram syntax is not valid." });
      });

    return () => {
      cancelled = true;
    };
  }, [code, reactId]);

  // Mermaid scales its SVG to the container. Keep the diagram's own width and height instead,
  // so it stays readable and the wrapper scrolls when it is wider than the page.
  useLayoutEffect(() => {
    if (state.status !== "ready") return;
    const svg = containerRef.current?.querySelector("svg");
    if (!svg) return;
    const box = svg.viewBox.baseVal;
    if (box && box.width > 0 && box.height > 0) {
      svg.setAttribute("width", String(box.width));
      svg.setAttribute("height", String(box.height));
    }
    svg.style.maxWidth = "none";
  }, [state]);

  if (state.status === "error") {
    return (
      <div className="flex flex-col gap-2 rounded-control border border-border-subtle bg-surface-muted p-4">
        <p role="alert" className="m-0 text-body-small text-fg">
          This diagram could not be drawn: {state.message}
        </p>
        <pre className="m-0 overflow-x-auto text-body-small text-fg">
          <code className="font-mono">{code}</code>
        </pre>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-control border border-border-subtle bg-page p-4">
      {state.status === "loading" ? (
        <InlineLoading label="Drawing diagram…" />
      ) : (
        <div
          ref={containerRef}
          aria-label="Architecture diagram"
          role="img"
          // Mermaid's strict mode sanitises the SVG it creates, so this is its own generated markup.
          dangerouslySetInnerHTML={{ __html: state.svg }}
        />
      )}
    </div>
  );
}
