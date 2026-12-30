"""User Discovery checkpoints USR-20 (screens and navigation) and USR-21 (screen interactions and
outcomes), suggested for the UX Flow artifact.

Revision ID: 033_ux_flow_checkpoints
Revises: 032_checkpoint_artifacts

Each checkpoint is inserted only when its code and id are both free, so a database that already has
them is left alone. The UX Flow suggestion rows follow the same rule through the suggestion table
from migration 032. Downgrade removes the two checkpoints only when nothing references them.
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "033_ux_flow_checkpoints"
down_revision: str | None = "032_checkpoint_artifacts"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

UX_FLOW = "UX Flow"

USER_CHECKPOINTS = [
    {
        "id": 120,
        "pillar_id": 1,
        "code": "USR-20",
        "name": "Application Screens and User Navigation",
        "description": "Identify the application's screens, their purpose, and how users navigate between them.",
        "question": "What screens or pages are required in the application, what is the purpose of each screen, "
                    "and how should users navigate between them?",
        "why_it_matters": "Provides the screen inventory, navigation structure, and role-based access paths "
                          "required to define the overall user experience and generate an accurate UX flow diagram.",
        "priority": "high",
        "readiness_required_count": 1,
        "feeds_details": "User Discovery Agent",
        "config_json": '{"expected_information": ["Screen and page inventory", "Purpose of each screen", '
                       '"Application entry point and landing page", "Navigation menus and options", '
                       '"Screen-to-screen transitions", "Role-based screen visibility and access", '
                       '"Navigation differences across user roles"]}',
        "sort_order": 120,
        "is_active": 1,
    },
    {
        "id": 121,
        "pillar_id": 1,
        "code": "USR-21",
        "name": "Screen-Level Interactions and User Journey Outcomes",
        "description": "Define how users interact with each screen and how the application responds to their "
                       "actions, including conditional flows and outcomes.",
        "question": "What actions can users perform on each screen, how should the system respond, and what are "
                    "the possible outcomes of each interaction?",
        "why_it_matters": "Captures screen-level interactions, system responses, conditional navigation, and "
                          "possible user journey outcomes required to generate detailed UX flows.",
        "priority": "high",
        "readiness_required_count": 1,
        "feeds_details": "User Discovery Agent",
        "config_json": '{"expected_information": ["Buttons, actions, forms, and input fields", '
                       '"Mandatory and optional inputs", "Field-level validations and error messages", '
                       '"System responses, loading states, and confirmations", '
                       '"Conditional navigation and decision-based transitions", "Success and completion outcomes", '
                       '"Failure, cancellation, retry, and recovery paths"]}',
        "sort_order": 121,
        "is_active": 1,
    },
]

INSERT_CHECKPOINT = sa.text(
    "INSERT INTO discovery_checkpoints (id, pillar_id, code, name, description, question, why_it_matters, "
    "priority, readiness_required_count, feeds_details, config_json, sort_order, is_active) "
    "SELECT :id, :pillar_id, :code, :name, :description, :question, :why_it_matters, :priority, "
    ":readiness_required_count, :feeds_details, :config_json, :sort_order, :is_active "
    "WHERE NOT EXISTS (SELECT 1 FROM discovery_checkpoints WHERE code = :code OR id = :id)"
)

INSERT_SUGGESTION = sa.text(
    "INSERT INTO checkpoint_artifact_suggestions (checkpoint_id, artifact_name, sort_order) "
    "SELECT id, :artifact, :position FROM discovery_checkpoints WHERE code = :code "
    "AND NOT EXISTS (SELECT 1 FROM checkpoint_artifact_suggestions s "
    "WHERE s.checkpoint_id = discovery_checkpoints.id AND s.artifact_name = :artifact)"
)


def upgrade() -> None:
    bind = op.get_bind()
    for row in USER_CHECKPOINTS:
        bind.execute(INSERT_CHECKPOINT, row)
    for position, row in enumerate(USER_CHECKPOINTS, start=1):
        bind.execute(INSERT_SUGGESTION, {"artifact": UX_FLOW, "position": position, "code": row["code"]})


def downgrade() -> None:
    bind = op.get_bind()
    for row in reversed(USER_CHECKPOINTS):
        bind.execute(
            sa.text(
                "DELETE FROM discovery_checkpoints WHERE code = :code AND "
                "NOT EXISTS (SELECT 1 FROM project_checkpoint_answers a WHERE a.checkpoint_id = discovery_checkpoints.id) "
                "AND NOT EXISTS (SELECT 1 FROM agent_run_checkpoints r WHERE r.checkpoint_id = discovery_checkpoints.id)"
            ),
            {"code": row["code"]},
        )
