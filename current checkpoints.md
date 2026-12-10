# Current Discovery Checkpoints

Exported from the `discovery_checkpoints` table. Total: 55 checkpoints.

## User Discovery

| Code | Name | Priority | Required answers | Feeds | Active | Question |
| --- | --- | --- | --- | --- | --- | --- |
| USR-01 | Problem Statement | critical | 1 | User Discovery Agent | yes | What problem are we trying to solve, and why does it need to be addressed? |
| USR-02 | Business Objectives | critical | 1 | User Discovery Agent | yes | What business objectives should this initiative accomplish? |
| USR-03 | Functional User Needs and Priorities | critical | 1 | User Discovery Agent | yes | What functionalities do users need, and which requirements should be prioritized? |
| USR-07 | Out-of-Scope Boundaries | critical | 1 | User Discovery Agent | yes | What is explicitly outside the scope of this initiative? |
| USR-08 | Success Criteria and KPIs | critical | 1 | User Discovery Agent | yes | How will we measure and determine the success of this initiative? |
| USR-04 | Current-State Process Flow | critical | 1 | User Discovery Agent | yes | How does the current process work from beginning to end? |
| USR-05 | User Groups and Roles | critical | 1 | User Discovery Agent | yes | Who are the different user groups, and what roles and responsibilities do they have? |
| USR-06 | Pain Points and Business Impact | critical | 1 | User Discovery Agent | yes | What challenges do users experience, and how do these affect the business? |
| USR-09 | Stakeholders and Sponsors | critical | 1 | User Discovery Agent | yes | Who are the key stakeholders and sponsors involved in this initiative? |
| USR-10 | Decision Rights and Sign-off | high | 1 | User Discovery Agent | yes | Who has the authority to make decisions and approve project deliverables? |
| USR-11 | Business Constraints and Assumptions | high | 1 | User Discovery Agent | yes | What business constraints, assumptions, or dependencies could affect this initiative? |
| USR-12 | In-Process Approvals and Controls | high | 1 | User Discovery Agent | yes | What approvals, validations, or controls are required during the process? |
| USR-19 | Open Questions and Unknowns | high | 1 | User Discovery Agent | yes | What information is currently unknown or requires further clarification? |
| USR-14 | Exceptions and Escalations | medium | 1 | User Discovery Agent | yes | What happens when the normal process cannot be completed or an exception occurs? |
| USR-13 | Non-Functional Expectations and Experience Standards | medium | 1 | User Discovery Agent | yes | What non-functional expectations and experience standards should the solution meet? |
| USR-15 | Volumes, Frequency and Timing | medium | 1 | User Discovery Agent | yes | How frequently does the process occur, what volumes are involved, and are there specific timing requirements? |
| USR-16 | User Working Context | medium | 1 | User Discovery Agent | yes | In what environments and working conditions do users perform their tasks? |
| USR-18 | Domain Concepts and Terminology | medium | 1 | User Discovery Agent | yes | What domain-specific terms, concepts, and definitions are important to understand? |
| USR-17 | Change Readiness and Adoption | medium | 1 | User Discovery Agent | yes | How ready are users and the organization to adopt the proposed changes? |
## Data Discovery

