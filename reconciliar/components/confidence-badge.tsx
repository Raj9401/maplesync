import { Badge } from "@/components/ui/badge";
import type { ConfidenceLevel } from "@/lib/matching/matchEngine";
import { getConfidenceLabel } from "@/lib/matching/matchEngine";

const VARIANT: Record<
  ConfidenceLevel,
  "success" | "warning" | "muted"
> = {
  high: "success",
  review: "warning",
  low: "muted",
};

export function ConfidenceBadge({
  level,
  score,
}: {
  level: ConfidenceLevel;
  score: number;
}) {
  return (
    <Badge variant={VARIANT[level]} title={getConfidenceLabel(level)}>
      {score}% · {level === "high" ? "High" : level === "review" ? "Review" : "Low"}
    </Badge>
  );
}
