"""Single checkpoints whose approved answers the BRD reads, in addition to its pillars.

Revision ID: 028_artifact_type_checkpoints
Revises: 027_prd_data_pillar

artifact_type_pillars takes whole pillars. The BRD reads only USER. The BRD also needs some checkpoints
from DATA and TECH, so this table lists them one by one:

    BRD  DAT-10, DAT-11, DAT-17, DAT-18   (Data Discovery)
    BRD  TEC-03, TEC-07, TEC-08, TEC-09, TEC-10   (Tech Discovery)

brd_service.approved_answers reads the pillars of the type plus these checkpoints. The PRD is not changed.
Rows are added only when missing, so re-running is safe. Downgrade drops the table.
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import mssql

revision: str = "028_artifact_type_checkpoints"
down_revision: str | None = "027_prd_data_pillar"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

BRD_CHECKPOINT_CODES = ["DAT-10", "DAT-11", "DAT-17", "DAT-18", "TEC-03", "TEC-07", "TEC-08", "TEC-09", "TEC-10"]


def upgrade() -> None:
    op.create_table(
        "artifact_type_checkpoints",
        sa.Column("id", sa.BigInteger(), sa.Identity(start=1, increment=1), nullable=False),
        sa.Column("artifact_type_id", sa.BigInteger(), nullable=False),
        sa.Column("checkpoint_id", sa.BigInteger(), nullable=False),
        sa.Column("created_at", mssql.DATETIME2(), server_default=sa.text("SYSUTCDATETIME()"), nullable=False),
        sa.PrimaryKeyConstraint("id", name="pk_artifact_type_checkpoints"),
        sa.ForeignKeyConstraint(
            ["artifact_type_id"], ["artifact_types.id"], ondelete="CASCADE",
            name="fk_artifact_type_checkpoints_artifact_type_id",
        ),
        sa.ForeignKeyConstraint(
            ["checkpoint_id"], ["discovery_checkpoints.id"], name="fk_artifact_type_checkpoints_checkpoint_id"
        ),
        sa.UniqueConstraint("artifact_type_id", "checkpoint_id", name="uq_artifact_type_checkpoints"),
    )
    codes = ", ".join(f"'{code}'" for code in BRD_CHECKPOINT_CODES)
    op.execute(
        "INSERT INTO artifact_type_checkpoints (artifact_type_id, checkpoint_id) "
        "SELECT t.id, c.id FROM artifact_types t JOIN discovery_checkpoints c ON c.code IN (" + codes + ") "
        "WHERE t.code = 'BRD' AND NOT EXISTS (SELECT 1 FROM artifact_type_checkpoints x "
        "WHERE x.artifact_type_id = t.id AND x.checkpoint_id = c.id)"
    )


def downgrade() -> None:
    op.drop_table("artifact_type_checkpoints")
