/**
 * Pillar discovery data access. Components never read data directly; they call these functions.
 *
 * BACKEND INTEGRATION: only the bodies of these functions change.
 * Use the shared API client (lib/api/client) like the other services. Keep the return types the same.
 */
import type { PillarId } from "@/features/discovery/types/discovery.types";
import { uploadSource } from "@/features/context/services/contextService";
import { validateUploadFile } from "@/features/context/utils/fileValidation";
import { placeholderDataDiscovery } from "../data/data-discovery-data";
import { placeholderUserDiscovery } from "../data/placeholder-data";
import { placeholderTechDiscovery } from "../data/tech-discovery-data";
import type { PhaseArtifact, PhaseId, PillarDiscovery, RelevantSource } from "../types/pillar-discovery.types";

/**
 * Checklist questions, design-thinking phases with their artifacts, and the
 * context-library sources linked to one pillar.
 * Backend: GET /api/projects/{projectId}/discovery/{pillarId}
 */
export async function getPillarDiscovery(projectId: string, pillarId: PillarId): Promise<PillarDiscovery> {
  // PLACEHOLDER: replace with the API call.
  void projectId;
  if (pillarId === "USER") return placeholderUserDiscovery;
  if (pillarId === "TECH") return placeholderTechDiscovery;
  if (pillarId === "DATA") return placeholderDataDiscovery;
  throw new Error("This discovery area is not available yet.");
}

/**
 * Upload a file for one phase artifact. The file goes through the Context Library upload, so the
 * server extracts and maps it exactly like a file added from the library. The artifact shows the
 * file as a pill and the library lists it.
 */
export async function uploadPhaseArtifact(
  projectId: string,
  pillarId: PillarId,
  phase: { id: PhaseId; name: string },
  artifact: PhaseArtifact,
  file: File,
  uploadedBy: string,
): Promise<{ artifact: PhaseArtifact; source: RelevantSource }> {
  const problem = validateUploadFile(file);
  if (problem) throw new Error(problem);

  const saved = await uploadSource(Number(projectId), file);
  const processing = saved.processing_status === "processing" || saved.mapping_pending;

  return {
    artifact: {
      ...artifact,
      status: "uploaded",
      file: { name: file.name, meta: processing ? "Processing" : "Uploaded" },
    },
    source: {
      id: String(saved.id),
      title: saved.title || file.name,
      pillars: [pillarId],
      phaseName: phase.name,
      status: processing ? "Processing" : "Uploaded",
      createdBy: uploadedBy,
    },
  };
}

/**
 * Add files to the context library from this page, linked to the pillar.
 * Backend: POST /api/projects/{projectId}/sources (multipart/form-data, field "files")
 */
export async function uploadPillarSources(
  projectId: string,
  pillarId: PillarId,
  files: File[],
  uploadedBy: string,
): Promise<RelevantSource[]> {
  // PLACEHOLDER: replace with the API call.
  void projectId;
  return files.map((file, i) => ({
    id: `new-${Date.now()}-${i}`,
    title: file.name,
    pillars: [pillarId],
    status: "Processing",
    createdBy: uploadedBy,
  }));
}