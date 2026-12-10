"""Project documents: one row per project and document type (Solution Architecture, Data Model).

Revision ID: 031_project_documents
Revises: 031_sad_document

The Solution Architecture and Data Model agents each write one Markdown document, not sections, so
they do not fit the BRD/PRD section tables. This table holds them: the text, a version that changes
with every edit, the status (GENERATING, GENERATED, DRAFT, APPROVED, GENERATION_FAILED), and the
Context Library source each was added as. The Context Library itself is unchanged: the documents are
stored there through the normal upload pipeline.

The revision id is kept short: alembic_version.version_num holds 32 characters.
Downgrade drops the table.
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import mssql

revision: str = "031_project_documents"
down_revision: str | None = "031_sad_document"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "project_documents",
        sa.Column("id", sa.BigInteger(), sa.Identity(start=1, increment=1), nullable=False),
        sa.Column("project_id", sa.BigInteger(), nullable=False),
        sa.Column("document_type", sa.NVARCHAR(40), nullable=False),
        sa.Column("status", sa.NVARCHAR(30), nullable=False),
        sa.Column("version", sa.Integer(), server_default=sa.text("0"), nullable=False),
        sa.Column("content_md", sa.NVARCHAR(length="max"), nullable=True),
        sa.Column("source_chunk_count", sa.Integer(), nullable=True),
        sa.Column("error_message", sa.NVARCHAR(1000), nullable=True),
        sa.Column("started_at", mssql.DATETIME2(), nullable=True),
        sa.Column("generated_at", mssql.DATETIME2(), nullable=True),
        sa.Column("approved_by", sa.BigInteger(), nullable=True),
        sa.Column("approved_at", mssql.DATETIME2(), nullable=True),
        sa.Column("context_source_id", sa.BigInteger(), nullable=True),
        sa.Column("context_added_version", sa.Integer(), nullable=True),
        sa.Column("context_added_at", mssql.DATETIME2(), nullable=True),
        sa.Column("created_at", mssql.DATETIME2(), server_default=sa.text("SYSUTCDATETIME()"), nullable=False),
        sa.Column("updated_at", mssql.DATETIME2(), server_default=sa.text("SYSUTCDATETIME()"), nullable=False),
        sa.PrimaryKeyConstraint("id", name="pk_project_documents"),
        sa.ForeignKeyConstraint(
            ["project_id"], ["projects.id"], ondelete="CASCADE",
            name="fk_project_documents_project_id",
        ),
        sa.ForeignKeyConstraint(["approved_by"], ["users.id"], name="fk_project_documents_approved_by"),
        sa.ForeignKeyConstraint(
            ["context_source_id"], ["context_sources.id"],
            name="fk_project_documents_context_source_id",
        ),
        sa.UniqueConstraint("project_id", "document_type", name="uq_project_documents_project_type"),
        sa.CheckConstraint(
            "document_type IN ('SOLUTION_ARCHITECTURE', 'DATA_MODEL')",
            name="ck_project_documents_document_type",
        ),
        sa.CheckConstraint(
            "status IN ('GENERATING', 'GENERATED', 'DRAFT', 'APPROVED', 'GENERATION_FAILED')",
            name="ck_project_documents_status",
        ),
        sa.CheckConstraint("version >= 0", name="ck_project_documents_version"),
    )


def downgrade() -> None:
    op.drop_table("project_documents")
