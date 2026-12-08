import type { BadgeTone } from "@/components/ui/Badge";

export interface ConfidenceLevel {
  label: "High" | "Medium" | "Low";
  tone: BadgeTone;
}

/** Thresholds for the agent's score (0 to 1). Green is strong support, amber is partial, red is weak. */
const HIGH_FROM = 0.7;
const MEDIUM_FROM = 0.4;

export function confidenceOf(score: number): ConfidenceLevel {
  if (score >= HIGH_FROM) return { label: "High", tone: "success" };
  if (score >= MEDIUM_FROM) return { label: "Medium", tone: "warning" };
  return { label: "Low", tone: "error" };
}
