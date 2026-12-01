/**
 * PLACEHOLDER DATA for the Tech Discovery page.
 * - Questions: the Tech Discovery checklist questions agreed with the team.
 * - Areas and artifacts: copied from "Tech Discovery — Evidence Artifact Catalogue"
 *   (5 areas, 16 artifact types). "Informs" lists each artifact's relevant checkpoints.
 * Replace with API data when the backend supports Tech Discovery.
 */
import type { DesignPhase, PillarDiscovery, TechAreaId } from "../types/pillar-discovery.types";

/** One catalogue artifact: ID, name, description and the checkpoints it informs. */
type CatalogArtifact = [id: string, title: string, description: string, informs: string[]];

/** Builds one evidence area from the catalogue. Every artifact starts as "Not started". */
function area(
  id: TechAreaId,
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
    artifacts: artifacts.map(([artifactId, title, description, informs]) => ({
      id: artifactId.toLowerCase(),
      title,
      description,
      informs,
      status: "not-started",
    })),
  };
}

export const placeholderTechDiscovery: PillarDiscovery = {
  pillarId: "TECH",
  name: "Tech Discovery",
  description:
    "Questions for each Tech Discovery checkpoint. Open a question to review the agent's answer or add your own.",
  targetPercent: 80,
  guide: {
    title: "Guided tech discovery",
    description:
      "Work through an area to gather evidence. Each area can hold several artifacts, created in the platform or uploaded. Start anywhere and return as you learn.",
  },

  questions: [
    {
      id: "Q01",
      status: "open",
      priority: "critical",
      phaseId: "TECH_ARCHITECTURE",
      question: "Which existing systems does the solution replace or sit alongside?",
      missing: "No evidence in your library yet.",
      sources: ["BRD", "PRD"],
    },
    {
      id: "Q02",
      status: "open",
      priority: "critical",
      phaseId: "TECH_INTEGRATIONS",
      question: "Which systems must it integrate with, and how?",
      missing: "No evidence in your library yet.",
      sources: ["BRD", "PRD"],
    },
    {
      id: "Q03",
      status: "open",
      priority: "critical",
      phaseId: "TECH_SECURITY",
      question: "What security and access-control requirements apply?",
      missing: "No evidence in your library yet.",
      sources: ["BRD", "PRD"],
    },
    {
      id: "Q04",
      status: "open",
      priority: "recommended",
      phaseId: "TECH_ARCHITECTURE",
      question: "What technical constraints limit the design?",
      missing: "No evidence in your library yet.",
      sources: ["BRD", "PRD"],
    },
    {
      id: "Q05",
      status: "open",
      priority: "recommended",
      phaseId: "TECH_INFRASTRUCTURE",
      question: "Where and how will the solution be hosted and deployed?",
      missing: "No evidence in your library yet.",
      sources: ["PRD"],
    },
  ],

  phases: [
    area(
      "TECH_ARCHITECTURE",
      1,
      "Solution Architecture and Technology",
      "Understand how the solution is structured, which technologies it uses, and what software dependencies it relies on.",
      ["Q01", "Q04"],
      [
        ["ART-TEC-001", "Solution Architecture Document", "Describes the solution's architecture, major components, services, application boundaries, and interactions between components.", ["TEC-01"]],
        ["ART-TEC-002", "Technology Stack Documentation", "Identifies programming languages, frameworks, libraries, runtime environments, and core technologies used to build the solution.", ["TEC-02"]],
        ["ART-TEC-003", "Software Dependency and Component Inventory", "Lists third-party libraries, packages, SDKs, commercial software, and open-source components used by the solution.", ["TEC-02", "TEC-03"]],
      ],
    ),
    area(
      "TECH_INTEGRATIONS",
      2,
      "Integrations and Interfaces",
      "Understand how the solution communicates with external systems and how integrations are implemented and managed.",
      ["Q02"],
      [
        ["ART-TEC-004", "System Integration Inventory", "Lists external applications, platforms, services, and systems integrated with the solution, including the purpose of each integration.", ["TEC-09"]],
        ["ART-TEC-005", "API and Interface Documentation", "Describes APIs, endpoints, communication protocols, interface contracts, request and response structures, and data exchange mechanisms.", ["TEC-09", "TEC-10"]],
        ["ART-TEC-006", "Integration Configuration and Error Handling Documentation", "Describes integration configurations, connection settings, retry mechanisms, timeout handling, exception management, and failure recovery.", ["TEC-10", "TEC-11"]],
      ],
    ),
    area(
      "TECH_INFRASTRUCTURE",
      3,
      "Infrastructure and Deployment",
      "Understand where the solution runs, how its infrastructure is organized, and how its environments are configured.",
      ["Q05"],
      [
        ["ART-TEC-007", "Infrastructure and Hosting Documentation", "Describes hosting environments, cloud platforms, compute resources, storage, databases, and infrastructure services supporting the solution.", ["TEC-12"]],
        ["ART-TEC-008", "Network Architecture and Configuration Documentation", "Describes network topology, connectivity, subnets, routing, firewalls, gateways, load balancers, and network security configurations.", ["TEC-13"]],
        ["ART-TEC-009", "Deployment and Environment Configuration Documentation", "Describes development, testing, staging, and production environments, deployment configurations, infrastructure provisioning, and runtime settings.", ["TEC-12", "TEC-13"]],
      ],
    ),
    area(
      "TECH_SECURITY",
      4,
      "Security and Compliance",
      "Understand how the solution protects systems and information, manages access, monitors security, and meets compliance obligations.",
      ["Q03"],
      [
        ["ART-TEC-010", "Security Architecture and Policy Documentation", "Describes the overall security approach, security standards, controls, and policies applicable to the solution.", ["TEC-06", "TEC-07", "TEC-08"]],
        ["ART-TEC-011", "Identity and Access Management Documentation", "Describes authentication mechanisms, identity providers, SSO, MFA, user roles, permissions, and access control configurations.", ["TEC-04", "TEC-05"]],
        ["ART-TEC-012", "Encryption and Key Management Documentation", "Describes encryption standards, data protection mechanisms, certificates, encryption keys, and key management practices.", ["TEC-06"]],
        ["ART-TEC-013", "Security Monitoring and Audit Documentation", "Describes security logging, audit trails, monitoring tools, threat detection, vulnerability management, and incident response processes.", ["TEC-07"]],
        ["ART-TEC-014", "Security and Compliance Assessment Reports", "Documents security assessments, audit findings, regulatory obligations, industry standards, compliance gaps, and remediation activities.", ["TEC-07", "TEC-08"]],
      ],
    ),
    area(
      "TECH_RESILIENCE",
      5,
      "Performance, Availability and Resilience",
      "Understand how the solution performs under different workloads, maintains availability, handles failures, and recovers from disruptions.",
      ["Q04"],
      [
        ["ART-TEC-015", "Performance and Scalability Reports", "Documents application performance metrics, load and stress testing results, resource utilization, capacity planning, and scalability constraints.", ["TEC-14", "TEC-15"]],
        ["ART-TEC-016", "Availability, Resilience and Disaster Recovery Documentation", "Describes uptime targets, SLAs/SLOs, high-availability architecture, redundancy, failover mechanisms, backup policies, recovery objectives, and disaster recovery procedures.", ["TEC-16", "TEC-17", "TEC-18"]],
      ],
    ),
  ],

  relevantSources: [],
};
