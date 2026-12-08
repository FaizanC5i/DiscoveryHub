"""Record when a mapping job claimed each chunk, so a job that died can be detected.

Revision ID: 025_mapping_claim_time
Revises: 024_tech_checkpoints

Adds context_chunks.mapping_claimed_at. It is set together with mapping_status = IN_PROGRESS.
Existing rows stay NULL. A chunk that is IN_PROGRESS with no claim time is treated as stale and
is recovered by the mapping job, so no data is rewritten here.

Additive only: downgrade drops the column.
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import mssql

revision: str = "025_mapping_claim_time"
down_revision: str | None = "024_tech_checkpoints"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("context_chunks", sa.Column("mapping_claimed_at", mssql.DATETIME2(), nullable=True))


def downgrade() -> None:
    op.drop_column("context_chunks", "mapping_claimed_at")
