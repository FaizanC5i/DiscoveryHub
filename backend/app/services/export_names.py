"""
File names for every download: "<Project name> - <Document name>[ v<version>].<ext>".

The version is added only for the BRD and PRD, which are versioned. Project names can hold characters
a file name cannot, so those are replaced. The Content-Disposition header carries an ASCII fallback
and the full UTF-8 name (RFC 5987), so a non-English project name still downloads under its own name.
"""

import re
import unicodedata
from urllib.parse import quote

_INVALID = re.compile(r'[\\/:*?"<>|\r\n\t]+')
_MAX_PROJECT_LENGTH = 120


def clean_project_name(name: str | None) -> str:
    text = _INVALID.sub(" ", name or "")
    text = re.sub(r"\s+", " ", text).strip(" .")[:_MAX_PROJECT_LENGTH].strip()
    return text or "Project"


def file_name(project_name: str | None, document: str, extension: str, version: int | None = None) -> str:
    label = document if version is None else f"{document} v{version}"
    return f"{clean_project_name(project_name)} - {label}.{extension}"


def content_disposition(name: str) -> str:
    folded = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode("ascii")
    ascii_name = folded.replace('"', "") or "download"
    return f"attachment; filename=\"{ascii_name}\"; filename*=UTF-8''{quote(name)}"