| Code | Name | Priority | Required answers | Feeds | Active | Question |
| --- | --- | --- | --- | --- | --- | --- |
| DAT-01 | Data Source Inventory | critical | 1 | Provides DATA_AGENT with an inventory of internal and external data sources, their purpose, and their role in the application. | yes | What data sources are currently used by the application? |
| DAT-02 | Data Ownership and Stewardship Assessment | high | 1 | Provides DATA_AGENT with data ownership, stewardship responsibilities, and accountability information. | yes | Who is responsible for owning, managing, maintaining, and providing access to the application's data? |
| DAT-03 | Database Inventory and Configuration Survey | critical | 1 | Provides DATA_AGENT with database platforms, database types, and configuration details. | yes | What database platforms are used by the application, and how are they configured? |
| DAT-04 | Data Schema and Structure Assessment | critical | 1 | Provides DATA_AGENT with database schema information, structural definitions, and data organization details. | yes | How is the application's data structured and organized within its databases? |
| DAT-05 | Business Data Entity Identification | critical | 1 | Provides DATA_AGENT with core business entities, their definitions, attributes, and business significance. | yes | What are the core business entities represented in the application's data model? |
| DAT-06 | Data Relationships and Dependency Assessment | high | 1 | Provides DATA_AGENT with entity relationships, dependencies, and data integrity requirements. | yes | How are the application's data entities related to and dependent on one another? |
| DAT-07 | Data Classification and Sensitivity Assessment | critical | 1 | Provides DATA_AGENT with data classification categories, sensitivity levels, and handling requirements. | yes | How is the application's data classified based on its sensitivity and business importance? |
| DAT-08 | Data Volume and Growth Assessment | high | 1 | Provides DATA_AGENT with current data volumes, growth patterns, and expected capacity requirements. | yes | What volumes of data does the application currently handle, and how are those volumes expected to grow? |
| DAT-09 | Data Characteristics and Update Frequency Assessment | high | 1 | Provides DATA_AGENT with data characteristics, update patterns, and freshness requirements. | yes | What are the characteristics of the application's data, and how frequently is it created, updated, or refreshed? |
| DAT-10 | Data Ingestion and Acquisition Assessment | critical | 1 | Provides DATA_AGENT with data ingestion methods, source connections, and acquisition workflows. | yes | How is data acquired and ingested into the application from its various sources? |
| DAT-11 | Data Transformation and Processing Assessment | critical | 1 | Provides DATA_AGENT with data transformation workflows, processing logic, calculations, and business rules. | yes | What transformations and processing activities are performed on data after it is acquired? |
| DAT-12 | Data Movement and Synchronization Assessment | high | 1 | Provides DATA_AGENT with data movement patterns, synchronization mechanisms, and consistency requirements. | yes | How does data move between application components and external systems, and how is synchronization maintained? |
| DAT-13 | Data Storage and Repository Assessment | critical | 1 | Provides DATA_AGENT with storage locations, repository types, and their intended usage. | yes | Where is application data stored, and what storage repositories are used for different types of data? |
| DAT-14 | Data Retention and Archival Assessment | high | 1 | Provides DATA_AGENT with data retention periods, archival mechanisms, and data lifecycle policies. | yes | How long is application data retained, and what processes govern its archival and deletion? |
| DAT-15 | Data Quality and Validation Assessment | high | 1 | Provides DATA_AGENT with data quality dimensions, validation rules, known issues, and quality monitoring practices. | yes | How is data quality measured, validated, and maintained across the application? |
| DAT-16 | Data Access and Consumption Assessment | high | 1 | Provides DATA_AGENT with data access patterns, query mechanisms, consumers, and data usage requirements. | yes | How is application data accessed, retrieved, shared, and consumed by users and other systems? |
| DAT-17 | Data Security and Privacy Assessment | critical | 1 | Provides DATA_AGENT with data protection controls, privacy requirements, and security mechanisms. | yes | What security and privacy controls are implemented to protect application data? |
| DAT-18 | Data Governance and Migration Assessment | high | 1 | Provides DATA_AGENT with data governance practices, migration requirements, and data transition considerations. | yes | What data governance practices are followed, and what requirements must be considered when migrating existing data to new systems? |
## Tech Discovery

