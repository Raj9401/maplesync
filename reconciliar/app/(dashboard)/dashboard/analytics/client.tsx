"use client";

import { Suspense, useMemo } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { RevenueChart } from "@/components/charts/revenue-chart";
import { CustomerBarChart } from "@/components/charts/customer-bar-chart";
import { StatusPieChart } from "@/components/charts/status-pie-chart";
import { PaymentHistogram } from "@/components/charts/payment-histogram";
import { PaymentsTable, type TransferRow } from "@/components/analytics/payments-table";
import { FilterPanel } from "@/components/analytics/filter-panel";
import { ChartSkeleton } from "@/components/charts/chart-skeleton";
import {
  TrendingUp,
  TrendingDown,
  Users,
  Activity,
  DollarSign,
  Zap,
  Shield,
  AlertTriangle,
  Sparkles,
  Calendar,
  BarChart3,
  BookOpen,
  Wallet,
  Copy,
  Clock,
  Download,
  Layers,
  ArrowUpRight,
  Target,
  Flame,
  FileText,
  Printer,
} from "lucide-react";
import type {
  RevenueMetrics,
  TimeSeriesPoint,
  TopCustomer,
  PaymentDistribution,
  CustomerInsights,
  FilterOptions,
  AdvancedInsights,
} from "@/lib/analytics/types";

interface Props {
  metrics: RevenueMetrics;
  timeSeries: TimeSeriesPoint[];
  topCustomers: TopCustomer[];
  distribution: PaymentDistribution;
  insights: CustomerInsights;
  advancedInsights: AdvancedInsights;
  filterOptions: FilterOptions;
  payments: TransferRow[];
  showSyncBanner?: boolean;
}

type TabKey = "overview" | "revenue" | "payers" | "ledger";

const TABS: {
  key: TabKey;
  label: string;
  icon: React.ElementType;
  sub: string;
}[] = [
  { key: "overview", label: "Overview", icon: Sparkles, sub: "Signals & headline metrics" },
  { key: "revenue", label: "Revenue", icon: DollarSign, sub: "Trend, distribution, concentration" },
  { key: "payers", label: "Payers", icon: Users, sub: "Segmentation & dormant accounts" },
  { key: "ledger", label: "Ledger", icon: BookOpen, sub: "Parse status & every transaction" },
];

const PERIODS: { key: string; label: string }[] = [
  { key: "7d", label: "7D" },
  { key: "30d", label: "30D" },
  { key: "90d", label: "90D" },
  { key: "ytd", label: "YTD" },
  { key: "all", label: "ALL" },
];

const PERIOD_LABELS: Record<string, string> = {
  "7d": "Last 7 days",
  "30d": "Last 30 days",
  "90d": "Last 90 days",
  ytd: "Year to date",
  all: "All time",
  custom: "Custom range",
};

/* ─────────────────────────────────────────────────────────────
   Formatters
   ───────────────────────────────────────────────────────────── */

function formatCurrency(value: number): string {
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(2)}M`;
  if (value >= 1_000) return `$${(value / 1_000).toFixed(1)}K`;
  return `$${value.toFixed(2)}`;
}

function formatFullCurrency(value: number): string {
  return value.toLocaleString("en-CA", {
    style: "currency",
    currency: "CAD",
    maximumFractionDigits: 2,
  });
}

function formatDate(d: string | Date) {
  return new Date(d).toLocaleDateString("en-CA", {
    month: "short",
    day: "numeric",
  });
}

/* ─────────────────────────────────────────────────────────────
   Micro-visualizations
   ───────────────────────────────────────────────────────────── */

function Spark({
  data,
  positive = true,
  height = 32,
}: {
  data: number[];
  positive?: boolean;
  height?: number;
}) {
  if (data.length < 2) return null;
  const w = 100;
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;
  const pts = data.map((v, i) => {
    const x = (i / (data.length - 1)) * w;
    const y = height - 2 - ((v - min) / range) * (height - 4);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const line = pts.join(" ");
  const area = `0,${height} ${line} ${w},${height}`;
  const stroke = positive ? "hsl(var(--accent))" : "hsl(var(--destructive))";
  return (
    <svg viewBox={`0 0 ${w} ${height}`} className="h-full w-full" preserveAspectRatio="none">
      <defs>
        <linearGradient id={`spark-${positive ? "p" : "n"}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity={0.28} />
          <stop offset="100%" stopColor={stroke} stopOpacity={0} />
        </linearGradient>
      </defs>
      <polygon points={area} fill={`url(#spark-${positive ? "p" : "n"})`} />
      <polyline
        points={line}
        fill="none"
        stroke={stroke}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

function MiniBars({ data }: { data: number[] }) {
  if (data.length === 0) return null;
  const max = Math.max(...data, 1);
  return (
    <div className="flex h-8 items-end gap-0.5">
      {data.slice(-12).map((v, i) => (
        <div
          key={i}
          className="w-1 rounded-sm bg-foreground/40 transition-colors group-hover:bg-accent"
          style={{ height: `${Math.max((v / max) * 100, 6)}%` }}
        />
      ))}
    </div>
  );
}

