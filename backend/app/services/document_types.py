"""
The documents the project workspace can generate. Each one is an agent that writes one document
from the approved discovery answers. Everything else (generation, editing, approval, the Context
Library, downloads) is shared, so a new document type is one entry here plus its settings.

Each entry says:
- where its agent is configured (name, login, timeout; empty login means the shared AGENT5I_* login),
- the key its reply uses (output_key),
- what its text must look like (is_document_text), and whether a reply is usable (problem).

Analogy: a menu card. The kitchen (the shared service) is the same for every dish; the card says
which recipe, which ingredients to check, and what a finished plate must look like.
"""

import re
from collections.abc import Callable
from dataclasses import dataclass

from app.core.config import Settings

_MARKDOWN_MARKERS = ("# ", "## ", "### ", "**", "|", "- ", "1. ")
_ER_DIAGRAM = re.compile(r"\berDiagram\b", re.IGNORECASE)


@dataclass(frozen=True)
class AgentCallSettings:
    name: str
    username: str
    password: str
    timeout_seconds: int


@dataclass(frozen=True)
class DocumentType:
    code: str  # stored in project_documents.document_type
    slug: str  # the URL part: /projects/{id}/{slug}
    title: str  # shown to the user
    file_stem: str  # the Context Library file name starts with this
    output_key: str  # the key the agent's reply uses
    is_document_text: Callable[[str], bool]  # does plain text look like this document?
    problem: Callable[[str], str | None]  # None when usable; otherwise why it is not
    agent: Callable[[Settings], AgentCallSettings]


def looks_like_markdown(text: str) -> bool:
    return any(marker in text for marker in _MARKDOWN_MARKERS)


def has_er_diagram(text: str) -> bool:
    return bool(_ER_DIAGRAM.search(text))


def _er_problem(text: str) -> str | None:
    if has_er_diagram(text):
        return None
    return "The agent's reply does not contain a Mermaid ER diagram. Please retry."


SOLUTION_ARCHITECTURE = DocumentType(
    code="SOLUTION_ARCHITECTURE",
    slug="solution-architecture",
    title="Solution Architecture Document",
    file_stem="Solution Architecture Document",
    output_key="solution_architecture_document",
    is_document_text=looks_like_markdown,
    problem=lambda text: None,
    agent=lambda s: AgentCallSettings(
        name=s.sad_agent_name,
        username=s.sad_agent5i_username or s.agent5i_username,
        password=s.sad_agent5i_password or s.agent5i_password,
        timeout_seconds=s.sad_timeout_seconds,
    ),
)

DATA_MODEL = DocumentType(
    code="DATA_MODEL",
    slug="data-model",
    title="Data Model / ER Diagram",
    file_stem="Data Model ER Diagram",
    output_key="data_model_document",
    is_document_text=has_er_diagram,
    problem=_er_problem,
    agent=lambda s: AgentCallSettings(
        name=s.data_model_agent_name,
        username=s.data_model_agent5i_username or s.agent5i_username,
        password=s.data_model_agent5i_password or s.agent5i_password,
        timeout_seconds=s.data_model_timeout_seconds,
    ),
)

DOCUMENT_TYPES: dict[str, DocumentType] = {d.slug: d for d in (SOLUTION_ARCHITECTURE, DATA_MODEL)}


def by_slug(slug: str) -> DocumentType | None:
    return DOCUMENT_TYPES.get(slug)
'''Meow'''