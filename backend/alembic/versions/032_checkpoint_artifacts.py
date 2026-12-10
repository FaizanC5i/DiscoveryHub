"""Suggested artifacts per discovery checkpoint, seeded from the agreed Data and Tech mapping.

Revision ID: 032_checkpoint_artifacts
Revises: 031_project_documents

A checkpoint can be helped by several artifacts, and an artifact can help several checkpoints, so
the suggestions are a child table of discovery_checkpoints with one row per pair. The side panel
lists them for the checkpoint being answered. The codes are looked up at seed time, so the ids of
the checkpoints are not assumed.

"Database Schema and Data Dictionary" is not seeded: that artifact was removed from Data Discovery.
Checkpoints not listed here (all User Discovery, DAT-18, TEC-14 to TEC-18) get no suggestions.
Downgrade drops the table.
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "032_checkpoint_artifacts"
down_revision: str | None = "031_project_documents"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

# (artifact name, checkpoint codes it helps answer), as agreed.
SUGGESTIONS: list[tuple[str, list[str]]] = [
    # Data Discovery
    ("System and Data Source Inventory", ["DAT-01", "DAT-03"]),
    ("Solution Architecture Document", ["DAT-01", "DAT-10", "DAT-12", "DAT-13"]),
    ("Data Model / ER Diagram", ["DAT-04", "DAT-05", "DAT-06"]),
    ("Data Classification and Privacy Policy", ["DAT-07", "DAT-17"]),
    ("Database and Data Volume Reports", ["DAT-08", "DAT-09"]),
    ("Data Pipeline and ETL Documentation", ["DAT-10", "DAT-11", "DAT-12"]),
    ("Data Mapping and Transformation Specifications", ["DAT-11", "DAT-12"]),
    ("Data Storage and Retention Documentation", ["DAT-13", "DAT-14"]),
    ("Data Quality and Validation Reports", ["DAT-15"]),
    ("Data Access and Reporting Documentation", ["DAT-16"]),
    ("Data Security and Access Control Documentation", ["DAT-07", "DAT-17"]),
    ("Data Catalogue / Metadata Repository", ["DAT-01", "DAT-02", "DAT-05", "DAT-16"]),
    # Tech Discovery
    ("Solution Architecture Document", ["TEC-01"]),
    ("Technology Stack Documentation", ["TEC-02"]),
    ("Software Dependency and Component Inventory", ["TEC-02", "TEC-03"]),
    ("System Integration Inventory", ["TEC-09"]),
    ("API and Interface Documentation", ["TEC-09", "TEC-10"]),
    ("Integration Configuration and Error Handling Documentation", ["TEC-10", "TEC-11"]),
    ("Infrastructure and Hosting Documentation", ["TEC-12"]),
    ("Network Architecture and Configuration Documentation", ["TEC-13"]),
    ("Deployment and Environment Configuration Documentation", ["TEC-12", "TEC-13"]),
    ("Security Architecture and Policy Documentation", ["TEC-06", "TEC-07", "TEC-08"]),
    ("Identity and Access Management Documentation", ["TEC-04", "TEC-05"]),
    ("Encryption and Key Management Documentation", ["TEC-06"]),
]


def _pairs() -> list[dict]:
    """One row per (checkpoint, artifact), numbered in the order the artifacts are listed."""
    next_position: dict[str, int] = {}
    rows = []
    for artifact, codes in SUGGESTIONS:
        for code in codes:
            position = next_position.get(code, 0) + 1
            next_position[code] = position
            rows.append({"code": code, "artifact": artifact, "position": position})
    return rows


def upgrade() -> None:
    op.create_table(
        "checkpoint_artifact_suggestions",
        sa.Column("id", sa.BigInteger(), sa.Identity(start=1, increment=1), nullable=False),
        sa.Column("checkpoint_id", sa.BigInteger(), nullable=False),
        sa.Column("artifact_name", sa.NVARCHAR(255), nullable=False),
        sa.Column("sort_order", sa.Integer(), nullable=False),
        sa.PrimaryKeyConstraint("id", name="pk_checkpoint_artifact_suggestions"),
        sa.ForeignKeyConstraint(
            ["checkpoint_id"], ["discovery_checkpoints.id"], ondelete="CASCADE",
            name="fk_checkpoint_artifact_suggestions_checkpoint",
        ),
        sa.UniqueConstraint("checkpoint_id", "artifact_name", name="uq_checkpoint_artifact_suggestions"),
    )
    bind = op.get_bind()
    insert = sa.text(
        "INSERT INTO checkpoint_artifact_suggestions (checkpoint_id, artifact_name, sort_order) "
        "SELECT id, :artifact, :position FROM discovery_checkpoints WHERE code = :code"
    )
    for row in _pairs():
        bind.execute(insert, row)


def downgrade() -> None:
    op.drop_table("checkpoint_artifact_suggestions")
