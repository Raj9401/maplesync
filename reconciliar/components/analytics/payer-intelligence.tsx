import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Users } from "lucide-react";
import type { AdvancedInsights, TopCustomer } from "@/lib/analytics/types";

interface Props {
  topCustomers: TopCustomer[];
  advanced: AdvancedInsights;
}

export function PayerIntelligence({ topCustomers, advanced }: Props) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-h3">
          <span className="flex h-8 w-8 items-center justify-center rounded-input bg-brand/10 text-brand">
            <Users className="h-4 w-4" />
          </span>
          Payer Intelligence
        </CardTitle>
        <CardDescription>Top payers, dormant accounts, and largest transfers</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {advanced.largestTransfers.length > 0 && (
          <div>
            <p className="mb-2 text-caption font-semibold uppercase tracking-wide text-mercury-muted">
              Largest transfers
            </p>
            <div className="divide-y divide-mercury-line rounded-card border border-mercury-line">
              {advanced.largestTransfers.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between px-4 py-3 text-sm"
                >
                  <div>
                    <p className="font-medium text-mercury-ink">{t.senderName}</p>
                    <p className="text-xs text-mercury-muted">
                      {new Date(t.receivedAt).toLocaleDateString("en-CA")}
                      {t.referenceNumber && ` · ${t.referenceNumber}`}
                    </p>
                  </div>
                  <span className="font-semibold tabular-nums text-brand">
                    ${t.amount.toLocaleString("en-CA", { minimumFractionDigits: 2 })}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {advanced.dormantPayers.length > 0 && (
          <div>
            <p className="mb-2 text-caption font-semibold uppercase tracking-wide text-mercury-muted">
              Dormant payers (90+ days)
            </p>
            <div className="divide-y divide-mercury-line rounded-card border border-mercury-line">
              {advanced.dormantPayers.map((p) => (
                <div
                  key={p.senderName}
                  className="flex items-center justify-between px-4 py-3 text-sm"
                >
                  <div>
                    <p className="font-medium text-mercury-ink">{p.senderName}</p>
                    <p className="text-xs text-mercury-muted">
                      Last paid {p.daysSinceLastPayment} days ago
                    </p>
                  </div>
                  <span className="text-xs text-mercury-muted">
                    ${p.totalAmount.toLocaleString("en-CA", { minimumFractionDigits: 2 })} lifetime
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {topCustomers.length > 0 && advanced.dormantPayers.length === 0 && (
          <div>
            <p className="mb-2 text-caption font-semibold uppercase tracking-wide text-mercury-muted">
              Top payers by volume
            </p>
            <div className="divide-y divide-mercury-line rounded-card border border-mercury-line">
              {topCustomers.slice(0, 5).map((c) => (
                <div
                  key={c.senderName}
                  className="flex items-center justify-between px-4 py-3 text-sm"
                >
                  <div>
                    <p className="font-medium text-mercury-ink">{c.senderName}</p>
                    <p className="text-xs text-mercury-muted">
                      {c.paymentCount} payment{c.paymentCount !== 1 ? "s" : ""}
                    </p>
                  </div>
                  <span className="font-semibold tabular-nums text-brand">
                    ${c.totalAmount.toLocaleString("en-CA", { minimumFractionDigits: 2 })}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
