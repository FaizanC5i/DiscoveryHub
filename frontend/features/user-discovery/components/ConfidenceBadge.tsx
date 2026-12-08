import { Badge } from "@/components/ui/Badge";
import { confidenceOf } from "../utils/confidence";

/** The agent's confidence in its answer, colour-coded: green high, amber medium, red low. */
export function ConfidenceBadge({ score }: { score: number | null }) {
  if (score === null) return null;
  const { label, tone } = confidenceOf(score);
  return (
    <Badge tone={tone} aria-label={`${label} confidence, ${Math.round(score * 100)} percent`}>
      {`${label} confidence · ${Math.round(score * 100)}%`}
    </Badge>
  );
}
