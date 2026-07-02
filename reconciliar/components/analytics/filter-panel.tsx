"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  useAnalyticsFilters,
  type FilterState,
} from "@/lib/hooks/use-analytics-filters";
import { ChevronDown, SlidersHorizontal, RotateCcw, Calendar } from "lucide-react";

interface FilterPanelProps {
  clients: Array<{ id: string; name: string }>;
  senders: string[];
}

export function FilterPanel({ clients, senders }: FilterPanelProps) {
  const { filters, updateFilters, resetFilters } = useAnalyticsFilters();
  const [expanded, setExpanded] = useState(false);

  const hasActiveFilters =
    filters.clientId !== "all" ||
    filters.minAmount !== "" ||
    filters.maxAmount !== "" ||
    filters.senderName !== "" ||
    filters.status !== "ok" ||
    filters.granularity !== "day";

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Filters toggle */}
      <button
        onClick={() => setExpanded(!expanded)}
        data-testid="filter-toggle"
        className={`inline-flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-medium transition-all ${
          expanded
            ? "border-accent bg-accent/10 text-foreground"
            : "border-border bg-card text-foreground/80 hover:border-foreground/40 hover:text-foreground"
        }`}
      >
        <SlidersHorizontal className="h-3.5 w-3.5" />
        Filters
        {hasActiveFilters && (
          <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-semibold text-accent-foreground">
            •
          </span>
        )}
        <ChevronDown
          className={`h-3.5 w-3.5 transition-transform ${
            expanded ? "rotate-180" : ""
          }`}
        />
      </button>

      {/* Reset (only when there's something to reset) */}
      {hasActiveFilters && (
        <button
          onClick={resetFilters}
          data-testid="filter-reset"
          className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-2 text-xs font-medium text-foreground/60 transition-colors hover:text-foreground"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </button>
      )}

      {/* Expanded filters */}
      {expanded && (
        <div className="mt-3 w-full rounded-2xl border border-border bg-card p-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-2">
              <Label className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.14em] text-foreground/60">
                <Calendar className="h-3 w-3" />
                Start date
              </Label>
              <Input
                type="date"
                value={filters.startDate}
                onChange={(e) => updateFilters({ startDate: e.target.value })}
                className="h-9 rounded-full px-4"
              />
            </div>

            <div className="space-y-2">
              <Label className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.14em] text-foreground/60">
                <Calendar className="h-3 w-3" />
                End date
              </Label>
              <Input
                type="date"
                value={filters.endDate}
                onChange={(e) => updateFilters({ endDate: e.target.value })}
                className="h-9 rounded-full px-4"
              />
            </div>

            <div className="space-y-2">
              <Label className="text-[11px] font-medium uppercase tracking-[0.14em] text-foreground/60">
                Workspace
              </Label>
              <select
                value={filters.clientId}
                onChange={(e) =>
                  updateFilters({ clientId: e.target.value } as Partial<FilterState>)
                }
                className="h-9 w-full rounded-full border border-border bg-background px-4 text-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
              >
                <option value="all">All workspaces</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <Label className="text-[11px] font-medium uppercase tracking-[0.14em] text-foreground/60">
                Sender
              </Label>
              <select
                value={filters.senderName}
                onChange={(e) =>
                  updateFilters({ senderName: e.target.value } as Partial<FilterState>)
                }
                className="h-9 w-full rounded-full border border-border bg-background px-4 text-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
              >
                <option value="">All senders</option>
                {senders.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <Label className="text-[11px] font-medium uppercase tracking-[0.14em] text-foreground/60">
                Min amount
              </Label>
              <Input
                type="number"
                placeholder="$0"
                value={filters.minAmount}
                onChange={(e) => updateFilters({ minAmount: e.target.value })}
                className="h-9 rounded-full px-4"
              />
            </div>

            <div className="space-y-2">
              <Label className="text-[11px] font-medium uppercase tracking-[0.14em] text-foreground/60">
                Max amount
              </Label>
              <Input
                type="number"
                placeholder="No limit"
                value={filters.maxAmount}
                onChange={(e) => updateFilters({ maxAmount: e.target.value })}
                className="h-9 rounded-full px-4"
              />
            </div>

            <div className="space-y-2">
              <Label className="text-[11px] font-medium uppercase tracking-[0.14em] text-foreground/60">
                Status
              </Label>
              <select
                value={filters.status}
                onChange={(e) =>
                  updateFilters({ status: e.target.value } as Partial<FilterState>)
                }
                className="h-9 w-full rounded-full border border-border bg-background px-4 text-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
              >
                <option value="ok">Parsed OK</option>
                <option value="flagged">Flagged</option>
                <option value="failed">Failed</option>
              </select>
            </div>

            <div className="space-y-2">
              <Label className="text-[11px] font-medium uppercase tracking-[0.14em] text-foreground/60">
                Granularity
              </Label>
              <select
                value={filters.granularity}
                onChange={(e) =>
                  updateFilters({ granularity: e.target.value } as Partial<FilterState>)
                }
                className="h-9 w-full rounded-full border border-border bg-background px-4 text-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
              >
                <option value="day">Daily</option>
                <option value="week">Weekly</option>
                <option value="month">Monthly</option>
              </select>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
