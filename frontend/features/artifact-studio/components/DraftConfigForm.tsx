"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRightIcon } from "@/components/icons";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { generateArtifactDraft } from "../services/artifact-studio.service";
import type { ArtifactReadiness, ArtifactType } from "../types/artifact-studio.types";
import { GenerateConfirmDialog } from "./GenerateConfirmDialog";

interface DraftConfigFormProps {
  projectId: string;
  projectName: string;
  artifact: ArtifactType;
  audiences: string[];
  readiness: ArtifactReadiness;
}

/**
 * Step 3: title, audience and scope for the draft.
 * The parent gives this a `key` per artifact, so the title resets when the type changes.
 */
export function DraftConfigForm({ projectId, projectName, artifact, audiences, readiness }: DraftConfigFormProps) {
  const router = useRouter();
  const [title, setTitle] = useState(`${projectName}: ${artifact.name}`);
  const [audience, setAudience] = useState(audiences[0] ?? "");
  const [scope, setScope] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isFinalReady = readiness.verified === readiness.total;

  async function generate() {
    setIsGenerating(true);
    setError(null);
    try {
      await generateArtifactDraft(projectId, artifact.code, { title, audience, scope });
      setIsDialogOpen(false);
      setIsGenerating(false);
      router.push(`/projects/${projectId}/studio/${artifact.code.toLowerCase()}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not generate the draft.");
      setIsGenerating(false);
      setIsDialogOpen(false);
    }
  }

  // Discovery not complete: ask first. Complete: generate straight away.
  function handleGenerateClick() {
    if (isFinalReady) void generate();
    else setIsDialogOpen(true);
  }

  return (
    <Card aria-labelledby="configure-title" className="flex flex-col gap-4 p-5">
      <h2 id="configure-title" className="m-0 text-title-small font-semibold">
        3. Configure the draft
      </h2>

      <FormField label="Document title">
        {(controlProps) => (
          <Input {...controlProps} value={title} onChange={(e) => setTitle(e.target.value)} />
        )}
      </FormField>

      <FormField label="Audience">
        {(controlProps) => (
          <Select {...controlProps} value={audience} onChange={(e) => setAudience(e.target.value)}>
            {audiences.map((a) => (
              <option key={a} value={a}>{a}</option>
            ))}
          </Select>
        )}
      </FormField>

      <FormField
        label="Scope"
        labelAction={<Badge tone="neutral" className="uppercase">Optional</Badge>}
        hint="Source selection does not raise the coverage score."
      >
        {(controlProps) => (
          <Input
            {...controlProps}
            value={scope}
            onChange={(e) => setScope(e.target.value)}
            placeholder="For example, request intake and triage"
          />
        )}
      </FormField>

      <div>
        <Button onClick={handleGenerateClick} disabled={isGenerating} loading={isGenerating}>
          Generate {artifact.name}
          <ArrowRightIcon className="size-4" />
        </Button>
        {error && (
          <Alert className="mt-2">{error}</Alert>
        )}
      </div>

      <GenerateConfirmDialog
        open={isDialogOpen}
        projectId={projectId}
        artifactName={artifact.name}
        readiness={readiness}
        isGenerating={isGenerating}
        onConfirm={() => void generate()}
        onClose={() => setIsDialogOpen(false)}
      />
    </Card>
  );
}
