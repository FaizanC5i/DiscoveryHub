"""User Discovery checkpoints USR-01..USR-19 replace the seeded USER/DATA/TECH checkpoints.

Revision ID: 022_user_checkpoints
Revises: 021_expected_information

Migration 007 seeds 15 checkpoints (ids 201-205 Data, 301-305 Tech, 401-405 User). The working database
was changed by hand to hold 19 User Discovery checkpoints instead (ids 101-119, codes USR-01..USR-19;
migrations 014 and 021 already assume them). This migration makes a database built from the migrations
end up the same:

- Each USR checkpoint is inserted when its code is missing. A database that already has it is left alone.
- An old seeded checkpoint is deleted only when nothing references it (mappings, answers, run results,
  artifact sections). One that is still referenced is kept.

The pillars and agents are not touched. Downgrade does nothing: the old seed rows are not restored.
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "022_user_checkpoints"
down_revision: str | None = "021_expected_information"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

OLD_SEEDED_IDS = (201, 202, 203, 204, 205, 301, 302, 303, 304, 305, 401, 402, 403, 404, 405)

# Same rows as the working database (config_json includes expected_information from migration 021).
USER_CHECKPOINTS = [{'id': 101,
  'pillar_id': 1,
  'code': 'USR-01',
  'name': 'Problem Statement',
  'description': 'Define the core business problem, the challenges being addressed, and the reason the '
                 'initiative is required.',
  'question': 'What problem are we trying to solve, and why does it need to be addressed?',
  'why_it_matters': 'Establishes a shared understanding of the problem and aligns the discovery process.',
  'priority': 'critical',
  'readiness_required_count': 1,
  'feeds_details': 'User Discovery Agent',
  'config_json': '{"expected_information": ["Core business problem", "Current challenges", "Who is '
                 'affected", "Root causes (if known)", "Why the initiative is needed now", "Cost of not '
                 'solving it"]}',
  'sort_order': 1,
  'is_active': 1},
 {'id': 102,
  'pillar_id': 1,
  'code': 'USR-02',
  'name': 'Business Objectives',
  'description': 'Identify the business goals and outcomes the initiative intends to achieve.',
  'question': 'What business objectives should this initiative accomplish?',
  'why_it_matters': 'Ensures the proposed solution aligns with organizational goals.',
  'priority': 'critical',
  'readiness_required_count': 1,
  'feeds_details': 'User Discovery Agent',
  'config_json': '{"expected_information": ["Business goals", "Expected outcomes", "Target values or '
                 'improvements", "Timeframe", "Link to wider strategy", "Priority between objectives"]}',
  'sort_order': 2,
  'is_active': 1},
 {'id': 103,
  'pillar_id': 1,
  'code': 'USR-03',
  'name': 'Functional User Needs and Priorities',
  'description': 'Capture the functional needs of users, expected system capabilities, and the relative '
                 'importance of each requirement.',
  'question': 'What functionalities do users need, and which requirements should be prioritized?',
  'why_it_matters': 'Defines the functional expectations and helps prioritize solution capabilities.',
  'priority': 'critical',
  'readiness_required_count': 1,
  'feeds_details': 'User Discovery Agent',
  'config_json': '{"expected_information": ["Functional need", "User group needing it", "Expected system '
                 'capability", "Priority (must / should / could)", "Reason for priority", "Dependencies '
                 'between needs"]}',
  'sort_order': 3,
  'is_active': 1},
 {'id': 104,
  'pillar_id': 1,
  'code': 'USR-07',
  'name': 'Out-of-Scope Boundaries',
  'description': 'Identify activities, features, processes, and requirements explicitly excluded from the '
                 'initiative.',
  'question': 'What is explicitly outside the scope of this initiative?',
  'why_it_matters': 'Prevents scope creep and establishes clear project boundaries.',
  'priority': 'critical',
  'readiness_required_count': 1,
  'feeds_details': 'User Discovery Agent',
  'config_json': '{"expected_information": ["Excluded feature or process", "Excluded user groups or '
                 'locations", "Reason for exclusion", "Deferred to a later phase (yes / no)"]}',
  'sort_order': 4,
  'is_active': 1},
 {'id': 105,
  'pillar_id': 1,
  'code': 'USR-08',
  'name': 'Success Criteria and KPIs',
  'description': 'Define measurable indicators and acceptance criteria that will determine whether the '
                 'initiative achieves its intended outcomes.',
  'question': 'How will we measure and determine the success of this initiative?',
  'why_it_matters': 'Establishes measurable outcomes for evaluating solution effectiveness.',
  'priority': 'critical',
  'readiness_required_count': 1,
  'feeds_details': 'User Discovery Agent',
  'config_json': '{"expected_information": ["KPI / metric", "Baseline value", "Target value", "Measurement '
                 'method", "Measurement frequency", "Acceptance criteria", "Owner"]}',
  'sort_order': 5,
  'is_active': 1},
 {'id': 106,
  'pillar_id': 1,
  'code': 'USR-04',
  'name': 'Current-State Process Flow',
  'description': 'Document the existing business processes, activities, sequence of steps, handoffs, and '
                 'interactions involved in completing tasks.',
  'question': 'How does the current process work from beginning to end?',
  'why_it_matters': 'Provides visibility into existing workflows and establishes a baseline for improvement.',
  'priority': 'critical',
  'readiness_required_count': 1,
  'feeds_details': 'User Discovery Agent',
  'config_json': '{"expected_information": ["Process name", "Trigger / start point", "Steps in sequence", '
                 '"Actor for each step", "Handoffs", "Systems and tools used", "Inputs and outputs", "End '
                 'point"]}',
  'sort_order': 6,
  'is_active': 1},
 {'id': 107,
  'pillar_id': 1,
  'code': 'USR-05',
  'name': 'User Groups and Roles',
  'description': 'Identify the different user groups, their responsibilities, activities, and interactions '
                 'with the existing or proposed system.',
  'question': 'Who are the different user groups, and what roles and responsibilities do they have?',
  'why_it_matters': 'Ensures the solution addresses the needs of all relevant user groups.',
  'priority': 'critical',
  'readiness_required_count': 1,
  'feeds_details': 'User Discovery Agent',
  'config_json': '{"expected_information": ["User group / role", "Responsibilities", "Main activities", '
                 '"Interaction with the system", "Approximate number of users", "Access level"]}',
  'sort_order': 7,
  'is_active': 1},
 {'id': 108,
  'pillar_id': 1,
  'code': 'USR-06',
  'name': 'Pain Points and Business Impact',
  'description': 'Identify user frustrations, operational bottlenecks, inefficiencies, and their impact on '
                 'business performance.',
  'question': 'What challenges do users experience, and how do these affect the business?',
  'why_it_matters': 'Highlights improvement opportunities and establishes the business impact of existing '
                    'problems.',
  'priority': 'critical',
  'readiness_required_count': 1,
  'feeds_details': 'User Discovery Agent',
  'config_json': '{"expected_information": ["Pain point", "Affected user group", "Where in the process it '
                 'occurs", "Frequency", "Business impact (time, cost, errors, risk)", "Current workaround"]}',
  'sort_order': 8,
  'is_active': 1},
 {'id': 109,
  'pillar_id': 1,
  'code': 'USR-09',
  'name': 'Stakeholders and Sponsors',
  'description': 'Identify key stakeholders, project sponsors, decision-makers, and individuals who '
                 'influence or are affected by the initiative.',
  'question': 'Who are the key stakeholders and sponsors involved in this initiative?',
  'why_it_matters': 'Establishes stakeholder involvement, ownership, and organizational alignment.',
  'priority': 'critical',
  'readiness_required_count': 1,
  'feeds_details': 'User Discovery Agent',
  'config_json': '{"expected_information": ["Stakeholder name / role", "Organisation or department", '
                 '"Interest in the initiative", "Influence level", "Sponsor (yes / no)", "How they are '
                 'affected"]}',
  'sort_order': 9,
  'is_active': 1},
 {'id': 110,
  'pillar_id': 1,
  'code': 'USR-10',
  'name': 'Decision Rights and Sign-off',
  'description': 'Identify individuals or groups authorized to make decisions, approve requirements, and '
                 'provide formal sign-off.',
  'question': 'Who has the authority to make decisions and approve project deliverables?',
  'why_it_matters': 'Clarifies accountability and prevents delays caused by unclear decision-making '
                    'authority.',
  'priority': 'high',
  'readiness_required_count': 1,
  'feeds_details': 'User Discovery Agent',
  'config_json': '{"expected_information": ["Decision area", "Decision maker", "Approver / sign-off '
                 'authority", "Approval process", "Escalation path for disagreements"]}',
  'sort_order': 10,
  'is_active': 1},
 {'id': 111,
  'pillar_id': 1,
  'code': 'USR-11',
  'name': 'Business Constraints and Assumptions',
  'description': 'Capture business rules, operational limitations, dependencies, assumptions, and conditions '
                 'that may influence the initiative.',
  'question': 'What business constraints, assumptions, or dependencies could affect this initiative?',
  'why_it_matters': 'Identifies conditions that may influence project feasibility, planning, and execution.',
  'priority': 'high',
  'readiness_required_count': 1,
  'feeds_details': 'User Discovery Agent',
  'config_json': '{"expected_information": ["Business constraint (budget, time, resources, policy, '
                 'regulation)", "Assumption", "Dependency", "Impact if the assumption is wrong", "Owner"]}',
  'sort_order': 11,
  'is_active': 1},
 {'id': 112,
  'pillar_id': 1,
  'code': 'USR-12',
  'name': 'In-Process Approvals and Controls',
  'description': 'Identify approval stages, validation activities, authorization requirements, and control '
                 'mechanisms embedded within business processes.',
  'question': 'What approvals, validations, or controls are required during the process?',
  'why_it_matters': 'Ensures critical business controls and approval requirements are considered in the '
                    'solution.',
  'priority': 'high',
  'readiness_required_count': 1,
  'feeds_details': 'User Discovery Agent',
  'config_json': '{"expected_information": ["Approval or control step", "Where in the process it occurs", '
                 '"Approver role", "Validation rule", "Authorisation requirement", "Audit / record-keeping '
                 'need"]}',
  'sort_order': 12,
  'is_active': 1},
 {'id': 113,
  'pillar_id': 1,
  'code': 'USR-19',
  'name': 'Open Questions and Unknowns',
  'description': 'Document unresolved questions, missing information, uncertainties, and areas requiring '
                 'further investigation.',
  'question': 'What information is currently unknown or requires further clarification?',
  'why_it_matters': 'Makes discovery gaps visible and helps prioritize follow-up investigations.',
  'priority': 'high',
  'readiness_required_count': 1,
  'feeds_details': 'User Discovery Agent',
  'config_json': '{"expected_information": ["Open question", "Why it matters", "Who can answer", "Impact if '
                 'unresolved", "Target date"]}',
  'sort_order': 13,
  'is_active': 1},
 {'id': 114,
  'pillar_id': 1,
  'code': 'USR-14',
  'name': 'Exceptions and Escalations',
  'description': 'Identify exceptional scenarios, process deviations, failure conditions, and escalation '
                 'paths used when standard workflows cannot be followed.',
  'question': 'What happens when the normal process cannot be completed or an exception occurs?',
  'why_it_matters': 'Ensures the solution accounts for real-world exceptions and escalation scenarios.',
  'priority': 'medium',
  'readiness_required_count': 1,
  'feeds_details': 'User Discovery Agent',
  'config_json': '{"expected_information": ["Exception scenario", "Trigger / failure condition", "Current '
                 'handling", "Escalation path", "Owner", "Resolution time expectation"]}',
  'sort_order': 14,
  'is_active': 1},
 {'id': 115,
  'pillar_id': 1,
  'code': 'USR-13',
  'name': 'Non-Functional Expectations and Experience Standards',
  'description': 'Capture expectations relating to usability, accessibility, responsiveness, reliability, '
                 'and overall user experience.',
  'question': 'What non-functional expectations and experience standards should the solution meet?',
  'why_it_matters': 'Ensures the solution delivers an acceptable and consistent user experience beyond '
                    'functional capabilities.',
  'priority': 'medium',
  'readiness_required_count': 1,
  'feeds_details': 'User Discovery Agent',
  'config_json': '{"expected_information": ["Usability", "Accessibility", "Performance / responsiveness", '
                 '"Availability / reliability", "Supported devices and browsers", "Language / localisation", '
                 '"Security and privacy expectations"]}',
  'sort_order': 15,
  'is_active': 1},
 {'id': 116,
  'pillar_id': 1,
  'code': 'USR-15',
  'name': 'Volumes, Frequency and Timing',
  'description': 'Capture the volume of transactions, frequency of activities, peak periods, processing '
                 'windows, and timing expectations associated with business operations.',
  'question': 'How frequently does the process occur, what volumes are involved, and are there specific '
              'timing requirements?',
  'why_it_matters': 'Provides operational context for workload estimation and solution planning.',
  'priority': 'medium',
  'readiness_required_count': 1,
  'feeds_details': 'User Discovery Agent',
  'config_json': '{"expected_information": ["Transaction or activity", "Volume", "Frequency", "Peak '
                 'periods", "Processing windows", "Timing / turnaround expectations", "Expected growth"]}',
  'sort_order': 16,
  'is_active': 1},
 {'id': 117,
  'pillar_id': 1,
  'code': 'USR-16',
  'name': 'User Working Context',
  'description': 'Understand the environment in which users perform their tasks, including devices, '
                 'locations, working conditions, and collaboration patterns.',
  'question': 'In what environments and working conditions do users perform their tasks?',
  'why_it_matters': "Helps shape a solution that fits users' actual working environments.",
  'priority': 'medium',
  'readiness_required_count': 1,
  'feeds_details': 'User Discovery Agent',
  'config_json': '{"expected_information": ["Devices used", "Locations (office, remote, field)", '
                 '"Connectivity", "Working conditions", "Collaboration patterns", "Tools used alongside"]}',
  'sort_order': 17,
  'is_active': 1},
 {'id': 118,
  'pillar_id': 1,
  'code': 'USR-18',
  'name': 'Domain Concepts and Terminology',
  'description': 'Capture business-specific terminology, domain concepts, definitions, and language commonly '
                 'used by stakeholders and users.',
  'question': 'What domain-specific terms, concepts, and definitions are important to understand?',
  'why_it_matters': 'Establishes a shared business vocabulary and reduces ambiguity during solution design.',
  'priority': 'medium',
  'readiness_required_count': 1,
  'feeds_details': 'User Discovery Agent',
  'config_json': '{"expected_information": ["Term", "Definition", "Synonyms / abbreviations", "Context where '
                 'it is used"]}',
  'sort_order': 18,
  'is_active': 1},
 {'id': 119,
  'pillar_id': 1,
  'code': 'USR-17',
  'name': 'Change Readiness and Adoption',
  'description': 'Assess user readiness for change, training expectations, adoption challenges, and '
                 'organizational factors that may influence implementation.',
  'question': 'How ready are users and the organization to adopt the proposed changes?',
  'why_it_matters': 'Helps identify adoption risks and plan appropriate change management activities.',
  'priority': 'medium',
  'readiness_required_count': 1,
  'feeds_details': 'User Discovery Agent',
  'config_json': '{"expected_information": ["Readiness level", "Training needs", "Adoption challenges / '
                 'resistance", "Change champions", "Communication needs", "Organisational factors"]}',
  'sort_order': 19,
  'is_active': 1}]

_REFERENCES = (
    ("context_checkpoint_mappings", "checkpoint_id"),
    ("project_checkpoint_answers", "checkpoint_id"),
    ("agent_run_checkpoints", "checkpoint_id"),
    ("artifact_section_checkpoints", "checkpoint_id"),
)


def upgrade() -> None:
    bind = op.get_bind()

    for checkpoint_id in OLD_SEEDED_IDS:
        unused = " AND ".join(
            f"NOT EXISTS (SELECT 1 FROM {table} WHERE {column} = :id)" for table, column in _REFERENCES
        )
        bind.execute(
            sa.text(f"DELETE FROM discovery_checkpoints WHERE id = :id AND {unused}"),
            {"id": checkpoint_id},
        )

    insert = sa.text(
        "INSERT INTO discovery_checkpoints (id, pillar_id, code, name, description, question, why_it_matters, "
        "priority, readiness_required_count, feeds_details, config_json, sort_order, is_active) "
        "SELECT :id, :pillar_id, :code, :name, :description, :question, :why_it_matters, :priority, "
        ":readiness_required_count, :feeds_details, :config_json, :sort_order, :is_active "
        "WHERE NOT EXISTS (SELECT 1 FROM discovery_checkpoints WHERE code = :code OR id = :id)"
    )
    for row in USER_CHECKPOINTS:
        bind.execute(insert, row)


def downgrade() -> None:
    # Data migration: the old seeded checkpoints are not restored.
    pass
