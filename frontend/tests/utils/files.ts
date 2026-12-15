import fs from "node:fs";
import path from "node:path";

/** Small, committed sample documents. Large or invalid files are generated in memory. */
export const TEST_DATA_DIR = path.resolve(__dirname, "..", "test-data");

export const SAMPLE_DOCUMENT_PATH = path.join(TEST_DATA_DIR, "project-notes.md");
export const SAMPLE_TRANSCRIPT_PATH = path.join(TEST_DATA_DIR, "meeting-transcript.txt");

/** Limits mirrored from the frontend (features/context/utils/fileValidation.ts and mom/types). */
export const DOCUMENT_MAX_BYTES = 20 * 1024 * 1024;
export const TRANSCRIPT_MAX_BYTES = 25 * 1024 * 1024;

/** Payload for Playwright's setInputFiles. Built in memory, so nothing is written to disk. */
export interface UploadPayload {
  name: string;
  mimeType: string;
  buffer: Buffer;
}

/** The committed sample document, as an in-memory payload (for mixing with other payloads in one upload). */
export function sampleDocumentPayload(): UploadPayload {
  return { name: "project-notes.md", mimeType: "text/markdown", buffer: fs.readFileSync(SAMPLE_DOCUMENT_PATH) };
}

export function unsupportedFile(name = "malware-sample.exe"): UploadPayload {
  return { name, mimeType: "application/octet-stream", buffer: Buffer.from("MZ not a document") };
}

export function emptyFile(name = "empty-notes.md"): UploadPayload {
  return { name, mimeType: "text/markdown", buffer: Buffer.alloc(0) };
}

export function oversizedDocument(): UploadPayload {
  return { name: "too-large.pdf", mimeType: "application/pdf", buffer: Buffer.alloc(DOCUMENT_MAX_BYTES + 1, "a") };
}

export function oversizedTranscript(): UploadPayload {
  return { name: "too-large-transcript.txt", mimeType: "text/plain", buffer: Buffer.alloc(TRANSCRIPT_MAX_BYTES + 1, "a") };
}
