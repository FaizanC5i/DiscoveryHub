"""BRD: new 14-section structure (Executive Summary ... Business Acceptance and Sign-off).

Revision ID: 029_brd_14_sections_v2
Revises: 028_artifact_type_checkpoints

The BRD agent's prompt on Agent5i was rewritten around a new 14-section structure (Panelist
Scheduling Tool BRD v1.1 layout): Executive Summary, Business Problem and Opportunity, Business
Objectives and KPIs, Stakeholders/Users/Roles, Current State, Scope and Out of Scope, Business
Requirements, Business Rules, Constraints, Integrations, Security and Compliance, Assumptions/
Dependencies/Risks, Success Criteria, Business Acceptance and Sign-off.

Six keys are unchanged in meaning and are only re-titled/re-ordered in place: current_state,
business_rules, constraints, integrations, security_compliance, success_criteria. Keeping their
`artifact_sections.id` means existing proposals, clarifications and project_artifact_sections
rows for those sections stay attached to the same template row with no content loss.

The other 8 old sections (business_objectives, users_stakeholders, scope, functional_requirements,
out_of_scope, assumptions, dependencies, risks) are switched off (is_active = 0), the same
precedent as migration 016 cutting the BRD to 5 sections. Their content and history stay in the
database; they stop appearing in the draft editor. 8 new sections are added in their place.

`_get_or_create_brd` (brd_service.py) adds a project_artifact_sections row for every active
template section the first time a project's BRD is opened after this migration, so no backfill
of that table is needed here.

artifact_section_checkpoints is not changed: it has no matching rows today (the codes seeded in
migration 012, e.g. 'USER03', do not match real checkpoint codes like 'USR-03'), so every BRD
section already reads every approved answer plus the artifact_type_checkpoints list (migration
028). Downgrade reverses the title/order changes and reactivates the old 8, deactivating the 8
new ones; it does not delete any row.
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "029_brd_14_sections_v2"
down_revision: str | None = "028_artifact_type_checkpoints"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def _sql(value: str) -> str:
    return "N'" + value.replace("'", "''") + "'"


# Sections kept in place: (section_key, new sort_order, new title, new prompt)
KEPT = [
    ("current_state", 5, "Current State",
     "How the existing business environment works today: processes, systems, data sources and "
     "known gaps, before the proposed solution."),
    ("business_rules", 8, "Business Rules",
     "Business policies, conditions, calculations and operational logic the solution must follow."),
    ("constraints", 9, "Constraints",
     "Technical, business, operational, regulatory, budget or timeline restrictions affecting the project."),
    ("integrations", 10, "Integrations",
     "External systems and interfaces involved, the data exchanged and the direction of each integration."),
    ("security_compliance", 11, "Security and Compliance",
     "Access control, data protection, audit/traceability and applicable compliance requirements."),
    ("success_criteria", 13, "Success Criteria",
     "The measurable and observable outcomes that determine whether the project met its objectives."),
]

# Old sections switched off: unchanged otherwise.
RETIRED = ["business_objectives", "users_stakeholders", "scope", "functional_requirements",
           "out_of_scope", "assumptions", "dependencies", "risks"]

# New sections added: (sort_order, section_key, title, prompt)
NEW_SECTIONS = [
    (1, "executive_summary", "Executive Summary",
     "A concise, high-level overview of the project, the business problem, the proposed solution "
     "and its expected business outcomes."),
    (2, "business_problem_opportunity", "Business Problem and Opportunity",
     "The existing business challenges, their root cause and impact, and the opportunity the "
     "proposed solution addresses."),
    (3, "business_objectives_kpis", "Business Objectives and KPIs",
     "The business goals the project must achieve and the measurable indicators used to evaluate success."),
    (4, "stakeholders_users_roles", "Stakeholders, Users and Roles",
     "The stakeholders and user groups involved, their responsibilities, and role-based permissions."),
    (6, "scope_out_of_scope", "Scope and Out of Scope",
     "What the solution will and will not cover, including any MVP or phased-implementation boundary."),
    (7, "business_requirements", "Business Requirements",
     "The detailed business capabilities and requirements the proposed solution must fulfil, with "
     "a requirements traceability summary."),
    (12, "assumptions_dependencies_risks", "Assumptions, Dependencies and Risks",
     "Conditions taken as true, external requirements the project depends on, and potential risks "
     "with their mitigation."),
    (14, "business_acceptance_signoff", "Business Acceptance and Sign-off",
     "How the BRD will be reviewed, validated and formally accepted by the relevant stakeholders."),
]

# Previous (pre-migration) state, for downgrade.
KEPT_BEFORE = {
    "current_state": (3, "Current State",
                       "How the work is done today: processes, systems and data in use."),
    "business_rules": (7, "Business Rules",
                        "Rules and policies the solution must follow."),
    "constraints": (8, "Constraints",
                    "Technical, time, budget or organisational limits."),
    "integrations": (13, "Integrations",
                      "Systems the solution connects to and the data exchanged."),
    "security_compliance": (14, "Security & Compliance",
                             "Security, privacy, retention and regulatory requirements."),
    "success_criteria": (11, "Success Criteria", "How success will be measured."),
}


def upgrade() -> None:
    for key, sort_order, title, prompt in KEPT:
        op.execute(
            "UPDATE s SET s.sort_order = " + str(sort_order) + ", s.title = " + _sql(title) +
            ", s.prompt = " + _sql(prompt) + ", s.is_active = 1 "
            "FROM artifact_sections s JOIN artifact_types t ON t.id = s.artifact_type_id "
            "WHERE t.code = 'BRD' AND s.section_key = " + _sql(key)
        )

    retired = ", ".join(_sql(key) for key in RETIRED)
    op.execute(
        "UPDATE s SET s.is_active = 0 FROM artifact_sections s "
        "JOIN artifact_types t ON t.id = s.artifact_type_id "
        "WHERE t.code = 'BRD' AND s.section_key IN (" + retired + ")"
    )

    for sort_order, key, title, prompt in NEW_SECTIONS:
        op.execute(
            "INSERT INTO artifact_sections (artifact_type_id, section_key, title, prompt, sort_order, is_active) "
            "SELECT id, " + _sql(key) + ", " + _sql(title) + ", " + _sql(prompt) + ", " + str(sort_order) + ", 1 "
            "FROM artifact_types t WHERE t.code = 'BRD' "
            "AND NOT EXISTS (SELECT 1 FROM artifact_sections x "
            "WHERE x.artifact_type_id = t.id AND x.section_key = " + _sql(key) + ")"
        )


def downgrade() -> None:
    new_keys = ", ".join(_sql(key) for key in [key for _, key, _, _ in NEW_SECTIONS])
    op.execute(
        "UPDATE s SET s.is_active = 0 FROM artifact_sections s "
        "JOIN artifact_types t ON t.id = s.artifact_type_id "
        "WHERE t.code = 'BRD' AND s.section_key IN (" + new_keys + ")"
    )

    retired = ", ".join(_sql(key) for key in RETIRED)
    op.execute(
        "UPDATE s SET s.is_active = 1 FROM artifact_sections s "
        "JOIN artifact_types t ON t.id = s.artifact_type_id "
        "WHERE t.code = 'BRD' AND s.section_key IN (" + retired + ")"
    )

    for key, (sort_order, title, prompt) in KEPT_BEFORE.items():
        op.execute(
            "UPDATE s SET s.sort_order = " + str(sort_order) + ", s.title = " + _sql(title) +
            ", s.prompt = " + _sql(prompt) + " "
            "FROM artifact_sections s JOIN artifact_types t ON t.id = s.artifact_type_id "
            "WHERE t.code = 'BRD' AND s.section_key = " + _sql(key)
        )
