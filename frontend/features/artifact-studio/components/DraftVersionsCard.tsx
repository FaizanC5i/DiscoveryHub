"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import type { ArtifactCode, DraftVersion } from "../types/artifact-studio.types";
import { VersionHistoryDialog } from "./VersionHistoryDialog";

interface DraftVersionsCardProps {
  projectId: string;
  code: ArtifactCode;
  artifactName: string;
  versions: DraftVersion[];
  isSaving: boolean;
  onSaveVersion: () => void;
}

/** Small card: current version, the version history, Save new version. */
export function DraftVersionsCard({
  projectId,
  code,
  artifactName,
  versions,
  isSaving,
  onSaveVersion,
}: DraftVersionsCardProps) {
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const current = versions.find((v) => v.isCurrent) ?? versions[versions.length - 1];

  return (
    <Card aria-labelledby="versions-title" className="flex flex-col gap-3 p-5">
      <h2 id="versions-title" className="eyebrow m-0">
        Versions
      </h2>
      <p className="m-0 text-body-small">
        {current ? `v${current.number} · Current · ${current.label}` : "No versions yet"}{" "}
        <Button variant="link" className="text-body-small" onClick={() => setIsHistoryOpen(true)}>
          View history
        </Button>
      </p>
      <div>
        <Button variant="subtle" onClick={onSaveVersion} disabled={isSaving} loading={isSaving}>
          {isSaving ? "Saving…" : "Save new version"}
        </Button>
      </div>

      {isHistoryOpen ? (
        <VersionHistoryDialog
          projectId={projectId}
          code={code}
          artifactName={artifactName}
          versions={versions}
          onClose={() => setIsHistoryOpen(false)}
        />
      ) : null}
    </Card>
  );
}
