"""Add the DATA pillar to the PRD's artifact_type_pillars.

Revision ID: 027_prd_data_pillar
Revises: 026_data_checkpoints

The PRD already reads every approved answer whose pillar is not USER into the agent's
"prd_checkpoints" bucket (prd_runs._sources / prd_agent_io.tech_answers), so adding DATA here
is enough for approved Data Discovery answers to feed the PRD alongside Tech Discovery answers.
No application code change is needed: brd_service._brd_pillar_ids(db, "PRD") reads this table.
"""

from collections.abc import Sequence

from alembic import op

revision: str = "027_prd_data_pillar"
down_revision: str | None = "026_data_checkpoints"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.execute(
        "INSERT INTO artifact_type_pillars (artifact_type_id, pillar_id) "
        "SELECT t.id, p.id FROM artifact_types t JOIN discovery_pillars p ON p.code = 'DATA' "
        "WHERE t.code = 'PRD' AND NOT EXISTS (SELECT 1 FROM artifact_type_pillars x "
        "WHERE x.artifact_type_id = t.id AND x.pillar_id = p.id)"
    )


def downgrade() -> None:
    op.execute(
        "DELETE FROM artifact_type_pillars WHERE artifact_type_id = "
        "(SELECT id FROM artifact_types WHERE code = 'PRD') AND pillar_id = "
        "(SELECT id FROM discovery_pillars WHERE code = 'DATA')"
    )
