# Project documents: Solution Architecture and Data Model generation

Two documents are generated the same way, each by one Agent5i agent from the project's approved
discovery answers:

| Document | Opened from | Route | Agent setting | Output key |
|---|---|---|---|---|
| Solution Architecture Document | Tech Discovery → Create | `/projects/[id]/solution-architecture` | `SAD_*` | `solution_architecture_document` |
| Data Model / ER Diagram | Data Discovery → Create | `/projects/[id]/data-model` | `DATA_MODEL_*` | `data_model_document` |

Each is one Markdown document. The Data Model must contain a Mermaid `erDiagram`; a reply without one
is refused with "The agent's reply does not contain a Mermaid ER diagram. Please retry."

## Setup

1. `alembic upgrade head` (migration `031_project_documents`): adds one table, `project_documents`,
   one row per project and document type. The Context Library tables are unchanged.
2. Optional `.env` settings (the defaults work):
   - `SAD_AGENT_NAME` (default "Solution Architecture Agent"), `SAD_AGENT5I_USERNAME` /
     `SAD_AGENT5I_PASSWORD` (empty means use the `AGENT5I_*` login), `SAD_TIMEOUT_SECONDS=300`
   - `DATA_MODEL_AGENT_NAME` (default "Data Model Agent"), `DATA_MODEL_AGENT5I_USERNAME` /
     `DATA_MODEL_AGENT5I_PASSWORD` (empty means use the `AGENT5I_*` login),
     `DATA_MODEL_TIMEOUT_SECONDS=300`
   The webhook is the same `AGENT5I_WEBHOOK_URL`. Credentials stay in the backend.

## Input and output

- Input: `source_chunks`, a JSON array with one chunk per **APPROVED** discovery checkpoint that has
  a non-empty answer, from every pillar. Each chunk has `chunk_id`, `source_file`, `page_number`,
  `section` and `text` (project, pillar, checkpoint code and name, question, approved answer).
  Proposals and empty answers are never sent. With none approved, nothing is generated and the
  workspace says so. Both documents use the same input.
- Output: the text under the document's output key, Markdown. It is found however the reply nests
  it, or when the reply is plain text (`backend/app/services/agent_document_io.py`).

## Backend layout

- `app/services/document_types.py`: the registry. One entry per document: slug, output key, agent
  settings, and the check its text must pass. Adding a document is one entry here plus its settings.
- `app/services/project_document_service.py`: the rules (generation, save, approve, Context Library,
  downloads, stale-run detection).
- `app/services/agent_document_io.py`: input chunks and reply extraction.
- `app/services/agent_client.py`: `call_document_agent`, which sends the request and writes the
  logs.
- `app/services/document_export.py`: Markdown, Word (with the C5i logo) and PDF downloads.
- `app/api/routes/project_documents.py`: `/api/projects/{id}/documents/{slug}`.
- `app/db/models.py`: `ProjectDocument`.

## API

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/projects/{id}/documents/{slug}` | The document's state. |
| POST | `/api/projects/{id}/documents/{slug}/generate` | Generate (202). With text already stored, this is the Refresh: it rebuilds the text from the latest approved answers, replacing the current text (approval is cleared; the Context Library copy stays until added again). A failed refresh keeps the old text. |
| PUT | `/api/projects/{id}/documents/{slug}` | Save the edited Markdown. |
| POST | `/api/projects/{id}/documents/{slug}/approve` | Approve a version (`version` must match). |
| POST | `/api/projects/{id}/documents/{slug}/add-to-context-library` | Add an approved version (`version` must match). |
| GET | `/api/projects/{id}/documents/{slug}/export?format=md\|docx\|pdf` | Download the saved text. |

`slug` is `solution-architecture` or `data-model`; any other slug returns 404 `DOCUMENT_TYPE_NOT_FOUND`.

## Lifecycle

| Status shown | Meaning |
|---|---|
| Not Started | No document yet. Opening the workspace starts generation once, if approved answers exist. |
| Generating | A run is in progress. The page checks every 5 seconds. A run older than the timeout plus 5 minutes counts as failed. |
| Generated | The agent's text, not yet saved or approved by the user. |
| Draft | Edited and saved. Any saved change returns to Draft and clears the approval. |
| Approved | The user approved this exact version. |
| Added to Context Library | The approved version is in the library. |
| Generation Failed | The run failed. Retry Generation starts it again. |

## Workspace layout

The document is the main column, with the C5i logo and title as in the BRD. Status, actions
(Save, Approve, Add to Context Library, preview/edit) and downloads (Word, PDF, Markdown) sit in a
side panel. Downloads are the saved text, so they wait for unsaved edits to be saved.

## Context Library

"Add to Context Library" uses the existing upload pipeline (`context_service.upload_source`): the
text is saved as `<Document name> v<n>.md` ("Solution Architecture Document v<n>.md" or
"Data Model ER Diagram v<n>.md"), extracted, chunked, and queued for mapping like any upload
(`queue_source_mapping`). An older copy is removed from the library when a newer approved version is
added, so the library holds one copy per document.

Only the approved, saved version can be added. The server checks the version, so an edit made after
the page was opened is refused rather than added.

## Files

- Frontend: `features/project-documents/` (config, service, hook, components, status rules),
  `app/.../solution-architecture/page.tsx`, `app/.../data-model/page.tsx`,
  `components/markdown/MermaidDiagram.tsx` (diagrams, used by `MarkdownPreview`).
- Agent request and reply logs: `backend/logs/solution_architecture_inputs/`,
  `solution_architecture_replies/`, `data_model_inputs/` and `data_model_replies/` (git-ignored, they
  contain client text).