| Code | Name | Priority | Required answers | Feeds | Active | Question |
| --- | --- | --- | --- | --- | --- | --- |
| TEC-01 | Solution Architecture Assessment | high | 1 | TECH_AGENT — solution architecture, component inventory, and architecture overview | yes | What is the overall architecture of the solution and how are its major components organized? |
| TEC-02 | Technology Stack Assessment | high | 1 | TECH_AGENT — technology stack inventory and technology assessment | yes | What programming languages, frameworks, and technologies are used to build and operate the solution? |
| TEC-03 | Third-Party Dependency Assessment | high | 1 | TECH_AGENT — third-party dependency inventory and dependency risk assessment | yes | What third-party software libraries, packages, and services does the solution depend on? |
| TEC-04 | Authentication Mechanisms Assessment | high | 1 | TECH_AGENT — authentication flows, identity providers, and token/session management | yes | How do users and systems authenticate when accessing the solution? |
| TEC-05 | Authorization and Access Control Assessment | high | 1 | TECH_AGENT — authorization model, roles, permissions, and access lifecycle | yes | How are permissions and access rights managed across the solution? |
| TEC-06 | Encryption Standards Assessment | high | 1 | TECH_AGENT — data encryption, cryptographic key management, and certificates | yes | How is sensitive information encrypted across the solution? |
| TEC-07 | Security Monitoring and Audit Assessment | high | 1 | TECH_AGENT — security logging, monitoring, vulnerability management, and incident response | yes | How are security events and activities monitored and audited within the solution? |
| TEC-08 | Regulatory Compliance Assessment | high | 1 | TECH_AGENT — regulatory obligations, compliance controls, and audit gaps | yes | What regulatory and industry compliance requirements apply to the solution? |
| TEC-09 | External System Integration Inventory | high | 1 | TECH_AGENT — external system inventory, integration ownership, and criticality | yes | Which external systems and services does the solution integrate with? |
| TEC-10 | API Contract and Protocol Assessment | high | 1 | TECH_AGENT — API inventory, interface contracts, protocols, and versioning | yes | What interface protocols and API contracts are used for system integrations? |
| TEC-11 | Integration Failure Handling Assessment | high | 1 | TECH_AGENT — integration resilience, retries, error handling, and failure monitoring | yes | How does the solution handle failures and disruptions in external system integrations? |
| TEC-12 | Infrastructure Hosting Assessment | high | 1 | TECH_AGENT — hosting model, infrastructure services, and provisioning approach | yes | Where and how is the solution's infrastructure hosted? |
| TEC-13 | Network Architecture Assessment | high | 1 | TECH_AGENT — network topology, segmentation, routing, and connectivity controls | yes | How is network connectivity structured across the solution's infrastructure? |
| TEC-14 | Application Performance Assessment | high | 1 | TECH_AGENT — performance metrics, observability, bottlenecks, and optimization | yes | How is the performance of the solution measured and what performance bottlenecks have been identified? |
| TEC-15 | Scalability Strategy Assessment | medium | 1 | TECH_AGENT — scaling mechanisms, capacity planning, and scalability constraints | yes | How does the solution scale to accommodate changes in workload and demand? |
| TEC-16 | Service Availability Assessment | high | 1 | TECH_AGENT — availability targets, SLAs/SLOs, uptime monitoring, and outage history | yes | What availability and uptime targets are defined for the solution? |
| TEC-17 | Fault Tolerance and Resilience Assessment | high | 1 | TECH_AGENT — high availability, redundancy, failover, and resilience risks | yes | How does the solution maintain operations when infrastructure or application components fail? |
| TEC-18 | Backup and Disaster Recovery Assessment | high | 1 | TECH_AGENT — backup policies, RTO/RPO, disaster recovery, and recovery testing | yes | How are the solution's systems and data backed up and recovered following a major disruption? |

## Details

### USR-01 - Problem Statement

- **Pillar:** User Discovery
- **Priority:** critical
- **Question:** What problem are we trying to solve, and why does it need to be addressed?
- **Why it matters:** Establishes a shared understanding of the problem and aligns the discovery process.
- **Description:** Define the core business problem, the challenges being addressed, and the reason the initiative is required.

### USR-02 - Business Objectives

- **Pillar:** User Discovery
- **Priority:** critical
- **Question:** What business objectives should this initiative accomplish?
- **Why it matters:** Ensures the proposed solution aligns with organizational goals.
- **Description:** Identify the business goals and outcomes the initiative intends to achieve.

### USR-03 - Functional User Needs and Priorities

- **Pillar:** User Discovery
- **Priority:** critical
- **Question:** What functionalities do users need, and which requirements should be prioritized?
- **Why it matters:** Defines the functional expectations and helps prioritize solution capabilities.
- **Description:** Capture the functional needs of users, expected system capabilities, and the relative importance of each requirement.

### USR-07 - Out-of-Scope Boundaries

