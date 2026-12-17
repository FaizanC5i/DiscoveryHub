"""The design-thinking phase each discovery checkpoint belongs to.

Revision ID: 035_checkpoint_phase
Revises: 034_checkpoint_output_format

Adds discovery_checkpoints.phase_code: the id of the phase the checkpoint is answered in, as the
frontend names it (EMPATHIZE, DEFINE, IDEATE, PROTOTYPE, TEST for User Discovery; TECH_* for Tech
Discovery; DATA_* for Data Discovery). NULL when no phase applies.

Tech and Data follow the evidence catalogue: a checkpoint is in the phase of the artifact that informs
it (Tech) or of its first suggested artifact (Data). DAT-18 has no suggested artifact, so it stays NULL.
User phases follow the meaning of each question. Idempotent: the column is added only when missing.
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "035_checkpoint_phase"
down_revision: str | None = "034_checkpoint_output_format"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

PHASE_BY_CODE: dict[str, str] = {
    # User Discovery (design thinking)
    "USR-05": "EMPATHIZE", "USR-06": "EMPATHIZE", "USR-09": "EMPATHIZE", "USR-10": "EMPATHIZE",
    "USR-01": "DEFINE", "USR-02": "DEFINE", "USR-04": "DEFINE", "USR-11": "DEFINE",
    "USR-12": "DEFINE", "USR-14": "DEFINE", "USR-15": "DEFINE",
    "USR-03": "IDEATE", "USR-07": "IDEATE", "USR-13": "IDEATE", "USR-16": "IDEATE", "USR-18": "IDEATE",
    "USR-20": "PROTOTYPE", "USR-21": "PROTOTYPE",
    "USR-08": "TEST", "USR-17": "TEST", "USR-19": "TEST",
    # Tech Discovery (the phases that inform each checkpoint in the evidence catalogue)
    "TEC-01": "TECH_ARCHITECTURE", "TEC-02": "TECH_ARCHITECTURE", "TEC-03": "TECH_ARCHITECTURE",
    "TEC-09": "TECH_INTEGRATIONS", "TEC-10": "TECH_INTEGRATIONS", "TEC-11": "TECH_INTEGRATIONS",
    "TEC-12": "TECH_INFRASTRUCTURE", "TEC-13": "TECH_INFRASTRUCTURE",
    "TEC-04": "TECH_SECURITY", "TEC-05": "TECH_SECURITY", "TEC-06": "TECH_SECURITY",
    "TEC-07": "TECH_SECURITY", "TEC-08": "TECH_SECURITY",
    "TEC-14": "TECH_RESILIENCE", "TEC-15": "TECH_RESILIENCE", "TEC-16": "TECH_RESILIENCE",
    "TEC-17": "TECH_RESILIENCE", "TEC-18": "TECH_RESILIENCE",
    # Data Discovery (phase of the first suggested artifact)
    "DAT-01": "DATA_SOURCES", "DAT-03": "DATA_SOURCES", "DAT-10": "DATA_SOURCES",
    "DAT-12": "DATA_SOURCES", "DAT-13": "DATA_SOURCES",
    "DAT-02": "DATA_STRUCTURE", "DAT-04": "DATA_STRUCTURE", "DAT-05": "DATA_STRUCTURE",
    "DAT-06": "DATA_STRUCTURE", "DAT-07": "DATA_STRUCTURE", "DAT-08": "DATA_STRUCTURE",
    "DAT-09": "DATA_STRUCTURE", "DAT-14": "DATA_STRUCTURE", "DAT-17": "DATA_STRUCTURE",
    "DAT-11": "DATA_PROCESSING",
    "DAT-15": "DATA_QUALITY_ACCESS", "DAT-16": "DATA_QUALITY_ACCESS",
}


def upgrade() -> None:
    op.execute(
        "IF COL_LENGTH('discovery_checkpoints', 'phase_code') IS NULL "
        "ALTER TABLE discovery_checkpoints ADD phase_code NVARCHAR(40) NULL"
    )
    bind = op.get_bind()
    for code, phase in PHASE_BY_CODE.items():
        bind.execute(
            sa.text("UPDATE discovery_checkpoints SET phase_code = :phase WHERE code = :code"),
            {"phase": phase, "code": code},
        )


def downgrade() -> None:
    op.execute(
        "IF COL_LENGTH('discovery_checkpoints', 'phase_code') IS NOT NULL "
        "ALTER TABLE discovery_checkpoints DROP COLUMN phase_code"
    )
