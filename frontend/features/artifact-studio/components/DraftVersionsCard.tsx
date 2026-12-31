import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import type { DraftVersion } from "../types/artifact-studio.types";

interface DraftVersionsCardProps {
  versions: DraftVersion[];
  isSaving: boolean;
  onSaveVersion: () => void;
}

/** Small card: current version, history link, Save new version. */
export function DraftVersionsCard({ versions, isSaving, onSaveVersion }: DraftVersionsCardProps) {
  const current = versions.find((v) => v.isCurrent) ?? versions[versions.length - 1];

  return (
    <Card aria-labelledby="versions-title" className="flex flex-col gap-3 p-5">
      <h2 id="versions-title" className="eyebrow m-0">
        Versions
      </h2>
      <p className="m-0 text-body-small">
        {current ? `v${current.number} · Current · ${current.label}` : "No versions yet"}{" "}
        {/* PLACEHOLDER: version history has no design yet. */}
        <Button variant="link" className="text-body-small">
          View history
        </Button>
      </p>
      <div>
        <Button variant="subtle" onClick={onSaveVersion} disabled={isSaving} loading={isSaving}>
          {isSaving ? "Saving…" : "Save new version"}
        </Button>
      </div>
    </Card>
  );
}