- **Pillar:** User Discovery
- **Priority:** critical
- **Question:** What is explicitly outside the scope of this initiative?
- **Why it matters:** Prevents scope creep and establishes clear project boundaries.
- **Description:** Identify activities, features, processes, and requirements explicitly excluded from the initiative.

### USR-08 - Success Criteria and KPIs

- **Pillar:** User Discovery
- **Priority:** critical
- **Question:** How will we measure and determine the success of this initiative?
- **Why it matters:** Establishes measurable outcomes for evaluating solution effectiveness.
- **Description:** Define measurable indicators and acceptance criteria that will determine whether the initiative achieves its intended outcomes.

### USR-04 - Current-State Process Flow

- **Pillar:** User Discovery
- **Priority:** critical
- **Question:** How does the current process work from beginning to end?
- **Why it matters:** Provides visibility into existing workflows and establishes a baseline for improvement.
- **Description:** Document the existing business processes, activities, sequence of steps, handoffs, and interactions involved in completing tasks.

### USR-05 - User Groups and Roles

- **Pillar:** User Discovery
- **Priority:** critical
- **Question:** Who are the different user groups, and what roles and responsibilities do they have?
- **Why it matters:** Ensures the solution addresses the needs of all relevant user groups.
- **Description:** Identify the different user groups, their responsibilities, activities, and interactions with the existing or proposed system.

### USR-06 - Pain Points and Business Impact

- **Pillar:** User Discovery
- **Priority:** critical
- **Question:** What challenges do users experience, and how do these affect the business?
- **Why it matters:** Highlights improvement opportunities and establishes the business impact of existing problems.
- **Description:** Identify user frustrations, operational bottlenecks, inefficiencies, and their impact on business performance.

### USR-09 - Stakeholders and Sponsors

- **Pillar:** User Discovery
- **Priority:** critical
- **Question:** Who are the key stakeholders and sponsors involved in this initiative?
- **Why it matters:** Establishes stakeholder involvement, ownership, and organizational alignment.
- **Description:** Identify key stakeholders, project sponsors, decision-makers, and individuals who influence or are affected by the initiative.

### USR-10 - Decision Rights and Sign-off

- **Pillar:** User Discovery
- **Priority:** high
- **Question:** Who has the authority to make decisions and approve project deliverables?
- **Why it matters:** Clarifies accountability and prevents delays caused by unclear decision-making authority.
- **Description:** Identify individuals or groups authorized to make decisions, approve requirements, and provide formal sign-off.

### USR-11 - Business Constraints and Assumptions

- **Pillar:** User Discovery
- **Priority:** high
- **Question:** What business constraints, assumptions, or dependencies could affect this initiative?
- **Why it matters:** Identifies conditions that may influence project feasibility, planning, and execution.
- **Description:** Capture business rules, operational limitations, dependencies, assumptions, and conditions that may influence the initiative.

### USR-12 - In-Process Approvals and Controls

- **Pillar:** User Discovery
- **Priority:** high
- **Question:** What approvals, validations, or controls are required during the process?
- **Why it matters:** Ensures critical business controls and approval requirements are considered in the solution.
- **Description:** Identify approval stages, validation activities, authorization requirements, and control mechanisms embedded within business processes.

### USR-19 - Open Questions and Unknowns

- **Pillar:** User Discovery
- **Priority:** high
- **Question:** What information is currently unknown or requires further clarification?
- **Why it matters:** Makes discovery gaps visible and helps prioritize follow-up investigations.
- **Description:** Document unresolved questions, missing information, uncertainties, and areas requiring further investigation.

### USR-14 - Exceptions and Escalations

- **Pillar:** User Discovery
- **Priority:** medium
- **Question:** What happens when the normal process cannot be completed or an exception occurs?
- **Why it matters:** Ensures the solution accounts for real-world exceptions and escalation scenarios.
- **Description:** Identify exceptional scenarios, process deviations, failure conditions, and escalation paths used when standard workflows cannot be followed.

### USR-13 - Non-Functional Expectations and Experience Standards

- **Pillar:** User Discovery
- **Priority:** medium
- **Question:** What non-functional expectations and experience standards should the solution meet?
- **Why it matters:** Ensures the solution delivers an acceptable and consistent user experience beyond functional capabilities.
- **Description:** Capture expectations relating to usability, accessibility, responsiveness, reliability, and overall user experience.

