"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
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

const PRESETS = [
  { label: "7D", fullLabel: "7 days", days: 7 },
  { label: "30D", fullLabel: "30 days", days: 30 },
  { label: "90D", fullLabel: "90 days", days: 90 },
  { label: "YTD", fullLabel: "This year", days: -1 },
] as const;

function getPresetDates(preset: (typeof PRESETS)[number]): {
  startDate: string;
  endDate: string;
} {
  const endDate = new Date().toISOString().split("T")[0]!;
  if (preset.days === -1) {
    const startDate = `${new Date().getFullYear()}-01-01`;
    return { startDate, endDate };
  }
  const start = new Date();
  start.setDate(start.getDate() - preset.days);
  return { startDate: start.toISOString().split("T")[0]!, endDate };
}

export function FilterPanel({ clients, senders }: FilterPanelProps) {
  const { filters, updateFilters, resetFilters } = useAnalyticsFilters();
  const [expanded, setExpanded] = useState(false);

  const activePreset = PRESETS.find((p) => {
    const dates = getPresetDates(p);
    return dates.startDate === filters.startDate && dates.endDate === filters.endDate;
  });

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Date presets */}
      <div className="flex items-center rounded-xl border border-border bg-card p-1">
        {PRESETS.map((preset) => (
          <button
            key={preset.label}
            onClick={() => updateFilters(getPresetDates(preset))}
            title={preset.fullLabel}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
              activePreset?.label === preset.label
                ? "bg-gradient-to-r from-brand to-brand-strong text-white shadow-sm"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            {preset.label}
          </button>
        ))}
      </div>

      {/* Filters toggle */}
      <Button
        size="sm"
        variant={expanded ? "default" : "outline"}
        onClick={() => setExpanded(!expanded)}
        className={`gap-1.5 ${expanded ? "bg-brand hover:bg-brand/90" : ""}`}
      >
        <SlidersHorizontal className="h-3.5 w-3.5" />
        Filters
        <ChevronDown className={`h-3.5 w-3.5 transition-transform ${expanded ? "rotate-180" : ""}`} />
      </Button>

      {/* Reset */}
      <Button size="sm" variant="ghost" onClick={resetFilters} className="text-muted-foreground">
        <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
        Reset
      </Button>

      {/* Expanded filters */}
      {expanded && (
        <div className="mt-4 w-full rounded-2xl border border-border bg-card p-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-2">
              <Label className="flex items-center gap-1.5 text-xs font-medium">
                <Calendar className="h-3 w-3" />
                Start Date
              </Label>
              <Input
                type="date"
                value={filters.startDate}
                onChange={(e) => updateFilters({ startDate: e.target.value })}
                className="h-9"
              />
            </div>

            <div className="space-y-2">
              <Label className="flex items-center gap-1.5 text-xs font-medium">
                <Calendar className="h-3 w-3" />
                End Date
              </Label>
              <Input
                type="date"
                value={filters.endDate}
                onChange={(e) => updateFilters({ endDate: e.target.value })}
                className="h-9"
              />
            </div>

            <div className="space-y-2">
              <Label className="text-xs font-medium">Workspace</Label>
              <select
                value={filters.clientId}
                onChange={(e) => updateFilters({ clientId: e.target.value } as Partial<FilterState>)}
                className="h-9 w-full rounded-lg border border-border bg-background px-3 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              >
                <option value="all">All workspaces</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <Label className="text-xs font-medium">Sender</Label>
              <select
                value={filters.senderName}
                onChange={(e) => updateFilters({ senderName: e.target.value } as Partial<FilterState>)}
                className="h-9 w-full rounded-lg border border-border bg-background px-3 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              >
                <option value="">All senders</option>
                {senders.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <Label className="text-xs font-medium">Min Amount</Label>
              <Input
                type="number"
                placeholder="$0"
                value={filters.minAmount}
                onChange={(e) => updateFilters({ minAmount: e.target.value })}
                className="h-9"
              />
            </div>

            <div className="space-y-2">
              <Label className="text-xs font-medium">Max Amount</Label>
              <Input
                type="number"
                placeholder="No limit"
                value={filters.maxAmount}
                onChange={(e) => updateFilters({ maxAmount: e.target.value })}
                className="h-9"
              />
            </div>

            <div className="space-y-2">
              <Label className="text-xs font-medium">Status</Label>
              <select
                value={filters.status}
                onChange={(e) => updateFilters({ status: e.target.value } as Partial<FilterState>)}
                className="h-9 w-full rounded-lg border border-border bg-background px-3 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              >
                <option value="ok">Parsed OK</option>
                <option value="flagged">Flagged</option>
                <option value="failed">Failed</option>
              </select>
            </div>

            <div className="space-y-2">
              <Label className="text-xs font-medium">Granularity</Label>
              <select
                value={filters.granularity}
                onChange={(e) => updateFilters({ granularity: e.target.value } as Partial<FilterState>)}
                className="h-9 w-full rounded-lg border border-border bg-background px-3 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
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
