"""
Finds the useful object inside an agent reply, however many layers of wrapping it has.

Analogy: unwrapping a parcel inside several boxes. Each box may be a plain object, a string
holding JSON, or a markdown code fence. We open layers until we find the item we asked for,
and stop after a fixed number of layers so a malformed reply cannot loop forever.
"""

import ast
import json
import re
from collections.abc import Callable
from typing import Any

MAX_UNWRAP_DEPTH = 10
_APOSTROPHE_ESCAPE = re.compile(r"(?<!\\)\\'")
UNWRAP_KEYS = (
    "output",
    "result",
    "response",
    "final_response",
    "message",
    "checkpoint_mapping_output",
    "text",
    "content",
    "data",
)


_MESSAGE_CONTENT = re.compile(r"^content=('(?:[^'\\]|\\.)*'|\"(?:[^\"\\]|\\.)*\")", re.DOTALL)


def _unwrap_message_text(text: str) -> str:
    """
    A LangChain message reaches us as its Python repr: content='...' additional_kwargs={} ... The
    content is a Python string literal, so its escapes (\\n, \\', \\\\) must be decoded as Python
    does. Read as raw text, a \\n stays two characters and the Markdown shows a line of backslashes.
    Text that is not such a message is returned unchanged.
    """
    match = _MESSAGE_CONTENT.match(text)
    if match is None:
        return text
    try:
        return ast.literal_eval(match.group(1))
    except (ValueError, SyntaxError):
        return text


def _repair_json_text(text: str) -> str:
    """
    JSON has no \\' escape, but agents write it (Python-style, as in participant\\'s). Read it as a
    plain apostrophe, so the object still parses. A backslash that is itself escaped is left alone.
    """
    return _APOSTROPHE_ESCAPE.sub("'", text)


def find_json_objects(raw: Any, accepts: Callable[[dict], bool], depth: int = 0) -> list[dict]:
    """Every dict in the reply for which accepts(dict) is True, in the order they appear."""
    if depth > MAX_UNWRAP_DEPTH:
        return []

    found: list[dict] = []
    if isinstance(raw, dict):
        if accepts(raw):
            found.append(raw)
        for value in raw.values():
            found.extend(find_json_objects(value, accepts, depth + 1))
        return found

    if isinstance(raw, list):
        for value in raw:
            found.extend(find_json_objects(value, accepts, depth + 1))
        return found

    if isinstance(raw, str):
        text = _unwrap_message_text(raw.strip())
        text = re.sub(r"^```(?:json)?\s*", "", text, flags=re.IGNORECASE)
        text = re.sub(r"\s*```$", "", text)
        text = _repair_json_text(text)
        try:
            return find_json_objects(json.loads(text), accepts, depth + 1)
        except ValueError:
            pass
        decoder = json.JSONDecoder()
        index = text.find("{")
        while index != -1:
            try:
                obj, end = decoder.raw_decode(text[index:])
                found.extend(find_json_objects(obj, accepts, depth + 1))
                index = text.find("{", index + end)
            except ValueError:
                index = text.find("{", index + 1)
    return found


def find_json_object(raw: Any, accepts: Callable[[dict], bool], depth: int = 0) -> dict | None:
    """Return the first dict, anywhere in the reply, for which accepts(dict) is True."""
    if depth > MAX_UNWRAP_DEPTH:
        return None

    if isinstance(raw, dict):
        if accepts(raw):
            return raw
        for key in UNWRAP_KEYS:
            if key in raw:
                found = find_json_object(raw[key], accepts, depth + 1)
                if found is not None:
                    return found
        for value in raw.values():
            found = find_json_object(value, accepts, depth + 1)
            if found is not None:
                return found
        return None

    if isinstance(raw, list):
        for value in raw:
            found = find_json_object(value, accepts, depth + 1)
            if found is not None:
                return found
        return None

    if isinstance(raw, str):
        text = _unwrap_message_text(raw.strip())
        text = re.sub(r"^```(?:json)?\s*", "", text, flags=re.IGNORECASE)
        text = re.sub(r"\s*```$", "", text)
        text = _repair_json_text(text)
        try:
            return find_json_object(json.loads(text), accepts, depth + 1)
        except ValueError:
            pass
        # The text may hold JSON after some prose. Try each opening brace in turn.
        decoder = json.JSONDecoder()
        index = text.find("{")
        while index != -1:
            try:
                obj, _ = decoder.raw_decode(text[index:])
                found = find_json_object(obj, accepts, depth + 1)
                if found is not None:
                    return found
            except ValueError:
                pass
            index = text.find("{", index + 1)
    return None


# A whole reply that is only a template token, e.g. "<Markdown content>" copied from the agent's
# output format instead of real text. Stored as content, it would show as a finished section.
_TEMPLATE_PLACEHOLDER = re.compile(r"^<[^<>\n]{1,60}>$")


def is_template_placeholder(text: str) -> bool:
    """True when the text is just an unfilled template token such as <Markdown content>."""
    return bool(_TEMPLATE_PLACEHOLDER.match(text.strip()))
