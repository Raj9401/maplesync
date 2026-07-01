import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { AlertTriangle, TrendingUp } from "lucide-react";
import type { AdvancedInsights } from "@/lib/analytics/types";

interface Props {
  insights: AdvancedInsights;
}

export function AnomalyAlerts({ insights }: Props) {
  const hasAlerts =
    insights.flaggedCount > 0 ||
    insights.failedCount > 0 ||
    insights.duplicateReferences.length > 0;

  if (!hasAlerts && insights.narrativeInsights.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-h3">
            <span className="flex h-8 w-8 items-center justify-center rounded-input bg-green-100 text-green-700">
              <TrendingUp className="h-4 w-4" />
            </span>
            Cashflow Pulse
          </CardTitle>
          <CardDescription>No anomalies detected — your data looks healthy</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2 text-sm text-mercury-muted">
            {insights.narrativeInsights.length > 0 ? (
              insights.narrativeInsights.map((n) => (
                <li key={n} className="flex items-start gap-2">
                  <span className="text-brand">•</span>
                  {n}
                </li>
              ))
            ) : (
              <li>All Interac emails parsed successfully with valid authentication.</li>
            )}
          </ul>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={insights.flaggedCount > 0 ? "border-destructive/50" : ""}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-h3">
          <span
            className={`flex h-8 w-8 items-center justify-center rounded-input ${
              insights.flaggedCount > 0
                ? "bg-destructive/10 text-destructive"
                : "bg-amber-100 text-amber-600"
            }`}
          >
            <AlertTriangle className="h-4 w-4" />
          </span>
          Anomaly Alerts
        </CardTitle>
        <CardDescription>Security and data quality signals</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-3">
          {insights.flaggedCount > 0 && (
            <div className="rounded-card border border-destructive/30 bg-destructive/5 p-4">
              <p className="text-2xl font-bold text-destructive">
                {insights.flaggedCount}
              </p>
              <p className="text-xs text-mercury-muted">Fraud flags (SPF/DKIM)</p>
            </div>
          )}
          {insights.failedCount > 0 && (
            <div className="rounded-card border border-mercury-line p-4">
              <p className="text-2xl font-bold text-mercury-ink">{insights.failedCount}</p>
              <p className="text-xs text-mercury-muted">Parse failures</p>
            </div>
          )}
          {insights.duplicateReferences.length > 0 && (
            <div className="rounded-card border border-mercury-line p-4">
              <p className="text-2xl font-bold text-mercury-ink">
                {insights.duplicateReferences.length}
              </p>
              <p className="text-xs text-mercury-muted">Duplicate references</p>
            </div>
          )}
        </div>

        {insights.duplicateReferences.length > 0 && (
          <div>
            <p className="mb-2 text-sm font-medium text-mercury-ink">Duplicate reference numbers</p>
            <ul className="text-sm text-mercury-muted space-y-1">
              {insights.duplicateReferences.map((d) => (
                <li key={d.referenceNumber} className="font-mono text-xs">
                  {d.referenceNumber} — {d.count} occurrences ($
                  {d.totalAmount.toLocaleString("en-CA", { minimumFractionDigits: 2 })})
                </li>
              ))}
            </ul>
          </div>
        )}

        {insights.narrativeInsights.length > 0 && (
          <ul className="space-y-1 text-sm text-mercury-muted">
            {insights.narrativeInsights.map((n) => (
              <li key={n}>• {n}</li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
