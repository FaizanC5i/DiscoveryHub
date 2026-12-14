/**
 * Project document data access (Solution Architecture, Data Model). Components never call the API
 * directly. Backend: backend/app/api/routes/project_documents.py
 */
import { API_BASE_URL, ApiError, apiRequest } from "@/lib/api/client";
import type { DocumentFormat, ProjectDocument } from "../types/project-document.types";

const documentPath = (projectId: string, slug: string) =>
  `/api/projects/${encodeURIComponent(projectId)}/documents/${encodeURIComponent(slug)}`;

/** The document's state. GET /api/projects/{projectId}/documents/{slug} */
export function getProjectDocument(projectId: string, slug: string): Promise<ProjectDocument> {
  return apiRequest<ProjectDocument>(documentPath(projectId, slug));
}

/** Every document of the project, one entry per document type (each has its slug as documentType). */
export function listProjectDocuments(projectId: string): Promise<ProjectDocument[]> {
  return apiRequest<ProjectDocument[]>(`/api/projects/${encodeURIComponent(projectId)}/documents`);
}

/** Start generation in the background (202). Refused while a run is going or when the document exists. */
export function generateProjectDocument(projectId: string, slug: string): Promise<ProjectDocument> {
  return apiRequest<ProjectDocument>(`${documentPath(projectId, slug)}/generate`, { method: "POST" });
}

/** Save the edited Markdown. Saving unchanged text changes nothing. */
export function saveProjectDocument(projectId: string, slug: string, content: string): Promise<ProjectDocument> {
  return apiRequest<ProjectDocument>(documentPath(projectId, slug), {
    method: "PUT",
    body: JSON.stringify({ content }),
  });
}

/** Approve the version the user is looking at. */
export function approveProjectDocument(projectId: string, slug: string, version: number): Promise<ProjectDocument> {
  return apiRequest<ProjectDocument>(`${documentPath(projectId, slug)}/approve`, {
    method: "POST",
    body: JSON.stringify({ version }),
  });
}

/** Add the approved version to the project's Context Library (the normal upload and chunking pipeline). */
export function addProjectDocumentToContextLibrary(
  projectId: string,
  slug: string,
  version: number,
): Promise<ProjectDocument> {
  return apiRequest<ProjectDocument>(`${documentPath(projectId, slug)}/add-to-context-library`, {
    method: "POST",
    body: JSON.stringify({ version }),
  });
}

/** The saved document as a file. A file, not JSON, so this uses fetch directly with the session cookies. */
export async function exportProjectDocument(
  projectId: string,
  slug: string,
  format: DocumentFormat,
): Promise<{ fileName: string; blob: Blob }> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${documentPath(projectId, slug)}/export?format=${format}`, {
      credentials: "include",
    });
  } catch {
    throw new ApiError("Cannot reach the server. Please try again.", 0, "NETWORK_ERROR");
  }
  if (!response.ok) {
    let message = "Could not download the document.";
    let code = "EXPORT_FAILED";
    try {
      const body = await response.json();
      message = body?.detail?.message ?? message;
      code = body?.detail?.code ?? code;
    } catch {
      // Not JSON: keep the generic message.
    }
    throw new ApiError(message, response.status, code);
  }
  const disposition = response.headers.get("Content-Disposition") ?? "";
  const fileName = /filename="([^"]+)"/.exec(disposition)?.[1] ?? `${slug}.${format}`;
  return { fileName, blob: await response.blob() };
}
