"""Placeholder for the first Solution Architecture migration name.

Revision ID: 031_sad_document
Revises: 030_prd_13_sections

Databases that ran this revision under its first name (before the documents moved to
031_project_documents) have it recorded in alembic_version. This file keeps that history valid. It
does nothing: the old table solution_architecture_documents is no longer used and can be dropped
by hand once project_documents is in place. Fresh databases get the same no-op step.
"""

from collections.abc import Sequence

revision: str = "031_sad_document"
down_revision: str | None = "030_prd_13_sections"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    pass


def downgrade() -> None:
    pass