### USR-15 - Volumes, Frequency and Timing

- **Pillar:** User Discovery
- **Priority:** medium
- **Question:** How frequently does the process occur, what volumes are involved, and are there specific timing requirements?
- **Why it matters:** Provides operational context for workload estimation and solution planning.
- **Description:** Capture the volume of transactions, frequency of activities, peak periods, processing windows, and timing expectations associated with business operations.

### USR-16 - User Working Context

- **Pillar:** User Discovery
- **Priority:** medium
- **Question:** In what environments and working conditions do users perform their tasks?
- **Why it matters:** Helps shape a solution that fits users' actual working environments.
- **Description:** Understand the environment in which users perform their tasks, including devices, locations, working conditions, and collaboration patterns.

### USR-18 - Domain Concepts and Terminology

- **Pillar:** User Discovery
- **Priority:** medium
- **Question:** What domain-specific terms, concepts, and definitions are important to understand?
- **Why it matters:** Establishes a shared business vocabulary and reduces ambiguity during solution design.
- **Description:** Capture business-specific terminology, domain concepts, definitions, and language commonly used by stakeholders and users.

### USR-17 - Change Readiness and Adoption

- **Pillar:** User Discovery
- **Priority:** medium
- **Question:** How ready are users and the organization to adopt the proposed changes?
- **Why it matters:** Helps identify adoption risks and plan appropriate change management activities.
- **Description:** Assess user readiness for change, training expectations, adoption challenges, and organizational factors that may influence implementation.

### DAT-01 - Data Source Inventory

- **Pillar:** Data Discovery
- **Priority:** critical
- **Question:** What data sources are currently used by the application?
- **Why it matters:** Understanding the data sources establishes where application data originates and identifies the systems and dependencies involved in data acquisition.
- **Description:** Identify all internal and external sources from which the application obtains data, including operational systems, third-party platforms, files, APIs, and external datasets.

### DAT-02 - Data Ownership and Stewardship Assessment

- **Pillar:** Data Discovery
- **Priority:** high
- **Question:** Who is responsible for owning, managing, maintaining, and providing access to the application's data?
- **Why it matters:** Clear ownership establishes accountability for data accuracy, availability, maintenance, and access decisions.
- **Description:** Identify the business and technical owners responsible for managing, maintaining, and providing access to application data.

### DAT-03 - Database Inventory and Configuration Survey

- **Pillar:** Data Discovery
- **Priority:** critical
- **Question:** What database platforms are used by the application, and how are they configured?
- **Why it matters:** Identifying database technologies and configurations helps establish the application's data infrastructure and its technical capabilities and limitations.
- **Description:** Identify the database platforms and their configurations, including relational databases, NoSQL databases, in-memory databases, and other structured storage mechanisms.

### DAT-04 - Data Schema and Structure Assessment

- **Pillar:** Data Discovery
- **Priority:** critical
- **Question:** How is the application's data structured and organized within its databases?
- **Why it matters:** Understanding schemas and structures helps identify how information is represented, organized, and maintained within the application.
- **Description:** Examine the database schemas and structures to understand how application data is organized and represented.

### DAT-05 - Business Data Entity Identification

- **Pillar:** Data Discovery
- **Priority:** critical
- **Question:** What are the core business entities represented in the application's data model?
- **Why it matters:** Identifying business entities establishes the key information concepts that support application functionality and business operations.
- **Description:** Identify the core business objects represented in the data model and their significance to application functionality.

### DAT-06 - Data Relationships and Dependency Assessment

- **Pillar:** Data Discovery
- **Priority:** high
- **Question:** How are the application's data entities related to and dependent on one another?
- **Why it matters:** Understanding data relationships helps establish referential integrity, identify dependencies, and assess the impact of changes across related data entities.
- **Description:** Identify relationships and dependencies between entities to understand data integrity, referential structures, and dependencies across business processes.

### DAT-07 - Data Classification and Sensitivity Assessment