function DeltaChip({
  value,
  compact = false,
}: {
  value: number | null;
  compact?: boolean;
}) {
  if (value === null || value === undefined) return null;
  const positive = value >= 0;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full text-xs font-medium ${compact ? "px-1.5 py-0.5" : "px-2 py-0.5"} ${
        positive
          ? "bg-accent/12 text-accent"
          : "bg-destructive/12 text-destructive"
      }`}
    >
      {positive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
      {positive ? "+" : ""}
      {value.toFixed(1)}%
    </span>
  );
}

/* ─────────────────────────────────────────────────────────────
   Panel primitives
   ───────────────────────────────────────────────────────────── */

function Panel({
  children,
  className = "",
  padded = true,
  as: Component = "div",
}: {
  children: React.ReactNode;
  className?: string;
  padded?: boolean;
  as?: keyof JSX.IntrinsicElements;
}) {
  return (
    <Component
      className={`overflow-hidden rounded-2xl border border-border bg-card/80 backdrop-blur-sm ${
        padded ? "p-6" : ""
      } ${className}`}
    >
      {children}
    </Component>
  );
}

function PanelHeader({
  icon: Icon,
  title,
  desc,
  right,
}: {
  icon?: React.ElementType;
  title: string;
  desc?: string;
  right?: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="flex items-center gap-3">
        {Icon && (
          <div className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-background text-foreground">
            <Icon className="h-3.5 w-3.5" />
          </div>
        )}
        <div>
          <h3 className="font-serif-display text-base font-medium tracking-tight text-foreground">
            {title}
          </h3>
          {desc && (
            <p className="mt-0.5 text-[11px] uppercase tracking-[0.16em] text-foreground/50">
              {desc}
            </p>
          )}
        </div>
      </div>
      {right}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
   Root
   ───────────────────────────────────────────────────────────── */

export function AnalyticsDashboardClient({
  metrics,
  timeSeries,
  topCustomers,
  distribution,
  insights,
  advancedInsights,
  filterOptions,
  payments,
  showSyncBanner,
}: Props) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  /* ── Tab state via URL query ─────────────────────────── */
  const rawTab = searchParams.get("tab");
  const tab: TabKey = TABS.some((t) => t.key === rawTab)
    ? (rawTab as TabKey)
    : "overview";

  function setTab(next: TabKey) {
    const params = new URLSearchParams(searchParams.toString());
    if (next === "overview") params.delete("tab");
    else params.set("tab", next);
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  /* ── Period → drives startDate/endDate → re-queries server ── */
  const startDate = searchParams.get("startDate");
  const endDate = searchParams.get("endDate");

  const activePeriod: string = useMemo(() => {
    if (!startDate && !endDate) return "all";
    if (!startDate || !endDate) return "custom";
    const ytdStart = `${new Date().getFullYear()}-01-01`;
    if (startDate === ytdStart) return "ytd";
    const days = Math.round(
      (new Date(endDate).getTime() - new Date(startDate).getTime()) / 86400000
    );
    if (days >= 6 && days <= 8) return "7d";
    if (days >= 29 && days <= 31) return "30d";
    if (days >= 89 && days <= 91) return "90d";
    return "custom";
  }, [startDate, endDate]);

  function setPeriod(key: string) {
    const params = new URLSearchParams(searchParams.toString());
    const today = new Date().toISOString().split("T")[0]!;

    if (key === "all") {
      params.delete("startDate");
      params.delete("endDate");
    } else if (key === "ytd") {
      params.set("startDate", `${new Date().getFullYear()}-01-01`);
      params.set("endDate", today);
    } else {
      const days = ({ "7d": 7, "30d": 30, "90d": 90 } as Record<string, number>)[key] ?? 30;
      const start = new Date();
      start.setDate(start.getDate() - days);
      params.set("startDate", start.toISOString().split("T")[0]!);
      params.set("endDate", today);
    }
    router.push(`${pathname}?${params.toString()}`);
  }

  /* ── Export handlers ────────────────────────────────── */
  function handleExportCsv() {
    const params = new URLSearchParams(searchParams.toString());
    // Strip UI-only params so backend just sees data filters
    params.delete("tab");
    params.delete("success");
    params.delete("syncing");
    window.location.href = `/api/analytics/export?${params.toString()}`;
  }

  function handlePrint() {
    window.print();
  }

  const growth = metrics.growthPercent;
  const growthPositive = growth !== null && growth >= 0;
  const hasAlerts =
    advancedInsights.flaggedCount > 0 ||
    advancedInsights.failedCount > 0 ||
    advancedInsights.duplicateReferences.length > 0;
  const alertCount =
    advancedInsights.flaggedCount +
    advancedInsights.failedCount +
    advancedInsights.duplicateReferences.length;

  const maxDayCount = Math.max(...advancedInsights.dayOfWeekPattern.map((x) => x.count), 1);

  /* Concentration ratio — % of total revenue from top 5 payers */
  const concentration = useMemo(() => {
    if (metrics.totalRevenue === 0 || topCustomers.length === 0) return 0;
    const top5 = topCustomers
      .slice(0, 5)
      .reduce((sum, c) => sum + c.totalAmount, 0);
    return (top5 / metrics.totalRevenue) * 100;
  }, [metrics.totalRevenue, topCustomers]);

  /* Segmentation matrix: bucket payers into 4 quadrants (freq × value) */
  const segmentation = useMemo(() => {
    if (topCustomers.length === 0) {
      return { champions: 0, loyal: 0, newbies: 0, atRisk: 0 };
    }
    const avgVal =
      topCustomers.reduce((s, c) => s + c.totalAmount, 0) / topCustomers.length;
    const avgFreq =
      topCustomers.reduce((s, c) => s + c.paymentCount, 0) / topCustomers.length;
    let champions = 0,
      loyal = 0,
      newbies = 0,
      atRisk = 0;
    for (const c of topCustomers) {
      const hv = c.totalAmount >= avgVal;
      const hf = c.paymentCount >= avgFreq;
      if (hv && hf) champions++;
      else if (!hv && hf) loyal++;
      else if (hv && !hf) newbies++;
      else atRisk++;
    }
    return { champions, loyal, newbies, atRisk };
  }, [topCustomers]);

  return (
    <div
      data-testid="analytics-dashboard"
      className="space-y-6 animate-float-in pb-20"
    >
      {/* ═══════ COMMAND BAR ═══════ */}
      <header className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-medium uppercase tracking-[0.24em] text-foreground/50">
              Analytics · Intelligence
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-accent/30 bg-accent/10 px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.18em] text-accent">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />
              Live
            </span>
          </div>
          <h1 className="mt-3 font-serif-display text-h2 font-light tracking-tight">
            Revenue, <span className="italic text-accent">at a glance.</span>
          </h1>
          <p className="mt-2 flex flex-wrap items-center gap-3 text-sm text-foreground/60">
            <Clock className="h-3.5 w-3.5" />
            Last synced 3 min ago
            <span className="h-3 w-px bg-border" />
            <Layers className="h-3.5 w-3.5" />
            {filterOptions.clients.length || "All"} workspace
            {filterOptions.clients.length !== 1 ? "s" : ""}
            <span className="h-3 w-px bg-border" />
            {metrics.paymentCount.toLocaleString()} payments
          </p>
        </div>

        <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
          {/* Period segmented control */}
          <div
            data-testid="period-selector"
            className="inline-flex items-center rounded-full border border-border bg-card p-1 text-xs"
          >
            {PERIODS.map((p) => {
              const active = activePeriod === p.key;
              return (
                <button
                  key={p.key}
                  onClick={() => setPeriod(p.key)}
                  data-testid={`period-${p.key}`}
                  className={`rounded-full px-3 py-1.5 font-medium tracking-wide transition-colors ${
                    active
                      ? "bg-foreground text-background"
                      : "text-foreground/60 hover:text-foreground"
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>

          <Suspense fallback={null}>
            <FilterPanel clients={filterOptions.clients} senders={filterOptions.senders} />
          </Suspense>

          {/* Export dropdown */}
          <details
            data-testid="export-menu"
            className="group relative"
          >
            <summary
              data-testid="export-btn"
              className="inline-flex cursor-pointer list-none items-center gap-2 rounded-full border border-border bg-card px-3 py-2 text-xs font-medium text-foreground/80 transition-all hover:border-accent hover:text-foreground [&::-webkit-details-marker]:hidden"
            >
              <Download className="h-3.5 w-3.5" />
              Export
            </summary>
            <div className="absolute right-0 top-full z-50 mt-2 w-56 overflow-hidden rounded-xl border border-border bg-popover shadow-editorial">
              <button
                onClick={handleExportCsv}
                data-testid="export-csv"
                className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm transition-colors hover:bg-muted"
              >
                <FileText className="h-4 w-4 text-accent" />
                <div className="flex-1">
                  <div className="font-medium">Export CSV</div>
                  <div className="text-[10px] uppercase tracking-[0.14em] text-foreground/50">
                    All matching transactions
                  </div>
                </div>
              </button>
              <button
                onClick={handlePrint}
                data-testid="export-print"
                className="flex w-full items-center gap-3 border-t border-border px-4 py-3 text-left text-sm transition-colors hover:bg-muted"
              >
                <Printer className="h-4 w-4 text-accent" />
                <div className="flex-1">
                  <div className="font-medium">Print / Save as PDF</div>
                  <div className="text-[10px] uppercase tracking-[0.14em] text-foreground/50">
                    Use browser dialog
                  </div>
                </div>
              </button>
            </div>
          </details>
        </div>
      </header>

      {showSyncBanner && (
        <div
          data-testid="sync-banner"
          className="flex items-center gap-3 rounded-full border border-accent/30 bg-accent/10 px-4 py-2.5"
        >
          <div className="flex h-6 w-6 items-center justify-center rounded-full bg-accent text-accent-foreground">
            <Zap className="h-3 w-3" />
          </div>
          <p className="text-xs font-medium text-foreground">
            Gmail connected. Your transfers are syncing in the background.
          </p>
        </div>
      )}

      {/* ═══════ EXECUTIVE SUMMARY (KPI ROW) ═══════ */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {/* Total Revenue */}
        <Panel
          className="group relative border-accent/40 bg-gradient-to-br from-card to-accent/5"
          padded={false}
        >
          <div className="p-5">
            <div className="flex items-center justify-between text-foreground/60">
              <div className="flex items-center gap-1.5">
                <DollarSign className="h-3 w-3" />
                <span className="text-[10px] font-medium uppercase tracking-[0.18em]">
                  Total revenue
                </span>
              </div>
              <DeltaChip value={growth} />
            </div>
            <div className="mt-3 font-serif-display text-4xl font-light tracking-tight">
              {formatCurrency(metrics.totalRevenue)}
            </div>
            <div className="mt-1 text-[11px] text-foreground/50">
              vs. {formatCurrency(metrics.previousPeriodRevenue)} previous
            </div>
            <div className="mt-3 h-10">
              <Spark
                data={timeSeries.slice(-20).map((t) => t.amount)}
                positive={growthPositive}
                height={40}
              />
            </div>
          </div>
        </Panel>

        {/* Payments */}
        <Panel padded={false} className="group">
          <div className="p-5">
            <div className="flex items-center justify-between text-foreground/60">
              <div className="flex items-center gap-1.5">
                <Activity className="h-3 w-3" />
                <span className="text-[10px] font-medium uppercase tracking-[0.18em]">
                  Payments
                </span>
              </div>
              <span className="text-[10px] text-foreground/40">
                Avg {formatCurrency(metrics.avgPayment)}
              </span>
            </div>
            <div className="mt-3 font-serif-display text-4xl font-light tracking-tight">
              {metrics.paymentCount.toLocaleString()}
            </div>
            <div className="mt-1 text-[11px] text-foreground/50">
              Processed in period
            </div>
            <div className="mt-3">
              <MiniBars data={timeSeries.map((t) => t.count)} />
            </div>
          </div>
        </Panel>

        {/* Unique Payers */}
        <Panel padded={false} className="group">
          <div className="p-5">
            <div className="flex items-center justify-between text-foreground/60">
              <div className="flex items-center gap-1.5">
                <Users className="h-3 w-3" />
                <span className="text-[10px] font-medium uppercase tracking-[0.18em]">
                  Unique payers
                </span>
              </div>
              <DeltaChip value={insights.repeatRate > 0 ? insights.repeatRate : null} compact />
            </div>
            <div className="mt-3 font-serif-display text-4xl font-light tracking-tight">
              {insights.totalCustomers.toLocaleString()}
            </div>
            <div className="mt-1 flex items-center gap-2 text-[11px] text-foreground/50">
              <span className="inline-flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                {insights.repeatCustomers} repeat
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-foreground/40" />
                {insights.oneTimeCustomers} one-time
              </span>
            </div>
            <div className="mt-3 flex h-2 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full bg-accent"
                style={{ width: `${insights.repeatRate}%` }}
              />
              <div
                className="h-full bg-foreground/40"
                style={{ width: `${100 - insights.repeatRate}%` }}
              />
            </div>
          </div>
        </Panel>

        {/* Health / Alerts */}
        <Panel
          padded={false}
          className={`group ${hasAlerts ? "border-destructive/40 bg-gradient-to-br from-card to-destructive/5" : ""}`}
        >
          <div className="p-5">
            <div className="flex items-center justify-between text-foreground/60">
              <div className="flex items-center gap-1.5">
                {hasAlerts ? (
                  <AlertTriangle className="h-3 w-3 text-destructive" />
                ) : (
                  <Shield className="h-3 w-3 text-accent" />
                )}
                <span className="text-[10px] font-medium uppercase tracking-[0.18em]">
                  {hasAlerts ? "Attention" : "Data health"}
                </span>
              </div>
              {hasAlerts ? (
                <button
                  onClick={() => setTab("ledger")}
                  className="link-underline text-[10px] uppercase tracking-[0.16em] text-destructive"
                >
                  Review →
                </button>
              ) : (
                <span className="rounded-full bg-accent/12 px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.16em] text-accent">
                  Clear
                </span>
              )}
            </div>
            <div
              className={`mt-3 font-serif-display text-4xl font-light tracking-tight ${
                hasAlerts ? "text-destructive" : "text-foreground"
              }`}
            >
              {hasAlerts ? alertCount : "100%"}
            </div>
            <div className="mt-1 text-[11px] text-foreground/50">
              {hasAlerts
                ? `${advancedInsights.flaggedCount} flagged · ${advancedInsights.failedCount} failed · ${advancedInsights.duplicateReferences.length} dupes`
                : "All emails verified · SPF/DKIM"}
            </div>
            <div className="mt-3 flex gap-1">
              {hasAlerts ? (
                <>
                  <span className="h-1.5 flex-1 rounded-full bg-destructive/60" />
                  <span className="h-1.5 flex-1 rounded-full bg-destructive/30" />
                  <span className="h-1.5 flex-1 rounded-full bg-muted" />
                  <span className="h-1.5 flex-1 rounded-full bg-muted" />
                </>
              ) : (
                <>
                  <span className="h-1.5 flex-1 rounded-full bg-accent" />
                  <span className="h-1.5 flex-1 rounded-full bg-accent" />
                  <span className="h-1.5 flex-1 rounded-full bg-accent" />
                  <span className="h-1.5 flex-1 rounded-full bg-accent" />
                </>
              )}
            </div>
          </div>
        </Panel>
      </div>

      {/* ═══════ TAB NAV ═══════ */}
      <nav
        data-testid="analytics-tabs"
        className="sticky top-20 z-30 -mx-2 flex gap-1 overflow-x-auto border-b border-border bg-background/85 px-2 backdrop-blur-xl md:top-24"
      >
        {TABS.map((t) => {
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              data-testid={`tab-${t.key}`}
              className={`group relative flex shrink-0 items-center gap-2 px-4 py-4 text-sm transition-colors ${
                active
                  ? "text-foreground"
                  : "text-foreground/50 hover:text-foreground"
              }`}
            >
              <t.icon
                className={`h-4 w-4 ${active ? "text-accent" : "text-foreground/40"}`}
              />
              <span className="font-medium tracking-tight">{t.label}</span>
              <span className="hidden text-[10px] uppercase tracking-[0.14em] text-foreground/40 lg:inline">
                · {t.sub}
              </span>
              <span
                className={`absolute inset-x-3 -bottom-px h-[2px] rounded-full transition-all ${
                  active ? "bg-accent" : "bg-transparent"
                }`}
              />
            </button>
          );
        })}
      </nav>

      {/* ═══════ TAB: OVERVIEW ═══════ */}
      {tab === "overview" && (
        <div data-testid="panel-overview" className="space-y-6 animate-float-in">
          {/* Revenue trend — full-width */}
          <Panel padded={false}>
            <div className="flex flex-col gap-3 p-6 pb-2 sm:flex-row sm:items-start sm:justify-between">
              <PanelHeader
                icon={TrendingUp}
                title="Revenue trend"
                desc={`Daily revenue · ${PERIOD_LABELS[activePeriod] ?? activePeriod}`}
              />
              <div className="flex items-center gap-4 text-[11px] uppercase tracking-[0.14em] text-foreground/50">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-accent" />
                  Current
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-foreground/30" />
                  Previous
                </span>
              </div>
            </div>
            <div className="px-2 pb-4">
              <Suspense fallback={<ChartSkeleton height={320} />}>
                <RevenueChart data={timeSeries} height={320} />
              </Suspense>
            </div>
          </Panel>

          {/* Two-col: AI narrative + Weekly rhythm */}
          <div className="grid gap-6 lg:grid-cols-5">
            {/* Narrative insights */}
            <Panel className="lg:col-span-2">
              <PanelHeader
                icon={Sparkles}
                title="Narrative insights"
                desc="AI-summarized signals"
                right={
                  <span className="rounded-full bg-accent/12 px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.16em] text-accent">
                    {advancedInsights.narrativeInsights.length || "auto"}
                  </span>
                }
              />
              <ul className="mt-4 space-y-3">
                {advancedInsights.narrativeInsights.length > 0 ? (
                  advancedInsights.narrativeInsights.map((n, i) => (
                    <li
                      key={i}
                      data-testid={`narrative-${i}`}
                      className="group flex items-start gap-3 rounded-xl border border-border/60 bg-background/40 p-3 transition-colors hover:border-accent/40 hover:bg-accent/5"
                    >
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent">
                        <Sparkles className="h-2.5 w-2.5" />
                      </span>
                      <p className="text-sm text-foreground/80">{n}</p>
                    </li>
                  ))
                ) : (
                  <li className="flex items-start gap-3 rounded-xl border border-border/60 bg-background/40 p-3">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent">
                      <Sparkles className="h-2.5 w-2.5" />
                    </span>
                    <p className="text-sm text-foreground/70">
                      Once your workspace has more history, narrative signals will surface here — growth explanations, anomaly notes, and cadence changes.
                    </p>
                  </li>
                )}
              </ul>
            </Panel>

            {/* Weekly rhythm */}
            <Panel className="lg:col-span-3">
              <PanelHeader
                icon={Calendar}
                title="Weekly rhythm"
                desc="Activity intensity by day of week"
                right={
                  insights.busiestDayOfWeek && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-accent/12 px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.16em] text-accent">
                      <Flame className="h-3 w-3" />
                      Peak · {insights.busiestDayOfWeek}
                    </span>
                  )
                }
              />
              {advancedInsights.dayOfWeekPattern.length > 0 ? (
                <div className="mt-6 grid grid-cols-7 gap-1.5">
                  {advancedInsights.dayOfWeekPattern.map((d) => {
                    const intensity = d.count / maxDayCount;
                    const isPeak = d.count === maxDayCount && d.count > 0;
                    return (
                      <div
                        key={d.day}
                        className="group flex flex-col items-center rounded-xl border border-transparent p-2 transition-colors hover:border-border hover:bg-muted/30"
                      >
                        <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-foreground/50">
                          {d.day.slice(0, 3)}
                        </span>
                        <div className="relative my-2 h-20 w-full overflow-hidden rounded-lg bg-muted/30">
                          <div
                            className={`absolute bottom-0 left-0 right-0 rounded-lg transition-all ${
                              isPeak ? "bg-accent" : "bg-foreground/70"
                            }`}
                            style={{ height: `${Math.max(intensity * 100, 4)}%` }}
                          />
                        </div>
                        <span className="font-serif-display text-lg font-light text-foreground">
                          {d.count}
                        </span>
                        <span className="text-[10px] text-foreground/50">
                          $
                          {d.total >= 1000
                            ? `${(d.total / 1000).toFixed(0)}K`
                            : d.total.toFixed(0)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="mt-6 flex h-32 items-center justify-center rounded-xl border border-dashed border-border text-sm text-foreground/50">
                  No weekly pattern data available yet
                </div>
              )}
            </Panel>
          </div>

          {/* Concentration ratio strip */}
          <Panel>
            <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-full border border-border bg-background">
                  <Target className="h-5 w-5 text-accent" />
                </div>
                <div>
                  <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-foreground/50">
                    Revenue concentration
                  </p>
                  <p className="mt-1 font-serif-display text-2xl font-light tracking-tight">
                    Top 5 payers ={" "}
                    <span className="italic text-accent">
                      {concentration.toFixed(1)}%
                    </span>{" "}
                    of revenue
                  </p>
                  <p className="mt-1 text-xs text-foreground/60">
                    {concentration > 60
                      ? "High concentration — revenue is sensitive to top payer churn"
                      : concentration > 40
                        ? "Moderate concentration — healthy but watch top payer changes"
                        : "Low concentration — well-diversified payer base"}
                  </p>
                </div>
              </div>
              <div className="flex-1 lg:max-w-md">
                <div className="mb-2 flex justify-between text-[10px] uppercase tracking-[0.14em] text-foreground/50">
                  <span>Top 5</span>
                  <span>Everyone else</span>
                </div>
                <div className="flex h-3 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full bg-accent transition-all"
                    style={{ width: `${concentration}%` }}
                  />
                  <div
                    className="h-full bg-foreground/40 transition-all"
                    style={{ width: `${100 - concentration}%` }}
                  />
                </div>
              </div>
            </div>
          </Panel>
        </div>
      )}

      {/* ═══════ TAB: REVENUE ═══════ */}
      {tab === "revenue" && (
        <div data-testid="panel-revenue" className="space-y-6 animate-float-in">
          {/* Revenue trend + distribution 2-col */}
          <div className="grid gap-6 lg:grid-cols-5">
            <Panel padded={false} className="lg:col-span-3">
              <div className="p-6 pb-2">
                <PanelHeader
                  icon={TrendingUp}
                  title="Revenue trend"
                  desc={`${PERIOD_LABELS[activePeriod] ?? activePeriod} performance`}
                />
              </div>
              <div className="px-2 pb-4">
                <Suspense fallback={<ChartSkeleton height={320} />}>
                  <RevenueChart data={timeSeries} height={320} />
                </Suspense>
              </div>
            </Panel>

            <Panel padded={false} className="lg:col-span-2">
              <div className="p-6 pb-2">
                <PanelHeader
                  icon={Wallet}
                  title="Payment size"
                  desc="Distribution by amount"
                />
              </div>
              <div className="p-4">
                <Suspense fallback={<ChartSkeleton height={280} />}>
                  <PaymentHistogram data={distribution.byAmount} height={280} />
                </Suspense>
              </div>
            </Panel>
          </div>

          {/* Largest transfers + Payment source */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Panel padded={false}>
              <div className="p-6 pb-2">
                <PanelHeader
                  icon={ArrowUpRight}
                  title="Largest transfers"
                  desc={`Top ${advancedInsights.largestTransfers.length || 0} single payments`}
                />
              </div>
              {advancedInsights.largestTransfers.length > 0 ? (
                <ol className="divide-y divide-border">
                  {advancedInsights.largestTransfers.slice(0, 6).map((t, i) => {
                    const maxT = advancedInsights.largestTransfers[0]?.amount ?? 1;
                    const share = (t.amount / maxT) * 100;
                    return (
                      <li
                        key={t.id}
                        data-testid={`largest-${i}`}
                        className="group relative px-6 py-3.5 transition-colors hover:bg-muted/30"
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border bg-background font-serif-display text-xs">
                            {i + 1}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-medium text-foreground">
                              {t.senderName}
                            </p>
                            <p className="mt-0.5 text-[10px] uppercase tracking-[0.14em] text-foreground/50">
                              {formatDate(t.receivedAt)}
                              {t.referenceNumber && ` · ${t.referenceNumber}`}
                            </p>
                          </div>
                          <span className="font-serif-display text-lg font-light tracking-tight tabular-nums">
                            {formatCurrency(t.amount)}
                          </span>
                        </div>
                        <div className="mt-2 h-1 overflow-hidden rounded-full bg-muted">
                          <div
                            className={`h-full ${i === 0 ? "bg-accent" : "bg-foreground/30"}`}
                            style={{ width: `${share}%` }}
                          />
                        </div>
                      </li>
                    );
                  })}
                </ol>
              ) : (
                <div className="p-6 pt-2">
                  <div className="flex h-32 items-center justify-center rounded-xl border border-dashed border-border text-sm text-foreground/50">
                    No transfers recorded yet
                  </div>
                </div>
              )}
            </Panel>

            <Panel padded={false}>
              <div className="p-6 pb-2">
                <PanelHeader
                  icon={BarChart3}
                  title="Payment sources"
                  desc="Where transfers originate"
                />
              </div>
              <div className="p-6 pt-2">
                {distribution.bySource && distribution.bySource.length > 0 ? (
                  <ul className="space-y-3">
                    {distribution.bySource.map((s) => {
                      const total = distribution.bySource.reduce(
                        (sum, x) => sum + x.count,
                        0
                      );
                      const pct = total > 0 ? (s.count / total) * 100 : 0;
                      return (
                        <li key={s.source} className="group">
                          <div className="flex items-baseline justify-between text-sm">
                            <span className="font-medium text-foreground">
                              {s.source}
                            </span>
                            <span className="tabular-nums text-foreground/60">
                              {s.count.toLocaleString()}{" "}
                              <span className="text-foreground/40">· {pct.toFixed(1)}%</span>
                            </span>
                          </div>
                          <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                            <div
                              className="h-full bg-foreground/70 transition-all group-hover:bg-accent"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <div className="flex h-32 items-center justify-center rounded-xl border border-dashed border-border text-sm text-foreground/50">
                    Source data will appear once payments arrive
                  </div>
                )}
              </div>
            </Panel>
          </div>

          {/* Concentration strip */}
          <Panel>
            <div className="grid gap-6 lg:grid-cols-3">
              <div className="lg:col-span-1">
                <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-foreground/50">
                  Revenue concentration
                </p>
                <p className="mt-2 font-serif-display text-5xl font-light tracking-tight text-accent">
                  {concentration.toFixed(1)}%
                </p>
                <p className="mt-1 text-xs text-foreground/60">
                  from top 5 payers
                </p>
              </div>
              <div className="lg:col-span-2">
                <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-foreground/50 mb-3">
                  Breakdown
                </p>
                <div className="space-y-2">
                  {topCustomers.slice(0, 5).map((c, i) => {
                    const pct = (c.totalAmount / metrics.totalRevenue) * 100;
                    return (
                      <div key={c.senderName} className="group">
                        <div className="flex items-baseline justify-between text-sm">
                          <span className="truncate font-medium">
                            {i + 1}. {c.senderName}
                          </span>
                          <span className="tabular-nums text-foreground/60">
                            {formatCurrency(c.totalAmount)}{" "}
                            <span className="text-foreground/40">· {pct.toFixed(1)}%</span>
                          </span>
                        </div>
                        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                          <div
                            className={`h-full ${i === 0 ? "bg-accent" : "bg-foreground/40"}`}
                            style={{ width: `${(pct / (concentration || 1)) * 100}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </Panel>
        </div>
      )}

      {/* ═══════ TAB: PAYERS ═══════ */}
      {tab === "payers" && (
        <div data-testid="panel-payers" className="space-y-6 animate-float-in">
          {/* Insights band */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Panel padded={false} className="p-5">
              <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-foreground/50">
                Total payers
              </p>
              <p className="mt-2 font-serif-display text-3xl font-light tracking-tight text-accent">
                {insights.totalCustomers.toLocaleString()}
              </p>
              <p className="mt-0.5 text-[11px] text-foreground/50">Unique senders</p>
            </Panel>
            <Panel padded={false} className="p-5">
              <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-foreground/50">
                Repeat
              </p>
              <p className="mt-2 font-serif-display text-3xl font-light tracking-tight">
                {insights.repeatCustomers}
              </p>
              <p className="mt-0.5 text-[11px] text-foreground/50">
                {insights.repeatRate.toFixed(0)}% of total
              </p>
            </Panel>
            <Panel padded={false} className="p-5">
              <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-foreground/50">
                One-time
              </p>
              <p className="mt-2 font-serif-display text-3xl font-light tracking-tight">
                {insights.oneTimeCustomers}
              </p>
              <p className="mt-0.5 text-[11px] text-foreground/50">
                {(100 - insights.repeatRate).toFixed(0)}% of total
              </p>
            </Panel>
            <Panel padded={false} className="p-5">
              <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-foreground/50">
                Avg cadence
              </p>
              <p className="mt-2 font-serif-display text-3xl font-light tracking-tight">
                {insights.avgDaysBetweenPayments ?? "—"}
                <span className="ml-1 text-base text-foreground/50">d</span>
              </p>
              <p className="mt-0.5 text-[11px] text-foreground/50">Between payments</p>
            </Panel>
          </div>

          {/* Segmentation Matrix + Ranked list */}
          <div className="grid gap-6 lg:grid-cols-5">
            <Panel className="lg:col-span-2">
              <PanelHeader
                icon={Target}
                title="Payer segmentation"
                desc="Frequency × value matrix"
              />
              <div className="mt-6 grid grid-cols-2 grid-rows-2 gap-2">
                <SegmentTile
                  label="Champions"
                  count={segmentation.champions}
                  hint="High value · High freq"
                  emphasis="accent"
                />
                <SegmentTile
                  label="Big spenders"
                  count={segmentation.newbies}
                  hint="High value · Low freq"
                />
                <SegmentTile
                  label="Loyal"
                  count={segmentation.loyal}
                  hint="Lower value · High freq"
                />
                <SegmentTile
                  label="At risk"
                  count={segmentation.atRisk}
                  hint="Lower value · Low freq"
                  emphasis="danger"
                />
              </div>
              <div className="mt-4 flex items-center justify-between text-[10px] uppercase tracking-[0.14em] text-foreground/40">
                <span>← Frequency →</span>
                <span>↑ Value ↓</span>
              </div>
            </Panel>

            <Panel padded={false} className="lg:col-span-3">
              <div className="flex items-center justify-between p-6 pb-3">
                <PanelHeader
                  icon={Users}
                  title="Top payers"
                  desc="Ranked by lifetime volume"
                />
                <span className="text-[10px] uppercase tracking-[0.16em] text-foreground/40">
                  {topCustomers.length} shown
                </span>
              </div>
              <ol className="divide-y divide-border">
                {topCustomers.slice(0, 6).map((customer, i) => {
                  const topAmt = topCustomers[0]?.totalAmount ?? 1;
                  const share = (customer.totalAmount / topAmt) * 100;
                  return (
                    <li
                      key={customer.senderName}
                      data-testid={`top-payer-${i}`}
                      className="group relative px-6 py-3.5 transition-colors hover:bg-muted/30"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-serif-display text-sm ${
                            i === 0
                              ? "bg-accent text-accent-foreground"
                              : "border border-border bg-background text-foreground"
                          }`}
                        >
                          {i + 1}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium text-foreground">
                            {customer.senderName}
                          </p>
                          <p className="mt-0.5 text-[10px] uppercase tracking-[0.14em] text-foreground/50">
                            {customer.paymentCount} payments · avg {formatCurrency(customer.avgAmount)}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-serif-display text-xl font-light tracking-tight tabular-nums">
                            {formatCurrency(customer.totalAmount)}
                          </p>
                          <p className="mt-0.5 text-[10px] uppercase tracking-[0.14em] text-foreground/40">
                            Last {formatDate(customer.lastPayment)}
                          </p>
                        </div>
                      </div>
                      <div className="mt-2 h-1 overflow-hidden rounded-full bg-muted">
                        <div
                          className={`h-full ${i === 0 ? "bg-accent" : "bg-foreground/30"}`}
                          style={{ width: `${share}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ol>
            </Panel>
          </div>

          {/* Payer breakdown chart */}
          <Panel padded={false}>
            <div className="p-6 pb-2">
              <PanelHeader
                icon={BarChart3}
                title="Payer breakdown"
                desc="Revenue by customer"
              />
            </div>
            <div className="p-4">
              <Suspense fallback={<ChartSkeleton height={280} />}>
                <CustomerBarChart data={topCustomers} height={280} />
              </Suspense>
            </div>
          </Panel>

          {/* Dormant payers */}
          <Panel padded={false}>
            <div className="p-6 pb-2">
              <PanelHeader
                icon={Clock}
                title="Dormant payers"
                desc="90+ days since last payment · reactivation opportunities"
                right={
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.16em] ${
                      advancedInsights.dormantPayers.length > 0
                        ? "bg-destructive/12 text-destructive"
                        : "bg-accent/12 text-accent"
                    }`}
                  >
                    {advancedInsights.dormantPayers.length || "None"}
                  </span>
                }
              />
            </div>
            {advancedInsights.dormantPayers.length > 0 ? (
              <ol className="divide-y divide-border">
                {advancedInsights.dormantPayers.slice(0, 8).map((p, i) => (
                  <li
                    key={p.senderName}
                    data-testid={`dormant-${i}`}
                    className="flex items-center justify-between px-6 py-3.5 transition-colors hover:bg-muted/30"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-foreground">
                        {p.senderName}
                      </p>
                      <p className="mt-0.5 text-[10px] uppercase tracking-[0.14em] text-foreground/50">
                        Last payment {formatDate(p.lastPayment)} ·{" "}
                        {formatCurrency(p.totalAmount)} lifetime
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="rounded-full bg-destructive/10 px-2.5 py-1 text-xs font-medium text-destructive tabular-nums">
                        {p.daysSinceLastPayment}d
                      </span>
                      <button className="link-underline text-xs text-foreground/60">
                        Reach out →
                      </button>
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <div className="p-6 pt-2">
                <div className="flex h-24 items-center justify-center rounded-xl border border-dashed border-border text-sm text-foreground/50">
                  All payers are active — no dormant accounts detected 🎉
                </div>
              </div>
            )}
          </Panel>
        </div>
      )}

      {/* ═══════ TAB: LEDGER ═══════ */}
      {tab === "ledger" && (
        <div data-testid="panel-ledger" className="space-y-6 animate-float-in">
          {/* Parse status + Duplicate refs */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Panel padded={false}>
              <div className="p-6 pb-2">
                <PanelHeader
                  icon={Shield}
                  title="Parse status"
                  desc="Email verification outcomes"
                />
              </div>
              <div className="p-4">
                <StatusPieChart
                  data={distribution.byStatus.map((s) => ({
                    label: s.status,
                    count: s.count,
                  }))}
                  height={240}
                />
              </div>
              {(advancedInsights.flaggedCount > 0 ||
                advancedInsights.failedCount > 0) && (
                <div className="border-t border-border p-6 pt-4">
                  <div className="grid grid-cols-2 gap-3">
                    {advancedInsights.flaggedCount > 0 && (
                      <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-3">
                        <p className="font-serif-display text-2xl font-light text-destructive">
                          {advancedInsights.flaggedCount}
                        </p>
                        <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-foreground/60">
                          SPF/DKIM flagged
                        </p>
                      </div>
                    )}
                    {advancedInsights.failedCount > 0 && (
                      <div className="rounded-xl border border-border bg-muted/40 p-3">
                        <p className="font-serif-display text-2xl font-light text-foreground">
                          {advancedInsights.failedCount}
                        </p>
                        <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-foreground/60">
                          Parse failures
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </Panel>

            <Panel padded={false}>
              <div className="p-6 pb-2">
                <PanelHeader
                  icon={Copy}
                  title="Duplicate references"
                  desc="Same reference number seen multiple times"
                  right={
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.16em] ${
                        advancedInsights.duplicateReferences.length > 0
                          ? "bg-destructive/12 text-destructive"
                          : "bg-accent/12 text-accent"
                      }`}
                    >
                      {advancedInsights.duplicateReferences.length || "0"}
                    </span>
                  }
                />
              </div>
              {advancedInsights.duplicateReferences.length > 0 ? (
                <ol className="divide-y divide-border">
                  {advancedInsights.duplicateReferences.slice(0, 8).map((d, i) => (
                    <li
                      key={d.referenceNumber}
                      data-testid={`duplicate-${i}`}
                      className="flex items-center justify-between px-6 py-3.5 transition-colors hover:bg-muted/30"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-mono text-xs text-foreground">
                          {d.referenceNumber}
                        </p>
                        <p className="mt-0.5 text-[10px] uppercase tracking-[0.14em] text-foreground/50">
                          {d.count} occurrences
                        </p>
                      </div>
                      <span className="font-serif-display text-lg font-light tabular-nums">
                        {formatFullCurrency(d.totalAmount)}
                      </span>
                    </li>
                  ))}
                </ol>
              ) : (
                <div className="p-6 pt-2">
                  <div className="flex h-32 items-center justify-center rounded-xl border border-dashed border-border text-sm text-foreground/50">
                    No duplicate references detected
                  </div>
                </div>
              )}
            </Panel>
          </div>

          {/* Full transactions table */}
          <Panel padded={false}>
            <div className="p-6 pb-4">
              <PanelHeader
                icon={BookOpen}
                title="Transactions"
                desc="Every recorded payment"
                right={
                  <span className="text-[10px] uppercase tracking-[0.16em] text-foreground/40">
                    {payments.length.toLocaleString()} entries
                  </span>
                }
              />
            </div>
            <div className="px-4 pb-4">
              <PaymentsTable data={payments} />
            </div>
          </Panel>
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
   Segmentation tile
   ───────────────────────────────────────────────────────────── */

function SegmentTile({
  label,
  count,
  hint,
  emphasis = "default",
}: {
  label: string;
  count: number;
  hint: string;
  emphasis?: "default" | "accent" | "danger";
}) {
  const ring =
    emphasis === "accent"
      ? "border-accent/60 bg-accent/5"
      : emphasis === "danger"
        ? "border-destructive/40 bg-destructive/5"
        : "border-border bg-background/50";
  const valCol =
    emphasis === "accent"
      ? "text-accent"
      : emphasis === "danger"
        ? "text-destructive"
        : "text-foreground";
  return (
    <div className={`rounded-xl border p-3 ${ring}`}>
      <p className="text-[9px] font-medium uppercase tracking-[0.18em] text-foreground/50">
        {label}
      </p>
      <p className={`mt-1 font-serif-display text-2xl font-light tracking-tight ${valCol}`}>
        {count}
      </p>
      <p className="mt-0.5 text-[10px] text-foreground/50">{hint}</p>
    </div>
  );
}
