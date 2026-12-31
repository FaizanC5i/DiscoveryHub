import Link from "next/link";
import { ArrowRightIcon, DownloadIcon } from "@/components/icons";
import { Badge } from "@/components/ui/Badge";
import { Button, buttonStyles } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import type { ArtifactType, AvailableArtifact } from "../types/artifact-studio.types";

interface AvailableArtifactsProps {
  projectId: string;
  artifacts: AvailableArtifact[];
  types: ArtifactType[];
}

/** Top card: artifacts already generated, with Download (ready) or Open (draft). */
export function AvailableArtifacts({ projectId, artifacts, types }: AvailableArtifactsProps) {
  return (
    <Card aria-labelledby="available-artifacts-title" className="p-5">
      <h2 id="available-artifacts-title" className="m-0 mb-4 text-body-large font-semibold">
        Available artifacts
      </h2>

      <ul className="m-0 grid list-none grid-cols-1 gap-3 p-0 md:grid-cols-3">
        {artifacts.map((artifact) => {
          const type = types.find((t) => t.code === artifact.code);
          if (!type) return null;
          const isDraft = artifact.status === "draft";

          return (
            <li
              key={artifact.code}
              className="flex items-center justify-between gap-3 rounded-control border border-border-disabled bg-surface-brand-subtle/40 p-3"
            >
              <div className="min-w-0">
                <p className="m-0 flex items-center gap-2 text-body-medium font-semibold">
                  {type.name}
                  {isDraft && <Badge tone="brand">Draft</Badge>}
                </p>
                <p className="m-0 text-caption text-fg-muted">{type.description}</p>
              </div>

              {isDraft ? (
                <Link
                  href={`/projects/${projectId}/studio/${artifact.code.toLowerCase()}`}
                  className={buttonStyles({ variant: "secondary", size: "sm" })}
                >
                  Open
                  <ArrowRightIcon />
                </Link>
              ) : (
                // PLACEHOLDER: download needs the export API.
                <Button variant="secondary" size="sm">
                  <DownloadIcon />
                  Download
                </Button>
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