- **Pillar:** Data Discovery
- **Priority:** critical
- **Question:** How is the application's data classified based on its sensitivity and business importance?
- **Why it matters:** Data classification helps determine the appropriate handling, protection, access, and compliance requirements for different types of information.
- **Description:** Identify data classification categories and the sensitivity levels assigned to different types of information.

### DAT-08 - Data Volume and Growth Assessment

- **Pillar:** Data Discovery
- **Priority:** high
- **Question:** What volumes of data does the application currently handle, and how are those volumes expected to grow?
- **Why it matters:** Understanding data volumes and growth helps determine storage capacity, processing requirements, and future infrastructure needs.
- **Description:** Establish the scale of data handled by the application and understand its expected growth over time.

### DAT-09 - Data Characteristics and Update Frequency Assessment

- **Pillar:** Data Discovery
- **Priority:** high
- **Question:** What are the characteristics of the application's data, and how frequently is it created, updated, or refreshed?
- **Why it matters:** Understanding data characteristics and update frequency helps establish data freshness expectations and determine appropriate processing patterns.
- **Description:** Understand the characteristics and update patterns of application data to identify freshness requirements and processing expectations.

### DAT-10 - Data Ingestion and Acquisition Assessment

- **Pillar:** Data Discovery
- **Priority:** critical
- **Question:** How is data acquired and ingested into the application from its various sources?
- **Why it matters:** Understanding ingestion mechanisms helps identify data acquisition dependencies, integration requirements, and potential bottlenecks in data intake.
- **Description:** Identify the mechanisms through which data enters the application, including APIs, file transfers, database connections, event streams, and manual uploads.

### DAT-11 - Data Transformation and Processing Assessment

- **Pillar:** Data Discovery
- **Priority:** critical
- **Question:** What transformations and processing activities are performed on data after it is acquired?
- **Why it matters:** Understanding data processing logic helps establish how raw data is converted into usable information and identifies critical business rules and processing dependencies.
- **Description:** Identify the processing logic applied to data after ingestion, including transformations, calculations, enrichment, aggregation, and business rules.

### DAT-12 - Data Movement and Synchronization Assessment

- **Pillar:** Data Discovery
- **Priority:** high
- **Question:** How does data move between application components and external systems, and how is synchronization maintained?
- **Why it matters:** Understanding data movement and synchronization helps identify consistency requirements, transfer dependencies, and risks of outdated or conflicting information.
- **Description:** Understand how data moves across systems and how consistency is maintained between different data repositories.

### DAT-13 - Data Storage and Repository Assessment

- **Pillar:** Data Discovery
- **Priority:** critical
- **Question:** Where is application data stored, and what storage repositories are used for different types of data?
- **Why it matters:** Identifying storage repositories helps establish where data resides, how it is organized, and which storage technologies support application operations.
- **Description:** Identify the storage repositories used by the application, including databases, data warehouses, data lakes, object storage, file systems, and caches.

### DAT-14 - Data Retention and Archival Assessment

- **Pillar:** Data Discovery
- **Priority:** high
- **Question:** How long is application data retained, and what processes govern its archival and deletion?
- **Why it matters:** Understanding retention and archival policies helps ensure data is maintained for the required period while managing storage costs and regulatory obligations.
- **Description:** Identify the retention periods and lifecycle policies governing application data throughout its storage lifecycle.

### DAT-15 - Data Quality and Validation Assessment

- **Pillar:** Data Discovery
- **Priority:** high
- **Question:** How is data quality measured, validated, and maintained across the application?
- **Why it matters:** Data quality directly affects the reliability of application outputs, business decisions, reporting, and downstream processing.
- **Description:** Identify the data quality rules, validation mechanisms, and known data issues that affect the accuracy and reliability of information.

### DAT-16 - Data Access and Consumption Assessment

- **Pillar:** Data Discovery
- **Priority:** high
- **Question:** How is application data accessed, retrieved, shared, and consumed by users and other systems?
- **Why it matters:** Understanding data consumption patterns helps identify access requirements, usage dependencies, and the ways data supports application features and external consumers.
- **Description:** Identify the ways in which data is retrieved, queried, presented, shared, and consumed across the application ecosystem.

### DAT-17 - Data Security and Privacy Assessment

