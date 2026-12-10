"""PRD: the new 13-section structure. The old 25 sections are retired.

Revision ID: 030_prd_13_sections
Revises: 029_brd_14_sections_v2

The PRD Generation Agent's prompt was rewritten around 13 sections (Product Summary ... Risks,
Assumptions and Open Decisions). The PRD reads the same answers as before (User, Tech and Data
Discovery, via artifact_type_pillars), so only the template changes:

- The 25 old sections are switched off (is_active = 0) and renamed with a "_v1" suffix. The rename
  frees the keys the new sections use (e.g. functional_requirements). Existing drafts and their
  history stay in the database, but the rows no longer show up.
- 13 new sections are added with sort_order 1-13. sort_order is the section_id the PRD agent uses
  (codes PRDS01-PRDS13).

The read path (brd_service.get_brd, shared with the BRD) adds a project_artifact_sections row for
each new section the first time a project's PRD is opened, so no backfill is needed here.
Downgrade removes the 13 new sections from the template and restores the 25 old ones.
"""

from collections.abc import Sequence

from alembic import op

revision: str = "030_prd_13_sections"
down_revision: str | None = "029_brd_14_sections_v2"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

SUFFIX = "_v1"

# (sort_order, section_key, title, description)  — sort_order is the agent's section_id.
PRD_SECTIONS_V2 = [
    (1, "product_summary", "Product Summary",
     "A concise narrative of the product, the phase or release documented, the existing systems involved, "
     "the primary users, the end-to-end product flow and the principle guiding the solution."),
    (2, "goals_success_metrics", "Goals and Success Metrics",
     "The numbered product goals, each traced to approved evidence, and the success metrics with their "
     "definitions, requirements and targets (Pending confirmation where unknown)."),
    (3, "users_scope", "Users and Scope",
     "The user personas and their main requirements, the in-scope and deferred capabilities of the release, "
     "and the explicitly identified non-goals."),
    (4, "functional_requirements", "Functional Requirements",
     "Functional requirements grouped by capability. Each requirement has an ID, metadata (client and PRD "
     "priority, persona, dependency, clarification), a description with behaviour and edge cases, and its own "
     "Given/When/Then acceptance criteria."),
    (5, "business_rules_validation", "Business Rules and Validation",
     "A table of the business rules and validation behaviour: input, data, eligibility, permission, workflow "
     "and error handling rules, each referenced to its requirement or source checkpoint."),
    (6, "user_stories", "User Stories",
     "User stories organised by persona, each with a unique ID, the As a / I want / So that format, the "
     "related functional requirement IDs and the Phase 1 (MVP) treatment where supported."),
    (7, "ux_screens", "UX and Screens",
     "The screens and user interactions supported by the evidence: purpose, key elements, source. Screen "
     "concepts are for validation until approved."),
    (8, "technical_specification", "Technical Specification",
     "A table of technical categories (frontend, backend, database, APIs and integrations, authentication, "
     "hosting, external services, environments) with the approved technology or Proposed / Pending confirmation."),
    (9, "data_model_spec", "Data Model Spec",
     "The entities the product needs with their purpose and known attributes, their relationships and "
     "cardinality, and the unresolved attribute, ownership and storage decisions."),
    (10, "nonfunctional_requirements", "Nonfunctional Requirements",
     "A table (ID, area, requirement) of security, privacy, performance, availability, scalability, browser, "
     "localisation, accessibility, logging, deployment and maintainability requirements, each verifiable or "
     "marked Pending confirmation."),
    (11, "qa_test_matrix", "QA Test Matrix",
     "The QA coverage areas (workflows, validation, business rules, errors, permissions, integrations, data, "
     "performance, security, accessibility, browsers) referenced to the requirement, rule and NFR IDs."),
    (12, "delivery_plan_release_criteria", "Delivery Plan and Release Criteria",
     "The known delivery phases (Phase 1 / MVP, later phases, deferred capabilities), the dependencies to "
     "resolve before build, and the next steps. No invented dates, owners or milestones."),
    (13, "risks_assumptions_open_decisions", "Risks, Assumptions and Open Decisions",
     "The project, business, technical and delivery risks with impact and mitigation; the confirmed "
     "constraints, working assumptions and assumptions requiring validation; and the open decisions that "
     "need clarification."),
]


def _sql(value: str) -> str:
    return "N'" + value.replace("'", "''") + "'"


def upgrade() -> None:
    # 1. Retire the 25 old sections: switch them off and rename them, so their keys are free.
    op.execute(
        "UPDATE s SET s.is_active = 0, s.section_key = s.section_key + '" + SUFFIX + "' "
        "FROM artifact_sections s JOIN artifact_types t ON t.id = s.artifact_type_id "
        "WHERE t.code = 'PRD' AND s.is_active = 1"
    )
    # 2. Add the 13 new sections (sort_order = the agent's section_id).
    for sort_order, key, title, description in PRD_SECTIONS_V2:
        op.execute(
            "INSERT INTO artifact_sections (artifact_type_id, section_key, title, prompt, sort_order, is_active) "
            "SELECT t.id, " + _sql(key) + ", " + _sql(title) + ", " + _sql(description) + ", "
            + str(sort_order) + ", 1 FROM artifact_types t WHERE t.code = 'PRD' "
            "AND NOT EXISTS (SELECT 1 FROM artifact_sections x "
            "WHERE x.artifact_type_id = t.id AND x.section_key = " + _sql(key) + ")"
        )


def downgrade() -> None:
    # Switch the 13 new sections off, then restore the 25 old ones under their original keys.
    new_keys = ", ".join(_sql(key) for _, key, _, _ in PRD_SECTIONS_V2)
    op.execute(
        "UPDATE s SET s.is_active = 0 FROM artifact_sections s "
        "JOIN artifact_types t ON t.id = s.artifact_type_id "
        "WHERE t.code = 'PRD' AND s.section_key IN (" + new_keys + ")"
    )
    op.execute(
        "UPDATE s SET s.is_active = 1, s.section_key = LEFT(s.section_key, LEN(s.section_key) - "
        + str(len(SUFFIX)) + ") FROM artifact_sections s JOIN artifact_types t ON t.id = s.artifact_type_id "
        "WHERE t.code = 'PRD' AND s.section_key LIKE '%" + SUFFIX + "'"
    )
