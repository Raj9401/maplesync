"use client";

import { Card } from "@/components/ui/card";
import { TrendingUp, TrendingDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface MetricCardProps {
  title: string;
  value: string;
  change?: { value: number; label: string } | null;
  icon?: React.ReactNode;
}

export function MetricCard({ title, value, change, icon }: MetricCardProps) {
  const isPositive = change ? change.value >= 0 : false;

  return (
    <Card className="group relative overflow-hidden p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-[0_12px_40px_-16px_hsl(var(--brand)/0.35)]">
      <div className="flex items-start justify-between">
        <p className="text-caption font-medium uppercase tracking-wide text-mercury-muted">
          {title}
        </p>
        {icon && (
          <span className="flex h-9 w-9 items-center justify-center rounded-input bg-brand/10 text-brand transition-colors group-hover:bg-brand group-hover:text-brand-foreground">
            {icon}
          </span>
        )}
      </div>

      <div className="mt-4 text-3xl font-semibold tracking-tight text-mercury-ink">
        {value}
      </div>

      {change && (
        <div className="mt-3 flex items-center gap-2">
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-pill px-2 py-0.5 text-xs font-semibold",
              isPositive
                ? "bg-green-50 text-green-700"
                : "bg-red-50 text-red-700"
            )}
          >
            {isPositive ? (
              <TrendingUp className="h-3 w-3" />
            ) : (
              <TrendingDown className="h-3 w-3" />
            )}
            {isPositive ? "+" : ""}
            {change.value.toFixed(1)}%
          </span>
          <span className="text-xs text-mercury-muted">{change.label}</span>
        </div>
      )}
    </Card>
  );
}
