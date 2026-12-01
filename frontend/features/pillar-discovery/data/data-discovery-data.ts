/**
 * PLACEHOLDER DATA for the Data Discovery page.
 * - Questions: the Data Discovery checklist questions agreed with the team.
 * - Areas and artifacts: copied from "Data Discovery — Evidence Artifact Catalogue"
 *   (5 areas, 15 artifact types). The catalogue lists no checkpoints per artifact, so
 *   "Informs" is empty until the team adds them.
 * Replace with API data when the backend supports Data Discovery.
 */
import type { DataAreaId, DesignPhase, PillarDiscovery } from "../types/pillar-discovery.types";

/** One catalogue artifact: ID, name and description. */
type CatalogArtifact = [id: string, title: string, description: string];

/** Builds one evidence area from the catalogue. Every artifact starts as "Not started". */
function area(
  id: DataAreaId,
  number: number,
  name: string,
  focus: string,
  questionIds: string[],
  artifacts: CatalogArtifact[],
): DesignPhase {
  return {
    id,
    number,
    name,
    tagline: focus,
    description: "",
    questionIds,
    artifacts: artifacts.map(([artifactId, title, description]) => ({
      id: artifactId.toLowerCase(),
      title,
      description,
      informs: [],
      status: "not-started",
    })),
  };
}

export const placeholderDataDiscovery: PillarDiscovery = {
  pillarId: "DATA",
  name: "Data Discovery",
  description:
    "Questions for each Data Discovery checkpoint. Open a question to review the agent's answer or add your own.",
  targetPercent: 80,
  guide: {
    title: "Guided data discovery",
    description:
      "Work through an area to gather evidence. Each area can hold several artifacts, created in the platform or uploaded. Start anywhere and return as you learn.",
  },

  questions: [
    {
      id: "Q01",
      status: "open",
      priority: "critical",
      phaseId: "DATA_SOURCES",
      question: "Which data sources will the solution read from or depend on?",
      missing: "No evidence in your library yet.",
      sources: ["BRD", "PRD"],
    },
    {
      id: "Q02",
      status: "open",
      priority: "critical",
      phaseId: "DATA_GOVERNANCE",
      question: "Who owns and governs each data set?",
      missing: "No evidence in your library yet.",
      sources: ["BRD"],
    },
    {
      id: "Q03",
      status: "open",
      priority: "critical",
      phaseId: "DATA_STRUCTURE",
      question: "Which privacy, retention, or residency rules apply to this data?",
      missing: "No evidence in your library yet.",
      sources: ["BRD", "PRD"],
    },
    {
      id: "Q04",
      status: "open",
      priority: "recommended",
      phaseId: "DATA_QUALITY_ACCESS",
      question: "How reliable and complete is that data today?",
      missing: "No evidence in your library yet.",
      sources: ["BRD"],
    },
    {
      id: "Q05",
      status: "open",
      priority: "recommended",
      phaseId: "DATA_PROCESSING",
      question: "How does data move between systems and teams?",
      missing: "No evidence in your library yet.",
      sources: ["PRD"],
    },
  ],

  phases: [
    area(
      "DATA_SOURCES",
      1,
      "Data Sources and Architecture",
      "Understand where data originates, which systems manage it, and how the overall data landscape is structured.",
      ["Q01"],
      [
        ["ART-DAT-001", "System and Data Source Inventory", "Lists applications, databases, external systems, data providers, and the data they produce or consume."],
        ["ART-DAT-002", "Solution Architecture Document", "Describes the application's architecture, major components, databases, integrations, and overall data architecture."],
      ],
    ),
    area(
      "DATA_STRUCTURE",
      2,
      "Data Structure and Management",
      "Understand how data is organized, modelled, stored, classified, and maintained.",
      ["Q03"],
      [
        ["ART-DAT-003", "Database Schema and Data Dictionary", "Documents database tables, columns, data types, relationships, constraints, and business definitions of data elements."],
        ["ART-DAT-004", "Data Model / ER Diagram", "Illustrates business entities, their attributes, and relationships. May be part of the database design documentation."],
        ["ART-DAT-005", "Data Classification and Privacy Policy", "Defines data sensitivity levels, personal data categories, handling requirements, and privacy obligations."],
        ["ART-DAT-006", "Database and Data Volume Reports", "Provides information about database sizes, data volumes, growth trends, storage utilization, and update frequency."],
        ["ART-DAT-009", "Data Storage and Retention Documentation", "Describes where data is stored, storage technologies, retention periods, archival practices, and deletion requirements."],
        ["ART-DAT-015", "Data Catalogue / Metadata Repository", "Provides a searchable inventory of datasets, data definitions, ownership, classifications, lineage, and usage information."],
      ],
    ),
    area(
      "DATA_PROCESSING",
      3,
      "Data Processing and Integration",
      "Understand how data enters the solution, gets transformed, and moves between systems.",
      ["Q05"],
      [
        ["ART-DAT-007", "Data Pipeline and ETL Documentation", "Describes how data is ingested, transformed, processed, and moved between systems. Includes pipeline configurations and job definitions where available."],
        ["ART-DAT-008", "Data Mapping and Transformation Specifications", "Describes source-to-target mappings, field transformations, business rules, and data conversion logic."],
      ],
    ),
    area(
      "DATA_QUALITY_ACCESS",
      4,
      "Data Quality, Access and Security",
      "Understand the reliability of data, how it is consumed, and how it is protected.",
      ["Q04", "Q03"],
      [
        ["ART-DAT-010", "Data Quality and Validation Reports", "Documents data quality rules, validation checks, profiling results, reconciliation findings, and known data quality issues."],
        ["ART-DAT-011", "Data Access and Reporting Documentation", "Describes how users and applications access data, including access permissions, APIs, reports, dashboards, and analytics usage."],
        ["ART-DAT-012", "Data Security and Access Control Documentation", "Describes database permissions, encryption, masking, security controls, and mechanisms used to protect sensitive data."],
      ],
    ),
    area(
      "DATA_GOVERNANCE",
      5,
      "Data Governance and Migration",
      "Understand who is responsible for data, how it is governed, and how existing data can be transitioned.",
      ["Q02"],
      [
        ["ART-DAT-013", "Data Governance Documentation", "Describes data ownership, stewardship, governance policies, responsibilities, metadata management, and data lineage where available."],
        ["ART-DAT-014", "Data Migration Plan and Documentation", "Describes migration scope, source-to-target mappings, migration scripts, cleansing activities, validation, cutover, and rollback plans."],
      ],
    ),
  ],

  relevantSources: [],
};
