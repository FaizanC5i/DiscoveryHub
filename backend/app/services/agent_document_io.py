"""
Input and output shared by the document agents (Solution Architecture, Data Model).

Input: `source_chunks`, a JSON array with one chunk per APPROVED discovery checkpoint that has a
non-empty approved answer. Unapproved proposals and empty answers are never included.

Output: the agent's document under its own key (solution_architecture_document,
data_model_document). The reply may nest it inside other JSON (message, response, output, ...),
or send it as plain text. extract_document searches for it the same way the reference
implementations do; each document type says what its text must look like (`is_document_text`).

Analogy: a translator at both ends of a phone call. Going out, it writes each approved answer on a
card with its checkpoint code. Coming back, it finds the document, however deeply it is wrapped,
and passes on only that text.
"""

import json
from collections.abc import Callable, Iterable
from typing import Any

SOURCE_FILE = "Approved Discovery Checkpoints"
INPUT_KEY = "source_chunks"

_MAX_DEPTH = 30
_MESSAGE_KEYS = ("message", "response", "output", "result", "data", "content", "answer", "text", "document", "body")


def build_source_chunks(project_name: str, answers: Iterable[dict]) -> list[dict]:
    """
    One chunk per approved answer. `answers` are the rows of the approved-answer query: code,
    name, pillar (the pillar's name), question and answer. Rows with an empty answer are skipped.
    """
    chunks: list[dict] = []
    for answer in answers:
        text = (answer.get("answer") or "").strip()
        if not text:
            continue
        code = str(answer["code"])
        name = str(answer.get("name") or "Unnamed checkpoint")
        pillar = str(answer.get("pillar") or "")
        question = str(answer.get("question") or "")
        chunks.append({
            "chunk_id": code,
            "source_file": SOURCE_FILE,
            "page_number": None,
            "section": f"{pillar} - {name}" if pillar else name,
            "text": (
                f"Project: {project_name}\n"
                f"Pillar: {pillar}\n"
                f"Checkpoint: {code} - {name}\n"
                f"Question: {question}\n"
                f"Approved Answer: {text}"
            ),
        })
    return chunks


def parse_json_text(value: Any) -> Any:
    """The value as JSON if it is, or as the first JSON object or array found inside the text."""
    if isinstance(value, (dict, list)) or not isinstance(value, str):
        return value

    value = value.strip()
    if not value:
        return None

    try:
        return json.loads(value)
    except json.JSONDecodeError:
        pass

    decoder = json.JSONDecoder()
    for index, char in enumerate(value):
        if char not in "{[":
            continue
        try:
            return decoder.raw_decode(value[index:])[0]
        except json.JSONDecodeError:
            continue
    return None


def extract_document(
    data: Any,
    output_key: str,
    is_document_text: Callable[[str], bool],
    depth: int = 0,
) -> str | None:
    """
    The document in an agent reply, or None when there is none.

    Search order: the output key, then the common message keys, then every other value. Plain text
    counts when `is_document_text` accepts it (Markdown for the Solution Architecture, a Mermaid ER
    diagram for the Data Model). A fragment of JSON inside plain text does not hide the text.
    """
    if depth > _MAX_DEPTH:
        return None

    parsed = parse_json_text(data)

    if isinstance(parsed, dict):
        result = parsed.get(output_key)
        if isinstance(result, str) and result.strip():
            return result.strip()
        if isinstance(result, (dict, list)):
            found = extract_document(result, output_key, is_document_text, depth + 1)
            if found:
                return found
        for key in _MESSAGE_KEYS:
            if key in parsed:
                found = extract_document(parsed[key], output_key, is_document_text, depth + 1)
                if found:
                    return found
        for value in parsed.values():
            if isinstance(value, (dict, list, str)):
                found = extract_document(value, output_key, is_document_text, depth + 1)
                if found:
                    return found
        return None

    if isinstance(parsed, list):
        for item in parsed:
            found = extract_document(item, output_key, is_document_text, depth + 1)
            if found:
                return found
        # Fall through: a JSON fragment inside the text may be a false match, so the text is
        # still checked below.

    if isinstance(data, str):
        candidate = data.strip()
        if candidate and is_document_text(candidate):
            return candidate

    return None
