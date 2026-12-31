import type { BadgeTone } from "@/components/ui/Badge";
import type { DraftSectionStatus } from "../types/artifact-studio.types";

/** Label and badge tone for each section status. */
export const SECTION_STATUS: Record<DraftSectionStatus, { label: string; tone: BadgeTone }> = {
  NOT_STARTED: { label: "Not Started", tone: "neutral" },
  DRAFT: { label: "Draft", tone: "neutral" },
  PENDING_REVIEW: { label: "Ready for Review", tone: "warning" },
  NEEDS_CLARIFICATION: { label: "Needs Clarification", tone: "error" },
  APPROVED: { label: "Approved", tone: "success" },
};

/** 1 -> "01" */
export const sectionNumber = (n: number) => String(n).padStart(2, "0");