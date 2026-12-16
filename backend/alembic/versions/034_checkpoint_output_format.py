"""Expected output format per checkpoint, and the Sitemap artifact for USR-20.

Revision ID: 034_checkpoint_output_format
Revises: 033_ux_flow_checkpoints

Adds discovery_checkpoints.expected_output_format: the structure the written answer should follow.
USR-20 gets the sitemap hierarchy format and the "Sitemap" suggested artifact. Idempotent: the column
is added only when missing, and the suggestion is added only when it is not already there.
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "034_checkpoint_output_format"
down_revision: str | None = "033_ux_flow_checkpoints"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

SITEMAP_FORMAT = """Scheduler Application
│
├── 1. Authentication
│   ├── Login
│   ├── Sign Up
│   ├── Forgot Password
│   └── Reset Password
│
├── 2. Dashboard
│   ├── Overview
│   ├── Recent Projects
│   ├── Upcoming Studies
│   └── Notifications
│
├── 3. Project Management
│   ├── Project List
│   ├── Create Project
│   ├── Project Details
│   └── Edit Project
│
├── 4. Study Management
│   ├── Study List
│   ├── Create Study
│   ├── Study Details
│   │   ├── Study Overview
│   │   ├── Participant Management
│   │   ├── Schedule Configuration
│   │   ├── Slot Management
│   │   └── Study Summary
│   └── Edit Study
│
├── 5. Scheduler
│   ├── Calendar View
│   ├── Daily Schedule
│   ├── Weekly Schedule
│   ├── Available Slots
│   ├── Booked Slots
│   └── Schedule Conflicts
│
├── 6. Schedule Patterns
│   ├── Pattern List
│   ├── Create Pattern
│   ├── Pattern Details
│   └── Edit Pattern
│
├── 7. Participant Management
│   ├── Participant List
│   ├── Add Participant
│   ├── Participant Details
│   └── Booking History
│
├── 8. Reports & Analytics
│   ├── Booking Reports
│   ├── Slot Utilization
│   └── Study Performance
│
└── 9. Settings
    ├── User Profile
    ├── User Management
    ├── Roles & Permissions
    └── Application Settings"""


def upgrade() -> None:
    op.execute(
        "IF COL_LENGTH('discovery_checkpoints', 'expected_output_format') IS NULL "
        "ALTER TABLE discovery_checkpoints ADD expected_output_format NVARCHAR(MAX) NULL"
    )
    bind = op.get_bind()
    bind.execute(
        sa.text("UPDATE discovery_checkpoints SET expected_output_format = :fmt WHERE code = 'USR-20'"),
        {"fmt": SITEMAP_FORMAT},
    )
    bind.execute(
        sa.text(
            "INSERT INTO checkpoint_artifact_suggestions (checkpoint_id, artifact_name, sort_order) "
            "SELECT id, 'Sitemap', 0 FROM discovery_checkpoints WHERE code = 'USR-20' "
            "AND NOT EXISTS (SELECT 1 FROM checkpoint_artifact_suggestions s "
            "WHERE s.checkpoint_id = discovery_checkpoints.id AND s.artifact_name = 'Sitemap')"
        )
    )


def downgrade() -> None:
    bind = op.get_bind()
    bind.execute(
        sa.text(
            "DELETE FROM checkpoint_artifact_suggestions WHERE artifact_name = 'Sitemap' "
            "AND checkpoint_id IN (SELECT id FROM discovery_checkpoints WHERE code = 'USR-20')"
        )
    )
    op.execute(
        "IF COL_LENGTH('discovery_checkpoints', 'expected_output_format') IS NOT NULL "
        "ALTER TABLE discovery_checkpoints DROP COLUMN expected_output_format"
    )