- **Pillar:** Data Discovery
- **Priority:** critical
- **Question:** What security and privacy controls are implemented to protect application data?
- **Why it matters:** Understanding data security and privacy controls helps protect sensitive information from unauthorized access, exposure, misuse, and regulatory violations.
- **Description:** Identify the controls governing protection of sensitive information, including data encryption, masking, anonymization, and privacy compliance.

### DAT-18 - Data Governance and Migration Assessment

- **Pillar:** Data Discovery
- **Priority:** high
- **Question:** What data governance practices are followed, and what requirements must be considered when migrating existing data to new systems?
- **Why it matters:** Understanding governance and migration requirements helps establish data accountability and supports accurate, controlled, and reliable data transitions.
- **Description:** Identify data governance responsibilities and the requirements for transferring existing data into new systems or repositories. This checkpoint should be split into separate checkpoints if both areas are substantial in the source context.

### TEC-01 - Solution Architecture Assessment

- **Pillar:** Tech Discovery
- **Priority:** high
- **Question:** What is the overall architecture of the solution and how are its major components organized?
- **Why it matters:** Provides the baseline understanding of the system structure, component ownership, dependencies, and architectural boundaries needed to assess change impact, modernization options, and technical risks.
- **Description:** Understand the solution's architectural approach, structural organization, and major application components.

### TEC-02 - Technology Stack Assessment

- **Pillar:** Tech Discovery
- **Priority:** high
- **Question:** What programming languages, frameworks, and technologies are used to build and operate the solution?
- **Why it matters:** Establishes the technology baseline for assessing maintainability, compatibility, skills requirements, upgrade paths, and technical constraints.
- **Description:** Identify the core technology stack used across application development and runtime, including languages, frameworks, platforms, and supporting technologies.

### TEC-03 - Third-Party Dependency Assessment

- **Pillar:** Tech Discovery
- **Priority:** high
- **Question:** What third-party software libraries, packages, and services does the solution depend on?
- **Why it matters:** Highlights supply-chain, licensing, supportability, vulnerability, compatibility, and vendor-dependency risks that may affect the solution.
- **Description:** Identify external software dependencies and assess their role in the solution.

### TEC-04 - Authentication Mechanisms Assessment

- **Pillar:** Tech Discovery
- **Priority:** high
- **Question:** How do users and systems authenticate when accessing the solution?
- **Why it matters:** Clarifies how identities are verified and helps identify authentication gaps, integration dependencies, and risks to account and system access.
- **Description:** Understand the authentication mechanisms used to verify the identity of users, applications, and external systems.

### TEC-05 - Authorization and Access Control Assessment

- **Pillar:** Tech Discovery
- **Priority:** high
- **Question:** How are permissions and access rights managed across the solution?
- **Why it matters:** Shows whether users and systems receive only the access they require, and helps identify privilege-escalation, excessive-access, and access-governance risks.
- **Description:** Understand how the solution controls access to application features, data, and resources.

### TEC-06 - Encryption Standards Assessment

- **Pillar:** Tech Discovery
- **Priority:** high
- **Question:** How is sensitive information encrypted across the solution?
- **Why it matters:** Establishes whether sensitive data is adequately protected and surfaces weaknesses in encryption coverage, key handling, and certificate lifecycle management.
- **Description:** Identify encryption mechanisms used to protect data during transmission and storage.

### TEC-07 - Security Monitoring and Audit Assessment

- **Pillar:** Tech Discovery
- **Priority:** high
- **Question:** How are security events and activities monitored and audited within the solution?
- **Why it matters:** Demonstrates the solution's ability to detect suspicious activity, support investigations, maintain accountability, and respond to security incidents.
- **Description:** Understand the mechanisms used to detect, record, investigate, and respond to security-related events.

### TEC-08 - Regulatory Compliance Assessment

- **Pillar:** Tech Discovery
- **Priority:** high
- **Question:** What regulatory and industry compliance requirements apply to the solution?
- **Why it matters:** Helps establish mandatory controls and assurance requirements, and exposes compliance gaps that could create legal, operational, or customer risks.
- **Description:** Identify applicable regulatory frameworks, industry standards, and technical compliance obligations.

