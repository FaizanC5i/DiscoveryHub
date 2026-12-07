"""Tech Discovery checkpoints TEC-01..TEC-18 under the TECH pillar (id 3).

Revision ID: 024_tech_checkpoints
Revises: 023_performance_indexes

Adds the 18 Tech Discovery checkpoints to discovery_checkpoints. Ids 301-318 follow the TECH id
range used by migration 007 (301-305 were the old Tech seeds, since removed by migration 022).

- Each TEC checkpoint is inserted when its code is missing. A database that already has it is left alone.
- Nothing is deleted. Downgrade does nothing, the same as migration 022.
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "024_tech_checkpoints"
down_revision: str | None = "023_performance_indexes"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

# Generated from discovery_checkpoints_merged_updated.json (TEC rows only).
# is_active, readiness_required_count and sort_order are converted to numbers. pillar_id is 3 (TECH).
TECH_CHECKPOINTS = [{'id': 301,
  'pillar_id': 3,
  'code': 'TEC-01',
  'name': 'Solution Architecture Assessment',
  'description': "Understand the solution's architectural approach, structural organization, and "
                 'major application components.',
  'question': 'What is the overall architecture of the solution and how are its major components '
              'organized?',
  'why_it_matters': 'Provides the baseline understanding of the system structure, component '
                    'ownership, dependencies, and architectural boundaries needed to assess change '
                    'impact, modernization options, and technical risks.',
  'priority': 'high',
  'readiness_required_count': 1,
  'feeds_details': 'TECH_AGENT — solution architecture, component inventory, and architecture '
                   'overview',
  'config_json': '{"expected_information": ["Architecture style or pattern (e.g., monolithic, '
                 'microservices, event-driven, serverless).", "Major application components, '
                 'services, and modules.", "Responsibilities and boundaries of each major '
                 'component.", "Relationships and dependencies between components.", "Deployment '
                 'and runtime organization of components."], "evidence_examples": ["Solution '
                 'architecture diagrams.", "Application component and service diagrams.", "System '
                 'design documents.", "Deployment architecture diagrams."]}',
  'sort_order': 1,
  'is_active': 1},
 {'id': 302,
  'pillar_id': 3,
  'code': 'TEC-02',
  'name': 'Technology Stack Assessment',
  'description': 'Identify the core technology stack used across application development and '
                 'runtime, including languages, frameworks, platforms, and supporting '
                 'technologies.',
  'question': 'What programming languages, frameworks, and technologies are used to build and '
              'operate the solution?',
  'why_it_matters': 'Establishes the technology baseline for assessing maintainability, '
                    'compatibility, skills requirements, upgrade paths, and technical constraints.',
  'priority': 'high',
  'readiness_required_count': 1,
  'feeds_details': 'TECH_AGENT — technology stack inventory and technology assessment',
  'config_json': '{"expected_information": ["Programming languages used across application '
                 'components.", "Application frameworks and libraries.", "Frontend, backend, and '
                 'mobile development technologies, where applicable.", "Runtime environments and '
                 'platform technologies.", "Third-party packages and technology dependencies."], '
                 '"evidence_examples": ["Technology stack documentation.", "Source code '
                 'repositories and project configuration files.", "Dependency and package '
                 'manifests.", "Build and runtime configuration files."]}',
  'sort_order': 2,
  'is_active': 1},
 {'id': 303,
  'pillar_id': 3,
  'code': 'TEC-03',
  'name': 'Third-Party Dependency Assessment',
  'description': 'Identify external software dependencies and assess their role in the solution.',
  'question': 'What third-party software libraries, packages, and services does the solution '
              'depend on?',
  'why_it_matters': 'Highlights supply-chain, licensing, supportability, vulnerability, '
                    'compatibility, and vendor-dependency risks that may affect the solution.',
  'priority': 'high',
  'readiness_required_count': 1,
  'feeds_details': 'TECH_AGENT — third-party dependency inventory and dependency risk assessment',
  'config_json': '{"expected_information": ["Third-party libraries, packages, and SDKs.", '
                 '"Commercial and open-source software dependencies.", "External runtime and '
                 'platform dependencies.", "Dependency versions and licensing considerations.", '
                 '"Critical dependencies and potential risks."], "evidence_examples": ["Dependency '
                 'manifests.", "Software bill of materials (SBOM).", "Package manager '
                 'configuration files.", "Third-party licensing documentation."]}',
  'sort_order': 3,
  'is_active': 1},
 {'id': 304,
  'pillar_id': 3,
  'code': 'TEC-04',
  'name': 'Authentication Mechanisms Assessment',
  'description': 'Understand the authentication mechanisms used to verify the identity of users, '
                 'applications, and external systems.',
  'question': 'How do users and systems authenticate when accessing the solution?',
  'why_it_matters': 'Clarifies how identities are verified and helps identify authentication gaps, '
                    'integration dependencies, and risks to account and system access.',
  'priority': 'high',
  'readiness_required_count': 1,
  'feeds_details': 'TECH_AGENT — authentication flows, identity providers, and token/session '
                   'management',
  'config_json': '{"expected_information": ["User authentication methods.", "Service-to-service '
                 'authentication mechanisms.", "Identity providers and authentication platforms.", '
                 '"Single sign-on (SSO) and multi-factor authentication (MFA) support.", "Session '
                 'and token management mechanisms."], "evidence_examples": ["Authentication '
                 'architecture diagrams.", "Identity provider configuration.", "Authentication '
                 'service documentation.", "SSO and MFA configuration documents."]}',
  'sort_order': 4,
  'is_active': 1},
 {'id': 305,
  'pillar_id': 3,
  'code': 'TEC-05',
  'name': 'Authorization and Access Control Assessment',
  'description': 'Understand how the solution controls access to application features, data, and '
                 'resources.',
  'question': 'How are permissions and access rights managed across the solution?',
  'why_it_matters': 'Shows whether users and systems receive only the access they require, and '
                    'helps identify privilege-escalation, excessive-access, and access-governance '
                    'risks.',
  'priority': 'high',
  'readiness_required_count': 1,
  'feeds_details': 'TECH_AGENT — authorization model, roles, permissions, and access lifecycle',
  'config_json': '{"expected_information": ["Role-based or attribute-based access control '
                 'mechanisms.", "User roles, groups, and permission definitions.", "Resource-level '
                 'and function-level access restrictions.", "Administrative access and privilege '
                 'management.", "Access provisioning and revocation processes."], '
                 '"evidence_examples": ["Role and permission matrices.", "Authorization '
                 'configuration files.", "Access control policies.", "User and administrator '
                 'access documentation."]}',
  'sort_order': 5,
  'is_active': 1},
 {'id': 306,
  'pillar_id': 3,
  'code': 'TEC-06',
  'name': 'Encryption Standards Assessment',
  'description': 'Identify encryption mechanisms used to protect data during transmission and '
                 'storage.',
  'question': 'How is sensitive information encrypted across the solution?',
  'why_it_matters': 'Establishes whether sensitive data is adequately protected and surfaces '
                    'weaknesses in encryption coverage, key handling, and certificate lifecycle '
                    'management.',
  'priority': 'high',
  'readiness_required_count': 1,
  'feeds_details': 'TECH_AGENT — data encryption, cryptographic key management, and certificates',
  'config_json': '{"expected_information": ["Encryption standards and algorithms.", "Data-at-rest '
                 'encryption mechanisms.", "Data-in-transit encryption mechanisms.", "Key '
                 'management and rotation practices.", "Certificate management processes."], '
                 '"evidence_examples": ["Encryption architecture documentation.", "TLS and '
                 'certificate configurations.", "Key management service configurations.", '
                 '"Database and storage encryption settings."]}',
  'sort_order': 6,
  'is_active': 1},
 {'id': 307,
  'pillar_id': 3,
  'code': 'TEC-07',
  'name': 'Security Monitoring and Audit Assessment',
  'description': 'Understand the mechanisms used to detect, record, investigate, and respond to '
                 'security-related events.',
  'question': 'How are security events and activities monitored and audited within the solution?',
  'why_it_matters': "Demonstrates the solution's ability to detect suspicious activity, support "
                    'investigations, maintain accountability, and respond to security incidents.',
  'priority': 'high',
  'readiness_required_count': 1,
  'feeds_details': 'TECH_AGENT — security logging, monitoring, vulnerability management, and '
                   'incident response',
  'config_json': '{"expected_information": ["Security logging and audit trail capabilities.", '
                 '"Security monitoring and alerting tools.", "Intrusion and threat detection '
                 'mechanisms.", "Vulnerability assessment and remediation processes.", "Security '
                 'incident response procedures."], "evidence_examples": ["Security monitoring '
                 'architecture.", "Audit logging configurations.", "SIEM and threat detection '
                 'configurations.", "Security incident response documentation."]}',
  'sort_order': 7,
  'is_active': 1},
 {'id': 308,
  'pillar_id': 3,
  'code': 'TEC-08',
  'name': 'Regulatory Compliance Assessment',
  'description': 'Identify applicable regulatory frameworks, industry standards, and technical '
                 'compliance obligations.',
  'question': 'What regulatory and industry compliance requirements apply to the solution?',
  'why_it_matters': 'Helps establish mandatory controls and assurance requirements, and exposes '
                    'compliance gaps that could create legal, operational, or customer risks.',
  'priority': 'high',
  'readiness_required_count': 1,
  'feeds_details': 'TECH_AGENT — regulatory obligations, compliance controls, and audit gaps',
  'config_json': '{"expected_information": ["Applicable regulatory frameworks and standards.", '
                 '"Industry-specific compliance requirements.", "Technical controls required for '
                 'compliance.", "Compliance assessment and audit processes.", "Known compliance '
                 'gaps or outstanding obligations."], "evidence_examples": ["Compliance assessment '
                 'reports.", "Audit findings.", "Regulatory compliance documentation.", "Security '
                 'and compliance control matrices."]}',
  'sort_order': 8,
  'is_active': 1},
 {'id': 309,
  'pillar_id': 3,
  'code': 'TEC-09',
  'name': 'External System Integration Inventory',
  'description': 'Identify external applications, platforms, and services that exchange '
                 'information or interact with the solution.',
  'question': 'Which external systems and services does the solution integrate with?',
  'why_it_matters': 'Creates a clear integration inventory for understanding dependencies, '
                    'ownership, operational exposure, and the impact of changes to connected '
                    'systems.',
  'priority': 'high',
  'readiness_required_count': 1,
  'feeds_details': 'TECH_AGENT — external system inventory, integration ownership, and criticality',
  'config_json': '{"expected_information": ["External systems and service providers.", "Purpose of '
                 'each integration.", "Business and technical owners of integrated systems.", '
                 '"Direction of information exchange.", "Criticality of each integration."], '
                 '"evidence_examples": ["System context diagrams.", "Integration architecture '
                 'diagrams.", "Interface inventories.", "External system documentation."]}',
  'sort_order': 9,
  'is_active': 1},
 {'id': 310,
  'pillar_id': 3,
  'code': 'TEC-10',
  'name': 'API Contract and Protocol Assessment',
  'description': 'Understand the technical interfaces, communication protocols, and data exchange '
                 'contracts used by the solution.',
  'question': 'What interface protocols and API contracts are used for system integrations?',
  'why_it_matters': 'Clarifies how systems communicate and exchange data, supporting integration '
                    'design, compatibility assessment, and change-impact analysis.',
  'priority': 'high',
  'readiness_required_count': 1,
  'feeds_details': 'TECH_AGENT — API inventory, interface contracts, protocols, and versioning',
  'config_json': '{"expected_information": ["Integration protocols (e.g., REST, SOAP, GraphQL, '
                 'messaging).", "API specifications and endpoint definitions.", "Request and '
                 'response structures.", "Data formats and serialization standards.", "API '
                 'versioning and compatibility practices."], "evidence_examples": ["OpenAPI or '
                 'Swagger specifications.", "API documentation.", "Interface contract '
                 'definitions.", "Messaging and protocol configuration files."]}',
  'sort_order': 10,
  'is_active': 1},
 {'id': 311,
  'pillar_id': 3,
  'code': 'TEC-11',
  'name': 'Integration Failure Handling Assessment',
  'description': 'Assess the mechanisms used to manage integration failures and maintain reliable '
                 'communication with external systems.',
  'question': 'How does the solution handle failures and disruptions in external system '
              'integrations?',
  'why_it_matters': 'Shows how resilient integrations are and helps identify risks such as '
                    'repeated failures, message loss, cascading outages, and poor error '
                    'visibility.',
  'priority': 'high',
  'readiness_required_count': 1,
  'feeds_details': 'TECH_AGENT — integration resilience, retries, error handling, and failure '
                   'monitoring',
  'config_json': '{"expected_information": ["Retry and timeout mechanisms.", "Error handling and '
                 'exception management.", "Circuit breaker and fallback mechanisms.", "Message '
                 'queuing and dead-letter handling.", "Integration failure monitoring and '
                 'alerting."], "evidence_examples": ["Integration error-handling documentation.", '
                 '"API gateway configurations.", "Messaging platform configurations.", '
                 '"Integration monitoring dashboards."]}',
  'sort_order': 11,
  'is_active': 1},
 {'id': 312,
  'pillar_id': 3,
  'code': 'TEC-12',
  'name': 'Infrastructure Hosting Assessment',
  'description': 'Understand the hosting environment and infrastructure platforms supporting the '
                 'solution.',
  'question': "Where and how is the solution's infrastructure hosted?",
  'why_it_matters': 'Establishes the infrastructure baseline and helps assess hosting '
                    'dependencies, operational responsibilities, portability, and infrastructure '
                    'constraints.',
  'priority': 'high',
  'readiness_required_count': 1,
  'feeds_details': 'TECH_AGENT — hosting model, infrastructure services, and provisioning approach',
  'config_json': '{"expected_information": ["Cloud, on-premises, or hybrid hosting model.", "Cloud '
                 'providers and infrastructure services.", "Compute, storage, and database hosting '
                 'platforms.", "Containerization and orchestration technologies.", "Infrastructure '
                 'provisioning and management approach."], "evidence_examples": ["Infrastructure '
                 'architecture diagrams.", "Cloud environment documentation.", '
                 '"Infrastructure-as-code files.", "Hosting and deployment documentation."]}',
  'sort_order': 12,
  'is_active': 1},
 {'id': 313,
  'pillar_id': 3,
  'code': 'TEC-13',
  'name': 'Network Architecture Assessment',
  'description': 'Understand the network topology and connectivity mechanisms supporting '
                 'communication between application components and external systems.',
  'question': "How is network connectivity structured across the solution's infrastructure?",
  'why_it_matters': 'Reveals connectivity and network-security boundaries, helping assess '
                    'exposure, segmentation, communication dependencies, and infrastructure change '
                    'impacts.',
  'priority': 'high',
  'readiness_required_count': 1,
  'feeds_details': 'TECH_AGENT — network topology, segmentation, routing, and connectivity '
                   'controls',
  'config_json': '{"expected_information": ["Network topology and segmentation.", "Virtual '
                 'networks, subnets, and routing configuration.", "Firewalls, gateways, and load '
                 'balancers.", "Private and public network connectivity.", "Network access '
                 'restrictions and connectivity dependencies."], "evidence_examples": ["Network '
                 'architecture diagrams.", "Firewall and routing configurations.", "VPC or virtual '
                 'network documentation.", "Network security policies."]}',
  'sort_order': 13,
  'is_active': 1},
 {'id': 314,
  'pillar_id': 3,
  'code': 'TEC-14',
  'name': 'Application Performance Assessment',
  'description': 'Assess application performance characteristics, monitoring practices, and known '
                 'performance constraints.',
  'question': 'How is the performance of the solution measured and what performance bottlenecks '
              'have been identified?',
  'why_it_matters': 'Identifies performance risks and establishes evidence for prioritizing '
                    'optimization and evaluating whether the solution meets user and operational '
                    'expectations.',
  'priority': 'high',
  'readiness_required_count': 1,
  'feeds_details': 'TECH_AGENT — performance metrics, observability, bottlenecks, and optimization',
  'config_json': '{"expected_information": ["Application response time and throughput.", '
                 '"Performance monitoring and observability tools.", "Resource utilization '
                 'patterns.", "Identified performance bottlenecks.", "Performance testing results '
                 'and optimization practices."], "evidence_examples": ["Performance test '
                 'reports.", "Application monitoring dashboards.", "APM configurations.", '
                 '"Performance tuning documentation."]}',
  'sort_order': 14,
  'is_active': 1},
 {'id': 315,
  'pillar_id': 3,
  'code': 'TEC-15',
  'name': 'Scalability Strategy Assessment',
  'description': "Understand the solution's ability to handle increasing users, transactions, data "
                 'volumes, and processing demands.',
  'question': 'How does the solution scale to accommodate changes in workload and demand?',
  'why_it_matters': 'Shows whether the architecture can handle future demand and helps identify '
                    'capacity constraints, scaling costs, and potential bottlenecks.',
  'priority': 'medium',
  'readiness_required_count': 1,
  'feeds_details': 'TECH_AGENT — scaling mechanisms, capacity planning, and scalability '
                   'constraints',
  'config_json': '{"expected_information": ["Horizontal and vertical scaling mechanisms.", '
                 '"Auto-scaling configurations.", "Load distribution and balancing strategies.", '
                 '"Capacity planning practices.", "Known scalability constraints."], '
                 '"evidence_examples": ["Scalability architecture diagrams.", "Auto-scaling '
                 'configurations.", "Capacity planning reports.", "Load and stress testing '
                 'results."]}',
  'sort_order': 15,
  'is_active': 1},
 {'id': 316,
  'pillar_id': 3,
  'code': 'TEC-16',
  'name': 'Service Availability Assessment',
  'description': 'Understand the expected availability of the solution and the mechanisms used to '
                 'measure service uptime.',
  'question': 'What availability and uptime targets are defined for the solution?',
  'why_it_matters': 'Establishes service reliability expectations and provides a basis for '
                    'assessing whether operational performance meets agreed commitments.',
  'priority': 'high',
  'readiness_required_count': 1,
  'feeds_details': 'TECH_AGENT — availability targets, SLAs/SLOs, uptime monitoring, and outage '
                   'history',
  'config_json': '{"expected_information": ["Defined availability and uptime targets.", '
                 '"Service-level agreements (SLAs) and service-level objectives (SLOs).", '
                 '"Availability monitoring and reporting.", "Planned maintenance and downtime '
                 'windows.", "Historical availability and outage records."], "evidence_examples": '
                 '["SLA and SLO documentation.", "Availability monitoring dashboards.", "Service '
                 'uptime reports.", "Incident and outage records."]}',
  'sort_order': 16,
  'is_active': 1},
 {'id': 317,
  'pillar_id': 3,
  'code': 'TEC-17',
  'name': 'Fault Tolerance and Resilience Assessment',
  'description': 'Assess the architectural mechanisms that enable the solution to tolerate '
                 'component failures and recover normal operations.',
  'question': 'How does the solution maintain operations when infrastructure or application '
              'components fail?',
  'why_it_matters': 'Identifies weaknesses that could cause service disruption and shows how '
                    'effectively the solution contains failures and continues operating.',
  'priority': 'high',
  'readiness_required_count': 1,
  'feeds_details': 'TECH_AGENT — high availability, redundancy, failover, and resilience risks',
  'config_json': '{"expected_information": ["Redundancy and failover mechanisms.", '
                 '"High-availability architecture.", "Fault isolation and recovery mechanisms.", '
                 '"Resilience and failure testing practices.", "Identified single points of '
                 'failure."], "evidence_examples": ["High-availability architecture diagrams.", '
                 '"Failover configuration documentation.", "Resilience testing reports.", '
                 '"Infrastructure redundancy documentation."]}',
  'sort_order': 17,
  'is_active': 1},
 {'id': 318,
  'pillar_id': 3,
  'code': 'TEC-18',
  'name': 'Backup and Disaster Recovery Assessment',
  'description': 'Understand backup practices and disaster recovery capabilities for restoring the '
                 'solution after infrastructure failures, data loss, or major incidents.',
  'question': "How are the solution's systems and data backed up and recovered following a major "
              'disruption?',
  'why_it_matters': 'Determines whether the solution can recover data and restore critical '
                    'services within acceptable time and data-loss limits after a major '
                    'disruption.',
  'priority': 'high',
  'readiness_required_count': 1,
  'feeds_details': 'TECH_AGENT — backup policies, RTO/RPO, disaster recovery, and recovery testing',
  'config_json': '{"expected_information": ["Backup frequency, scope, and retention.", "Backup '
                 'storage and protection mechanisms.", "Recovery time objective (RTO) and recovery '
                 'point objective (RPO).", "Disaster recovery architecture and procedures.", '
                 '"Backup restoration and disaster recovery testing practices."], '
                 '"evidence_examples": ["Backup policies and schedules.", "Disaster recovery '
                 'plans.", "Recovery test reports.", "Backup infrastructure configurations."]}',
  'sort_order': 18,
  'is_active': 1}]


def upgrade() -> None:
    bind = op.get_bind()
    insert = sa.text(
        "INSERT INTO discovery_checkpoints (id, pillar_id, code, name, description, question, why_it_matters, "
        "priority, readiness_required_count, feeds_details, config_json, sort_order, is_active) "
        "SELECT :id, :pillar_id, :code, :name, :description, :question, :why_it_matters, :priority, "
        ":readiness_required_count, :feeds_details, :config_json, :sort_order, :is_active "
        "WHERE NOT EXISTS (SELECT 1 FROM discovery_checkpoints WHERE code = :code OR id = :id)"
    )
    for row in TECH_CHECKPOINTS:
        bind.execute(insert, row)


def downgrade() -> None:
    # Data migration: the inserted rows are not removed.
    pass
