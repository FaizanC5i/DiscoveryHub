"""DATA Discovery checkpoints DAT-01..DAT-18 under the DATA pillar (id 2).

Revision ID: 026_data_checkpoints
Revises: 025_mapping_claim_time

Ids 201-218 follow the DATA range (USER uses 101-119, TECH uses 301-318). The ids 301-318 are
the TECH rows from migration 024, so DATA cannot reuse them.

- Each DAT checkpoint is inserted when its code or id is missing. A database that already has
  it is left alone.
- Nothing is deleted. Downgrade does nothing, the same as migrations 022 and 024.
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "026_data_checkpoints"
down_revision: str | None = "025_mapping_claim_time"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

# Generated from the DAT rows supplied for this migration. Validated: 18 unique codes DAT-01..DAT-18,
# sort_order 1..18, valid JSON config, all rows active, pillar_id 2 (DATA).
DATA_CHECKPOINTS = [{'id': 201,
  'pillar_id': 2,
  'code': 'DAT-01',
  'name': 'Data Source Inventory',
  'description': 'Identify all internal and external sources from which the application obtains data, '
                 'including operational systems, third-party platforms, files, APIs, and external datasets.',
  'question': 'What data sources are currently used by the application?',
  'why_it_matters': 'Understanding the data sources establishes where application data originates and '
                    'identifies the systems and dependencies involved in data acquisition.',
  'priority': 'critical',
  'readiness_required_count': 1,
  'feeds_details': 'Provides DATA_AGENT with an inventory of internal and external data sources, their '
                   'purpose, and their role in the application.',
  'config_json': '{"expected_information": ["Names of internal and external data sources.", "Purpose and '
                 'business function of each data source.", "Data source type, such as database, API, file, '
                 'or external platform.", "Systems or applications responsible for providing the data.", '
                 '"Dependencies between the application and identified data sources."], "evidence_examples": '
                 '["Data source inventory documents.", "System integration diagrams.", "API documentation.", '
                 '"Database connection configurations.", "Data flow diagrams."]}',
  'sort_order': 1,
  'is_active': True},
 {'id': 202,
  'pillar_id': 2,
  'code': 'DAT-02',
  'name': 'Data Ownership and Stewardship Assessment',
  'description': 'Identify the business and technical owners responsible for managing, maintaining, and '
                 'providing access to application data.',
  'question': 'Who is responsible for owning, managing, maintaining, and providing access to the '
              "application's data?",
  'why_it_matters': 'Clear ownership establishes accountability for data accuracy, availability, '
                    'maintenance, and access decisions.',
  'priority': 'high',
  'readiness_required_count': 1,
  'feeds_details': 'Provides DATA_AGENT with data ownership, stewardship responsibilities, and '
                   'accountability information.',
  'config_json': '{"expected_information": ["Business owners responsible for application data.", "Technical '
                 'teams responsible for data maintenance.", "Data steward roles and responsibilities.", '
                 '"Responsibilities for data updates and quality management.", "Processes for requesting and '
                 'approving data access.", "Ownership boundaries across systems or departments."], '
                 '"evidence_examples": ["Data ownership matrices.", "RACI charts.", "Data governance '
                 'policies.", "Organizational responsibility documents.", "Data access approval '
                 'procedures."]}',
  'sort_order': 2,
  'is_active': True},
 {'id': 203,
  'pillar_id': 2,
  'code': 'DAT-03',
  'name': 'Database Inventory and Configuration Survey',
  'description': 'Identify the database platforms and their configurations, including relational databases, '
                 'NoSQL databases, in-memory databases, and other structured storage mechanisms.',
  'question': 'What database platforms are used by the application, and how are they configured?',
  'why_it_matters': "Identifying database technologies and configurations helps establish the application's "
                    'data infrastructure and its technical capabilities and limitations.',
  'priority': 'critical',
  'readiness_required_count': 1,
  'feeds_details': 'Provides DATA_AGENT with database platforms, database types, and configuration details.',
  'config_json': '{"expected_information": ["Names and types of database platforms.", "Database technology '
                 'and version information.", "Database hosting and deployment configurations.", "Database '
                 'instances and environments.", "High-availability or replication configurations.", '
                 '"Relevant database capacity and configuration settings."], "evidence_examples": ["Database '
                 'architecture diagrams.", "Database configuration files.", "Database administration '
                 'documents.", "Infrastructure deployment configurations.", "Database platform '
                 'inventories."]}',
  'sort_order': 3,
  'is_active': True},
 {'id': 204,
  'pillar_id': 2,
  'code': 'DAT-04',
  'name': 'Data Schema and Structure Assessment',
  'description': 'Examine the database schemas and structures to understand how application data is '
                 'organized and represented.',
  'question': "How is the application's data structured and organized within its databases?",
  'why_it_matters': 'Understanding schemas and structures helps identify how information is represented, '
                    'organized, and maintained within the application.',
  'priority': 'critical',
  'readiness_required_count': 1,
  'feeds_details': 'Provides DATA_AGENT with database schema information, structural definitions, and data '
                   'organization details.',
  'config_json': '{"expected_information": ["Database schemas and namespaces.", "Table, collection, and view '
                 'definitions.", "Column names and data types.", "Primary keys and unique constraints.", '
                 '"Foreign key definitions and indexes.", "Relationships between schema components.", '
                 '"Naming conventions and structural standards."], "evidence_examples": ["Entity '
                 'relationship diagrams.", "Database schema definitions.", "DDL scripts.", "Database '
                 'documentation.", "Data dictionary documents."]}',
  'sort_order': 4,
  'is_active': True},
 {'id': 205,
  'pillar_id': 2,
  'code': 'DAT-05',
  'name': 'Business Data Entity Identification',
  'description': 'Identify the core business objects represented in the data model and their significance to '
                 'application functionality.',
  'question': "What are the core business entities represented in the application's data model?",
  'why_it_matters': 'Identifying business entities establishes the key information concepts that support '
                    'application functionality and business operations.',
  'priority': 'critical',
  'readiness_required_count': 1,
  'feeds_details': 'Provides DATA_AGENT with core business entities, their definitions, attributes, and '
                   'business significance.',
  'config_json': '{"expected_information": ["Names of core business entities.", "Business definitions of '
                 'each entity.", "Important attributes and identifiers.", "Business purpose and significance '
                 'of each entity.", "Entities used by major application functions.", "Mapping between '
                 'business concepts and database structures."], "evidence_examples": ["Conceptual data '
                 'models.", "Logical data models.", "Business glossaries.", "Entity relationship diagrams.", '
                 '"Data dictionaries."]}',
  'sort_order': 5,
  'is_active': True},
 {'id': 206,
  'pillar_id': 2,
  'code': 'DAT-06',
  'name': 'Data Relationships and Dependency Assessment',
  'description': 'Identify relationships and dependencies between entities to understand data integrity, '
                 'referential structures, and dependencies across business processes.',
  'question': "How are the application's data entities related to and dependent on one another?",
  'why_it_matters': 'Understanding data relationships helps establish referential integrity, identify '
                    'dependencies, and assess the impact of changes across related data entities.',
  'priority': 'high',
  'readiness_required_count': 1,
  'feeds_details': 'Provides DATA_AGENT with entity relationships, dependencies, and data integrity '
                   'requirements.',
  'config_json': '{"expected_information": ["Relationships between business entities.", "One-to-one, '
                 'one-to-many, and many-to-many relationships.", "Primary and foreign key dependencies.", '
                 '"Mandatory and optional relationships.", "Referential integrity rules.", "Cross-system and '
                 'process-level data dependencies.", "Impact of changes to dependent entities."], '
                 '"evidence_examples": ["Entity relationship diagrams.", "Database foreign key '
                 'definitions.", "Data dependency maps.", "Data model documentation.", "Business process '
                 'data flow diagrams."]}',
  'sort_order': 6,
  'is_active': True},
 {'id': 207,
  'pillar_id': 2,
  'code': 'DAT-07',
  'name': 'Data Classification and Sensitivity Assessment',
  'description': 'Identify data classification categories and the sensitivity levels assigned to different '
                 'types of information.',
  'question': "How is the application's data classified based on its sensitivity and business importance?",
  'why_it_matters': 'Data classification helps determine the appropriate handling, protection, access, and '
                    'compliance requirements for different types of information.',
  'priority': 'critical',
  'readiness_required_count': 1,
  'feeds_details': 'Provides DATA_AGENT with data classification categories, sensitivity levels, and '
                   'handling requirements.',
  'config_json': '{"expected_information": ["Data classification categories.", "Sensitivity levels assigned '
                 'to different data types.", "Identification of confidential, personal, financial, or public '
                 'information.", "Business impact of unauthorized disclosure.", "Data handling and sharing '
                 'restrictions.", "Classification policies and standards."], "evidence_examples": ["Data '
                 'classification policies.", "Information security standards.", "Data inventories with '
                 'sensitivity labels.", "Privacy assessment documents.", "Data handling guidelines."]}',
  'sort_order': 7,
  'is_active': True},
 {'id': 208,
  'pillar_id': 2,
  'code': 'DAT-08',
  'name': 'Data Volume and Growth Assessment',
  'description': 'Establish the scale of data handled by the application and understand its expected growth '
                 'over time.',
  'question': 'What volumes of data does the application currently handle, and how are those volumes '
              'expected to grow?',
  'why_it_matters': 'Understanding data volumes and growth helps determine storage capacity, processing '
                    'requirements, and future infrastructure needs.',
  'priority': 'high',
  'readiness_required_count': 1,
  'feeds_details': 'Provides DATA_AGENT with current data volumes, growth patterns, and expected capacity '
                   'requirements.',
  'config_json': '{"expected_information": ["Current data volumes across major entities or repositories.", '
                 '"Number of records and approximate storage sizes.", "Historical data growth trends.", '
                 '"Expected future data growth.", "Peak data volume periods.", "Large or rapidly growing '
                 'datasets.", "Data volume differences across environments."], "evidence_examples": '
                 '["Database size reports.", "Storage utilization reports.", "Data growth trend reports.", '
                 '"Capacity planning documents.", "Historical ingestion metrics."]}',
  'sort_order': 8,
  'is_active': True},
 {'id': 209,
  'pillar_id': 2,
  'code': 'DAT-09',
  'name': 'Data Characteristics and Update Frequency Assessment',
  'description': 'Understand the characteristics and update patterns of application data to identify '
                 'freshness requirements and processing expectations.',
  'question': "What are the characteristics of the application's data, and how frequently is it created, "
              'updated, or refreshed?',
  'why_it_matters': 'Understanding data characteristics and update frequency helps establish data freshness '
                    'expectations and determine appropriate processing patterns.',
  'priority': 'high',
  'readiness_required_count': 1,
  'feeds_details': 'Provides DATA_AGENT with data characteristics, update patterns, and freshness '
                   'requirements.',
  'config_json': '{"expected_information": ["Structured, semi-structured, and unstructured data types.", '
                 '"Frequency of data creation and updates.", "Data refresh and synchronization intervals.", '
                 '"Real-time, near-real-time, and batch data requirements.", "Time-sensitive or rapidly '
                 'changing data.", "Data freshness expectations and acceptable delays."], '
                 '"evidence_examples": ["Data refresh schedules.", "ETL or ELT job configurations.", "Data '
                 'pipeline documentation.", "Database update logs.", "Data freshness monitoring reports."]}',
  'sort_order': 9,
  'is_active': True},
 {'id': 210,
  'pillar_id': 2,
  'code': 'DAT-10',
  'name': 'Data Ingestion and Acquisition Assessment',
  'description': 'Identify the mechanisms through which data enters the application, including APIs, file '
                 'transfers, database connections, event streams, and manual uploads.',
  'question': 'How is data acquired and ingested into the application from its various sources?',
  'why_it_matters': 'Understanding ingestion mechanisms helps identify data acquisition dependencies, '
                    'integration requirements, and potential bottlenecks in data intake.',
  'priority': 'critical',
  'readiness_required_count': 1,
  'feeds_details': 'Provides DATA_AGENT with data ingestion methods, source connections, and acquisition '
                   'workflows.',
  'config_json': '{"expected_information": ["Data ingestion mechanisms and methods.", "API-based data '
                 'acquisition.", "File-based ingestion and transfer mechanisms.", "Database connections and '
                 'extraction processes.", "Event streams and message-based ingestion.", "Manual uploads and '
                 'user-driven data entry.", "Ingestion schedules and triggering mechanisms.", "Error '
                 'handling during ingestion."], "evidence_examples": ["ETL and ELT pipeline definitions.", '
                 '"API integration specifications.", "File transfer configurations.", "Event streaming '
                 'architecture diagrams.", "Ingestion job schedules and logs."]}',
  'sort_order': 10,
  'is_active': True},
 {'id': 211,
  'pillar_id': 2,
  'code': 'DAT-11',
  'name': 'Data Transformation and Processing Assessment',
  'description': 'Identify the processing logic applied to data after ingestion, including transformations, '
                 'calculations, enrichment, aggregation, and business rules.',
  'question': 'What transformations and processing activities are performed on data after it is acquired?',
  'why_it_matters': 'Understanding data processing logic helps establish how raw data is converted into '
                    'usable information and identifies critical business rules and processing dependencies.',
  'priority': 'critical',
  'readiness_required_count': 1,
  'feeds_details': 'Provides DATA_AGENT with data transformation workflows, processing logic, calculations, '
                   'and business rules.',
  'config_json': '{"expected_information": ["Data transformation and cleansing activities.", "Business rules '
                 'applied during processing.", "Calculations, aggregations, and derived fields.", "Data '
                 'enrichment and normalization activities.", "Processing sequence and dependencies.", "Batch '
                 'and real-time processing logic.", "Handling of invalid or incomplete records.", "Tools and '
                 'technologies used for processing."], "evidence_examples": ["ETL and ELT transformation '
                 'scripts.", "Data pipeline definitions.", "Business rule documentation.", "Stored '
                 'procedures and SQL scripts.", "Data processing workflow diagrams."]}',
  'sort_order': 11,
  'is_active': True},
 {'id': 212,
  'pillar_id': 2,
  'code': 'DAT-12',
  'name': 'Data Movement and Synchronization Assessment',
  'description': 'Understand how data moves across systems and how consistency is maintained between '
                 'different data repositories.',
  'question': 'How does data move between application components and external systems, and how is '
              'synchronization maintained?',
  'why_it_matters': 'Understanding data movement and synchronization helps identify consistency '
                    'requirements, transfer dependencies, and risks of outdated or conflicting information.',
  'priority': 'high',
  'readiness_required_count': 1,
  'feeds_details': 'Provides DATA_AGENT with data movement patterns, synchronization mechanisms, and '
                   'consistency requirements.',
  'config_json': '{"expected_information": ["Data movement paths between systems and repositories.", '
                 '"Synchronization mechanisms and schedules.", "Real-time and batch data transfer '
                 'patterns.", "Source-to-target data mappings.", "Consistency and conflict resolution '
                 'mechanisms.", "Handling of duplicate or out-of-order data.", "Monitoring of '
                 'synchronization processes."], "evidence_examples": ["Data flow diagrams.", '
                 '"Synchronization job configurations.", "Replication architecture documents.", '
                 '"Source-to-target mapping documents.", "Data transfer logs and monitoring reports."]}',
  'sort_order': 12,
  'is_active': True},
 {'id': 213,
  'pillar_id': 2,
  'code': 'DAT-13',
  'name': 'Data Storage and Repository Assessment',
  'description': 'Identify the storage repositories used by the application, including databases, data '
                 'warehouses, data lakes, object storage, file systems, and caches.',
  'question': 'Where is application data stored, and what storage repositories are used for different types '
              'of data?',
  'why_it_matters': 'Identifying storage repositories helps establish where data resides, how it is '
                    'organized, and which storage technologies support application operations.',
  'priority': 'critical',
  'readiness_required_count': 1,
  'feeds_details': 'Provides DATA_AGENT with storage locations, repository types, and their intended usage.',
  'config_json': '{"expected_information": ["Databases and storage repositories used by the application.", '
                 '"Data warehouses and data lakes.", "Object storage and file systems.", "Caching and '
                 'temporary storage mechanisms.", "Types of data stored in each repository.", "Storage '
                 'locations and deployment environments.", "Repository access and connectivity '
                 'mechanisms."], "evidence_examples": ["Storage architecture diagrams.", "Database and '
                 'repository inventories.", "Cloud storage configurations.", "Data lake and warehouse '
                 'documentation.", "Application storage configuration files."]}',
  'sort_order': 13,
  'is_active': True},
 {'id': 214,
  'pillar_id': 2,
  'code': 'DAT-14',
  'name': 'Data Retention and Archival Assessment',
  'description': 'Identify the retention periods and lifecycle policies governing application data '
                 'throughout its storage lifecycle.',
  'question': 'How long is application data retained, and what processes govern its archival and deletion?',
  'why_it_matters': 'Understanding retention and archival policies helps ensure data is maintained for the '
                    'required period while managing storage costs and regulatory obligations.',
  'priority': 'high',
  'readiness_required_count': 1,
  'feeds_details': 'Provides DATA_AGENT with data retention periods, archival mechanisms, and data lifecycle '
                   'policies.',
  'config_json': '{"expected_information": ["Retention periods for different data categories.", "Data '
                 'archival policies and procedures.", "Conditions that trigger archival.", "Data deletion '
                 'and disposal procedures.", "Legal and regulatory retention requirements.", "Storage '
                 'locations for archived data.", "Processes for retrieving archived information."], '
                 '"evidence_examples": ["Data retention policies.", "Archival process documentation.", "Data '
                 'lifecycle management configurations.", "Automated deletion job definitions.", "Regulatory '
                 'retention guidelines."]}',
  'sort_order': 14,
  'is_active': True},
 {'id': 215,
  'pillar_id': 2,
  'code': 'DAT-15',
  'name': 'Data Quality and Validation Assessment',
  'description': 'Identify the data quality rules, validation mechanisms, and known data issues that affect '
                 'the accuracy and reliability of information.',
  'question': 'How is data quality measured, validated, and maintained across the application?',
  'why_it_matters': 'Data quality directly affects the reliability of application outputs, business '
                    'decisions, reporting, and downstream processing.',
  'priority': 'high',
  'readiness_required_count': 1,
  'feeds_details': 'Provides DATA_AGENT with data quality dimensions, validation rules, known issues, and '
                   'quality monitoring practices.',
  'config_json': '{"expected_information": ["Data quality dimensions such as accuracy, completeness, '
                 'consistency, and uniqueness.", "Validation rules and constraints.", "Known data quality '
                 'issues and their impact.", "Duplicate, missing, or inconsistent data handling.", "Data '
                 'quality monitoring and reporting mechanisms.", "Processes for correcting data quality '
                 'issues.", "Quality thresholds and acceptance criteria."], "evidence_examples": ["Data '
                 'quality reports.", "Validation rules and scripts.", "Data profiling results.", "Data '
                 'quality dashboards.", "Issue logs and remediation records."]}',
  'sort_order': 15,
  'is_active': True},
 {'id': 216,
  'pillar_id': 2,
  'code': 'DAT-16',
  'name': 'Data Access and Consumption Assessment',
  'description': 'Identify the ways in which data is retrieved, queried, presented, shared, and consumed '
                 'across the application ecosystem.',
  'question': 'How is application data accessed, retrieved, shared, and consumed by users and other systems?',
  'why_it_matters': 'Understanding data consumption patterns helps identify access requirements, usage '
                    'dependencies, and the ways data supports application features and external consumers.',
  'priority': 'high',
  'readiness_required_count': 1,
  'feeds_details': 'Provides DATA_AGENT with data access patterns, query mechanisms, consumers, and data '
                   'usage requirements.',
  'config_json': '{"expected_information": ["Internal and external data consumers.", "Data retrieval and '
                 'query mechanisms.", "APIs and interfaces used to access data.", "Reports, dashboards, and '
                 'analytics consuming data.", "Application features that depend on specific datasets.", '
                 '"Data sharing and export mechanisms.", "Access patterns and usage frequency."], '
                 '"evidence_examples": ["API specifications.", "Reporting and dashboard documentation.", '
                 '"SQL queries and stored procedures.", "Data access architecture diagrams.", "Data '
                 'consumption and usage reports."]}',
  'sort_order': 16,
  'is_active': True},
 {'id': 217,
  'pillar_id': 2,
  'code': 'DAT-17',
  'name': 'Data Security and Privacy Assessment',
  'description': 'Identify the controls governing protection of sensitive information, including data '
                 'encryption, masking, anonymization, and privacy compliance.',
  'question': 'What security and privacy controls are implemented to protect application data?',
  'why_it_matters': 'Understanding data security and privacy controls helps protect sensitive information '
                    'from unauthorized access, exposure, misuse, and regulatory violations.',
  'priority': 'critical',
  'readiness_required_count': 1,
  'feeds_details': 'Provides DATA_AGENT with data protection controls, privacy requirements, and security '
                   'mechanisms.',
  'config_json': '{"expected_information": ["Data encryption mechanisms for data at rest and in transit.", '
                 '"Data masking and anonymization practices.", "Sensitive data access restrictions.", '
                 '"Privacy and consent requirements.", "Personal and regulated data handling practices.", '
                 '"Data protection and breach response procedures.", "Applicable privacy regulations and '
                 'security standards."], "evidence_examples": ["Data security policies.", "Encryption '
                 'configuration documents.", "Privacy impact assessments.", "Data masking and anonymization '
                 'procedures.", "Security audit reports.", "Data protection compliance documentation."]}',
  'sort_order': 17,
  'is_active': True},
 {'id': 218,
  'pillar_id': 2,
  'code': 'DAT-18',
  'name': 'Data Governance and Migration Assessment',
  'description': 'Identify data governance responsibilities and the requirements for transferring existing '
                 'data into new systems or repositories. This checkpoint should be split into separate '
                 'checkpoints if both areas are substantial in the source context.',
  'question': 'What data governance practices are followed, and what requirements must be considered when '
              'migrating existing data to new systems?',
  'why_it_matters': 'Understanding governance and migration requirements helps establish data accountability '
                    'and supports accurate, controlled, and reliable data transitions.',
  'priority': 'high',
  'readiness_required_count': 1,
  'feeds_details': 'Provides DATA_AGENT with data governance practices, migration requirements, and data '
                   'transition considerations.',
  'config_json': '{"expected_information": ["Data governance policies and standards.", "Governance roles and '
                 'responsibilities.", "Data ownership and stewardship processes.", "Existing data sources '
                 'and target repositories for migration.", "Data mapping and transformation requirements '
                 'during migration.", "Data cleansing and deduplication requirements.", "Migration '
                 'validation and reconciliation procedures.", "Migration risks, dependencies, and rollback '
                 'considerations.", "Post-migration data verification and ownership."], "evidence_examples": '
                 '["Data governance frameworks.", "Data management policies.", "Data migration strategy '
                 'documents.", "Source-to-target mapping specifications.", "Migration execution plans.", '
                 '"Data reconciliation reports.", "Migration validation and sign-off records."]}',
  'sort_order': 18,
  'is_active': True}]

def upgrade() -> None:
    bind = op.get_bind()
    insert = sa.text(
        "INSERT INTO discovery_checkpoints (id, pillar_id, code, name, description, question, why_it_matters, "
        "priority, readiness_required_count, feeds_details, config_json, sort_order, is_active) "
        "SELECT :id, :pillar_id, :code, :name, :description, :question, :why_it_matters, :priority, "
        ":readiness_required_count, :feeds_details, :config_json, :sort_order, :is_active "
        "WHERE NOT EXISTS (SELECT 1 FROM discovery_checkpoints WHERE code = :code OR id = :id)"
    )
    for row in DATA_CHECKPOINTS:
        bind.execute(insert, row)


def downgrade() -> None:
    # Data migration: the inserted rows are not removed.
    pass