### TEC-09 - External System Integration Inventory

- **Pillar:** Tech Discovery
- **Priority:** high
- **Question:** Which external systems and services does the solution integrate with?
- **Why it matters:** Creates a clear integration inventory for understanding dependencies, ownership, operational exposure, and the impact of changes to connected systems.
- **Description:** Identify external applications, platforms, and services that exchange information or interact with the solution.

### TEC-10 - API Contract and Protocol Assessment

- **Pillar:** Tech Discovery
- **Priority:** high
- **Question:** What interface protocols and API contracts are used for system integrations?
- **Why it matters:** Clarifies how systems communicate and exchange data, supporting integration design, compatibility assessment, and change-impact analysis.
- **Description:** Understand the technical interfaces, communication protocols, and data exchange contracts used by the solution.

### TEC-11 - Integration Failure Handling Assessment

- **Pillar:** Tech Discovery
- **Priority:** high
- **Question:** How does the solution handle failures and disruptions in external system integrations?
- **Why it matters:** Shows how resilient integrations are and helps identify risks such as repeated failures, message loss, cascading outages, and poor error visibility.
- **Description:** Assess the mechanisms used to manage integration failures and maintain reliable communication with external systems.

### TEC-12 - Infrastructure Hosting Assessment

- **Pillar:** Tech Discovery
- **Priority:** high
- **Question:** Where and how is the solution's infrastructure hosted?
- **Why it matters:** Establishes the infrastructure baseline and helps assess hosting dependencies, operational responsibilities, portability, and infrastructure constraints.
- **Description:** Understand the hosting environment and infrastructure platforms supporting the solution.

### TEC-13 - Network Architecture Assessment

- **Pillar:** Tech Discovery
- **Priority:** high
- **Question:** How is network connectivity structured across the solution's infrastructure?
- **Why it matters:** Reveals connectivity and network-security boundaries, helping assess exposure, segmentation, communication dependencies, and infrastructure change impacts.
- **Description:** Understand the network topology and connectivity mechanisms supporting communication between application components and external systems.

### TEC-14 - Application Performance Assessment

- **Pillar:** Tech Discovery
- **Priority:** high
- **Question:** How is the performance of the solution measured and what performance bottlenecks have been identified?
- **Why it matters:** Identifies performance risks and establishes evidence for prioritizing optimization and evaluating whether the solution meets user and operational expectations.
- **Description:** Assess application performance characteristics, monitoring practices, and known performance constraints.

### TEC-15 - Scalability Strategy Assessment

- **Pillar:** Tech Discovery
- **Priority:** medium
- **Question:** How does the solution scale to accommodate changes in workload and demand?
- **Why it matters:** Shows whether the architecture can handle future demand and helps identify capacity constraints, scaling costs, and potential bottlenecks.
- **Description:** Understand the solution's ability to handle increasing users, transactions, data volumes, and processing demands.

### TEC-16 - Service Availability Assessment

- **Pillar:** Tech Discovery
- **Priority:** high
- **Question:** What availability and uptime targets are defined for the solution?
- **Why it matters:** Establishes service reliability expectations and provides a basis for assessing whether operational performance meets agreed commitments.
- **Description:** Understand the expected availability of the solution and the mechanisms used to measure service uptime.

### TEC-17 - Fault Tolerance and Resilience Assessment

- **Pillar:** Tech Discovery
- **Priority:** high
- **Question:** How does the solution maintain operations when infrastructure or application components fail?
- **Why it matters:** Identifies weaknesses that could cause service disruption and shows how effectively the solution contains failures and continues operating.
- **Description:** Assess the architectural mechanisms that enable the solution to tolerate component failures and recover normal operations.

### TEC-18 - Backup and Disaster Recovery Assessment

- **Pillar:** Tech Discovery
- **Priority:** high
- **Question:** How are the solution's systems and data backed up and recovered following a major disruption?
- **Why it matters:** Determines whether the solution can recover data and restore critical services within acceptable time and data-loss limits after a major disruption.
- **Description:** Understand backup practices and disaster recovery capabilities for restoring the solution after infrastructure failures, data loss, or major incidents.
