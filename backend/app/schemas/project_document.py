"""Request shapes for the project documents. Responses are plain dicts built in the service."""

from pydantic import BaseModel, Field

MAX_DOCUMENT_CHARACTERS = 200_000


class SaveDocumentBody(BaseModel):
    content: str = Field(max_length=MAX_DOCUMENT_CHARACTERS)


class VersionBody(BaseModel):
    """The version the user is looking at. The server acts only if it is still the current one."""

    version: int = Field(ge=1)
