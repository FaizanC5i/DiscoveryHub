"use client";

import { useEffect, useState } from "react";
import { InlineLoading } from "@/components/feedback/AgentActivity";
import { Badge } from "@/components/ui/Badge";
import { ExpandableContent } from "@/components/ui/ExpandableContent";
import { type DiscoveryPillarKey, getCheckpointEvidence } from "../services/userDiscoveryService";
import type { CheckpointEvidence, EvidenceChunk } from "../types/userDiscovery";

/** Chunk text is shorter than a section, so each chunk gets its own smaller collapsed height. */
const CHUNK_COLLAPSED_PX = 160;

interface CheckpointEvidenceSectionProps {
  projectId: number;
  checkpointId: number;
  pillar: DiscoveryPillarKey;
  /** Changes when the proposal or the approved answer changes, so the evidence reloads. */
  refreshKey: string;
}

interface SourceGroup {
  sourceId: number;
  title: string;
  items: EvidenceChunk[];
}

function groupBySource(items: EvidenceChunk[]): SourceGroup[] {
  const groups: SourceGroup[] = [];
  for (const item of items) {
    const last = groups[groups.length - 1];
    if (last && last.sourceId === item.source_id) {
      last.items.push(item);
    } else {
      groups.push({ sourceId: item.source_id, title: item.source_title, items: [item] });
    }
  }
  return groups;
}

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

/** Every chunk the agent mapped to this checkpoint, grouped by source, with its text. */
export function CheckpointEvidenceSection({ projectId, checkpointId, pillar, refreshKey }: CheckpointEvidenceSectionProps) {
  const [data, setData] = useState<CheckpointEvidence | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getCheckpointEvidence(projectId, checkpointId, pillar)
      .then((next) => {
        if (!active) return;
        setData(next);
        setError(null);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Could not load the evidence.");
      });
    return () => {
      active = false;
    };
  }, [projectId, checkpointId, pillar, refreshKey]);

  const groups = data ? groupBySource(data.items) : [];

  return (
    <section className="flex flex-col gap-4 border-t border-border-subtle pt-6" aria-labelledby="checkpoint-evidence-title">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h3 id="checkpoint-evidence-title" className="text-body-medium font-semibold text-fg">
          Evidence
        </h3>
        {data && data.total_chunks > 0 ? (
          <span className="text-caption text-fg-muted">
            {`${plural(data.total_chunks, "chunk", "chunks")} from ${plural(data.total_sources, "source", "sources")}`}
          </span>
        ) : null}
      </div>

      {error ? (
        <p role="alert" className="text-caption text-error">
          {error}
        </p>
      ) : null}
      {!data && !error ? <InlineLoading label="Loading evidence…" /> : null}
      {data && data.total_chunks === 0 ? (
        <p className="text-body-small text-fg-muted">No evidence has been mapped to this question yet.</p>
      ) : null}

      {groups.map((group) => (
        <div key={group.sourceId} className="flex flex-col gap-3">
          <p className="text-body-small font-semibold text-fg">
            {group.title}
            <span className="ml-2 text-caption font-normal text-fg-muted">{plural(group.items.length, "chunk", "chunks")}</span>
          </p>
          {group.items.map((item) => (
            <EvidenceItem key={item.chunk_id} item={item} />
          ))}
        </div>
      ))}
    </section>
  );
}

function EvidenceItem({ item }: { item: EvidenceChunk }) {
  return (
    <article className="flex flex-col gap-2 rounded-card border border-border-subtle bg-page p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-caption font-semibold text-fg-muted">
          {item.page_number ? `Page ${item.page_number}` : "No page"}
        </span>
        {item.cited_by.includes("approved") ? <Badge tone="success">In approved answer</Badge> : null}
        {item.cited_by.includes("proposal") ? <Badge tone="brand">In proposed answer</Badge> : null}
      </div>
      {item.reasons.length > 0 ? (
        <ul className="list-disc pl-5 text-caption text-fg-secondary">
          {item.reasons.map((reason) => (
            <li key={reason}>{reason}</li>
          ))}
        </ul>
      ) : null}
      <ExpandableContent collapsedHeight={CHUNK_COLLAPSED_PX}>
        <p className="whitespace-pre-line text-body-small text-fg">{item.chunk_text}</p>
      </ExpandableContent>
    </article>
  );
}
