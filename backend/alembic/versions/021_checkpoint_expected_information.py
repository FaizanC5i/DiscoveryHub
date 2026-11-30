"""Checkpoints: expected_information in config_json, an extraction guide for the agents.

Revision ID: 021_expected_information
Revises: 020_speed_indexes

Each User Discovery checkpoint gets config_json.expected_information: the information elements
a complete answer should cover. question / description stay human-readable; this list is only
an internal guide. config_json is already sent to the Helper (mapping) and User Discovery
(answer) agents, so no code change is needed for them to receive it.

Other keys already in config_json are kept; downgrade removes only expected_information.
"""

import json
from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "021_expected_information"
down_revision: str | None = "020_speed_indexes"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

KEY = "expected_information"

EXPECTED: dict[str, list[str]] = {
    "USR-01": [
        "Core business problem",
        "Current challenges",
        "Who is affected",
        "Root causes (if known)",
        "Why the initiative is needed now",
        "Cost of not solving it",
    ],
    "USR-02": [
        "Business goals",
        "Expected outcomes",
        "Target values or improvements",
        "Timeframe",
        "Link to wider strategy",
        "Priority between objectives",
    ],
    "USR-03": [
        "Functional need",
        "User group needing it",
        "Expected system capability",
        "Priority (must / should / could)",
        "Reason for priority",
        "Dependencies between needs",
    ],
    "USR-04": [
        "Process name",
        "Trigger / start point",
        "Steps in sequence",
        "Actor for each step",
        "Handoffs",
        "Systems and tools used",
        "Inputs and outputs",
        "End point",
    ],
    "USR-05": [
        "User group / role",
        "Responsibilities",
        "Main activities",
        "Interaction with the system",
        "Approximate number of users",
        "Access level",
    ],
    "USR-06": [
        "Pain point",
        "Affected user group",
        "Where in the process it occurs",
        "Frequency",
        "Business impact (time, cost, errors, risk)",
        "Current workaround",
    ],
    "USR-07": [
        "Excluded feature or process",
        "Excluded user groups or locations",
        "Reason for exclusion",
        "Deferred to a later phase (yes / no)",
    ],
    "USR-08": [
        "KPI / metric",
        "Baseline value",
        "Target value",
        "Measurement method",
        "Measurement frequency",
        "Acceptance criteria",
        "Owner",
    ],
    "USR-09": [
        "Stakeholder name / role",
        "Organisation or department",
        "Interest in the initiative",
        "Influence level",
        "Sponsor (yes / no)",
        "How they are affected",
    ],
    "USR-10": [
        "Decision area",
        "Decision maker",
        "Approver / sign-off authority",
        "Approval process",
        "Escalation path for disagreements",
    ],
    "USR-11": [
        "Business constraint (budget, time, resources, policy, regulation)",
        "Assumption",
        "Dependency",
        "Impact if the assumption is wrong",
        "Owner",
    ],
    "USR-12": [
        "Approval or control step",
        "Where in the process it occurs",
        "Approver role",
        "Validation rule",
        "Authorisation requirement",
        "Audit / record-keeping need",
    ],
    "USR-13": [
        "Usability",
        "Accessibility",
        "Performance / responsiveness",
        "Availability / reliability",
        "Supported devices and browsers",
        "Language / localisation",
        "Security and privacy expectations",
    ],
    "USR-14": [
        "Exception scenario",
        "Trigger / failure condition",
        "Current handling",
        "Escalation path",
        "Owner",
        "Resolution time expectation",
    ],
    "USR-15": [
        "Transaction or activity",
        "Volume",
        "Frequency",
        "Peak periods",
        "Processing windows",
        "Timing / turnaround expectations",
        "Expected growth",
    ],
    "USR-16": [
        "Devices used",
        "Locations (office, remote, field)",
        "Connectivity",
        "Working conditions",
        "Collaboration patterns",
        "Tools used alongside",
    ],
    "USR-17": [
        "Readiness level",
        "Training needs",
        "Adoption challenges / resistance",
        "Change champions",
        "Communication needs",
        "Organisational factors",
    ],
    "USR-18": [
        "Term",
        "Definition",
        "Synonyms / abbreviations",
        "Context where it is used",
    ],
    "USR-19": [
        "Open question",
        "Why it matters",
        "Who can answer",
        "Impact if unresolved",
        "Target date",
    ],
}

_select = sa.text("SELECT id, code, config_json FROM discovery_checkpoints WHERE code IN :codes").bindparams(
    sa.bindparam("codes", expanding=True)
)
_update = sa.text("UPDATE discovery_checkpoints SET config_json = :config WHERE id = :id")


def _load(raw: str | None) -> dict:
    try:
        value = json.loads(raw or "{}")
    except ValueError:
        return {}
    return value if isinstance(value, dict) else {}


def upgrade() -> None:
    conn = op.get_bind()
    for cp_id, code, raw in conn.execute(_select, {"codes": list(EXPECTED)}).all():
        config = _load(raw)
        config[KEY] = EXPECTED[code]
        conn.execute(_update, {"config": json.dumps(config), "id": cp_id})


def downgrade() -> None:
    conn = op.get_bind()
    for cp_id, _code, raw in conn.execute(_select, {"codes": list(EXPECTED)}).all():
        config = _load(raw)
        config.pop(KEY, None)
        conn.execute(_update, {"config": json.dumps(config), "id": cp_id})
