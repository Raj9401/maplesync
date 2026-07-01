"use client";

import { Suspense, useState } from "react";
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

type TabKey = "overview" | "payers" | "ledger";

const TABS: { key: TabKey; chapter: string; label: string; sub: string }[] = [
  { key: "overview", chapter: "I", label: "Overview", sub: "The headline" },
  { key: "payers", chapter: "II", label: "Payers", sub: "Who's paying" },
  { key: "ledger", chapter: "III", label: "Ledger", sub: "The record" },
];

function formatCurrency(value: number): string {
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(2)}M`;
  if (value >= 1_000) return `$${(value / 1_000).toFixed(1)}K`;
  return `$${value.toFixed(2)}`;
}

function Sparkline({ data, className = "" }: { data: number[]; className?: string }) {
  if (data.length < 2) return null;
  const w = 120;
  const h = 40;
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;
  const points = data.map((v, i) => {
    const x = (i / (data.length - 1)) * w;
    const y = h - 4 - ((v - min) / range) * (h - 8);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const line = points.join(" ");
  const area = `0,${h} ${line} ${w},${h}`;

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={`h-12 w-full ${className}`} preserveAspectRatio="none">
      <defs>
        <linearGradient id="sparkGradient" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" className="[stop-color:hsl(var(--brand-foreground))]" stopOpacity={0.35} />
          <stop offset="100%" className="[stop-color:hsl(var(--brand-foreground))]" stopOpacity={0} />
        </linearGradient>
      </defs>
      <polygon points={area} fill="url(#sparkGradient)" />
      <polyline
        points={line}
        fill="none"
        className="stroke-[hsl(var(--brand-foreground))]"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

/* ─────────────────────────────────────────────────────────────
   Editorial primitives
   ───────────────────────────────────────────────────────────── */

function Chapter({
  n,
  title,
  eyebrow,
  action,
}: {
  n: string;
  title: React.ReactNode;
  eyebrow?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 border-t border-border pt-8 md:flex-row md:items-end md:justify-between">
      <div className="flex items-baseline gap-5">
        <span className="font-serif-display text-4xl font-light italic text-accent md:text-5xl">
          § {n}
        </span>
        <div>
          {eyebrow && (
            <span className="block text-[10px] font-medium uppercase tracking-[0.24em] text-foreground/50">
              {eyebrow}
            </span>
          )}
          <h2 className="mt-1 font-serif-display text-2xl font-light tracking-tight md:text-3xl">
            {title}
          </h2>
        </div>
      </div>
      {action}
    </div>
  );
}

function Panel({
  children,
  className = "",
  padded = true,
}: {
  children: React.ReactNode;
  className?: string;
  padded?: boolean;
}) {
  return (
    <div
      data-testid="analytics-panel"
      className={`overflow-hidden rounded-2xl border border-border bg-card/70 backdrop-blur-sm shadow-editorial ${
        padded ? "p-6" : ""
      } ${className}`}
    >
      {children}
    </div>
  );
}

function PanelHeader({
  icon: Icon,
  title,
  desc,
  action,
}: {
  icon?: React.ElementType;
  title: string;
  desc?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="flex items-center gap-3">
        {Icon && (
          <div className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-background text-foreground">
            <Icon className="h-4 w-4" />
          </div>
        )}
        <div>
          <h3 className="font-serif-display text-lg font-medium tracking-tight text-foreground">
            {title}
          </h3>
          {desc && (
            <p className="text-xs uppercase tracking-[0.16em] text-foreground/50 mt-0.5">
              {desc}
            </p>
          )}
        </div>
      </div>
      {action}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
   Metric primitives — all on brand palette (no cyan/blue/emerald)
   ───────────────────────────────────────────────────────────── */

function KpiCell({
  label,
  value,
  icon: Icon,
  trend,
  sparkData,
  emphasis = "default",
}: {
  label: string;
  value: string;
  icon: React.ElementType;
  trend?: { value: number; label: string } | null;
  sparkData?: number[];
  emphasis?: "default" | "accent" | "danger";
}) {
  const isPositive = trend ? trend.value >= 0 : true;
  const emphasisRing =
    emphasis === "accent"
      ? "before:bg-accent"
      : emphasis === "danger"
        ? "before:bg-destructive"
        : "before:bg-foreground/30";

  return (
    <div
      data-testid={`kpi-${label.toLowerCase().replace(/\s+/g, "-")}`}
      className={`group relative flex flex-col justify-between rounded-2xl border border-border bg-card p-5 shadow-editorial transition-all before:absolute before:left-5 before:top-5 before:h-6 before:w-[3px] before:rounded-full ${emphasisRing} hover:-translate-y-0.5 hover:border-accent/60`}
    >
      <div className="flex items-start justify-between gap-3 pl-4">
        <div className="flex items-center gap-2 text-foreground/60">
          <Icon className="h-3.5 w-3.5" />
          <span className="text-[10px] font-medium uppercase tracking-[0.18em]">
            {label}
          </span>
        </div>
        {sparkData && sparkData.length > 1 && (
          <div className="w-16 opacity-40 [--brand-foreground:var(--brand)]">
            <svg viewBox="0 0 120 40" className="h-8 w-full" preserveAspectRatio="none">
              <polyline
                points={sparkData
                  .map((v, i) => {
                    const max = Math.max(...sparkData);
                    const min = Math.min(...sparkData);
                    const r = max - min || 1;
                    const x = (i / (sparkData.length - 1)) * 120;
                    const y = 36 - ((v - min) / r) * 32;
                    return `${x.toFixed(1)},${y.toFixed(1)}`;
                  })
                  .join(" ")}
                fill="none"
                stroke="hsl(var(--foreground))"
                strokeWidth={1.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
          </div>
        )}
      </div>
      <div className="mt-4 pl-4">
        <div className="font-serif-display text-4xl font-light tracking-tight text-foreground md:text-[2.75rem]">
          {value}
        </div>
        {trend && (
          <div className="mt-2 flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 text-xs font-semibold ${
                isPositive ? "text-accent" : "text-destructive"
              }`}
            >
              {isPositive ? (
                <TrendingUp className="h-3 w-3" />
              ) : (
                <TrendingDown className="h-3 w-3" />
              )}
              {isPositive ? "+" : ""}
              {trend.value.toFixed(1)}%
            </span>
            <span className="text-xs text-foreground/50">{trend.label}</span>
          </div>
        )}
      </div>
    </div>
  );
}

function InsightPill({
  label,
  value,
  subtext,
  emphasis = "default",
}: {
  label: string;
  value: string;
  subtext: string;
  emphasis?: "default" | "accent";
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-editorial">
      <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-foreground/50">
        {label}
      </p>
      <p
        className={`mt-3 font-serif-display text-4xl font-light tracking-tight ${
          emphasis === "accent" ? "text-accent" : "text-foreground"
        }`}
      >
        {value}
      </p>
      <p className="mt-1 text-xs text-foreground/60">{subtext}</p>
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
  const [tab, setTab] = useState<TabKey>("overview");

  const growth = metrics.growthPercent;
  const growthPositive = growth !== null && growth >= 0;
  const hasAlerts = advancedInsights.flaggedCount > 0 || advancedInsights.failedCount > 0;
  const maxDayCount = Math.max(...advancedInsights.dayOfWeekPattern.map((x) => x.count), 1);
  const topPayerCap = Math.max(...topCustomers.slice(0, 5).map((c) => c.totalAmount), 1);

  return (
    <div
      data-testid="analytics-dashboard"
      className="space-y-10 animate-float-in pb-20"
    >
      {/* ── Masthead ─────────────────────────────────────────── */}
      <header className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="text-xs font-medium uppercase tracking-[0.22em] text-foreground/50">
            § Analytics · The report
          </span>
          <h1 className="mt-4 font-serif-display text-h2 font-light tracking-tight">
            Revenue, <span className="italic text-accent">at a glance.</span>
          </h1>
          <p className="mt-2 text-body text-foreground/70">
            A quarterly-style report of every Interac e-Transfer across your workspaces.
          </p>
        </div>
        <Suspense fallback={null}>
          <FilterPanel clients={filterOptions.clients} senders={filterOptions.senders} />
        </Suspense>
      </header>

      {showSyncBanner && (
        <div
          data-testid="sync-banner"
          className="flex items-center gap-3 rounded-full border border-accent/30 bg-accent/10 px-5 py-3"
        >
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-accent text-accent-foreground">
            <Zap className="h-3.5 w-3.5" />
          </div>
          <p className="text-sm font-medium text-foreground">
            Gmail connected successfully. Your transfers are syncing quietly in the background.
          </p>
        </div>
      )}

      {/* ── Hero Revenue ─────────────────────────────────────── */}
      <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-brand via-brand to-brand/90 p-8 text-brand-foreground shadow-brand lg:p-12">
        <div className="pointer-events-none absolute -right-20 -top-20 h-80 w-80 rounded-full bg-accent/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-brand-strong/30 blur-3xl" />

        <div className="relative z-10 flex flex-col gap-10 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full bg-brand-foreground/15 px-3 py-1 text-[10px] font-medium uppercase tracking-[0.22em] backdrop-blur-sm">
              <Sparkles className="h-3 w-3" />
              Total revenue · Report period
            </div>
            <div className="font-serif-display text-6xl font-light tracking-tight lg:text-8xl">
              {formatCurrency(metrics.totalRevenue)}
            </div>
            <div className="flex flex-wrap items-center gap-3 text-brand-foreground/80">
              {growth !== null && (
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold backdrop-blur-sm ${
                    growthPositive ? "bg-accent text-accent-foreground" : "bg-destructive text-destructive-foreground"
                  }`}
                >
                  {growthPositive ? (
                    <TrendingUp className="h-4 w-4" />
                  ) : (
                    <TrendingDown className="h-4 w-4" />
                  )}
                  {growthPositive ? "+" : ""}
                  {growth.toFixed(1)}% vs previous
                </span>
              )}
              <span className="ledger-rule inline-block h-px w-10 opacity-40" />
              <span>{metrics.paymentCount.toLocaleString()} payments processed</span>
            </div>
          </div>
          <div className="w-full max-w-md space-y-2">
            <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.22em] text-brand-foreground/60">
              <span>Fig. A — 30-day trend</span>
              <span>{timeSeries.length} data points</span>
            </div>
            <Sparkline data={timeSeries.slice(-30).map((t) => t.amount)} />
          </div>
        </div>
      </div>

      {/* ── Editorial Tab Nav ────────────────────────────────── */}
      <nav
        data-testid="analytics-tabs"
        className="sticky top-20 z-30 -mx-2 flex items-end gap-1 border-b border-border bg-background/85 px-2 backdrop-blur-xl md:top-24"
      >
        {TABS.map((t) => {
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              data-testid={`tab-${t.key}`}
              className={`group relative flex items-baseline gap-2 px-4 py-4 text-sm transition-colors md:px-5 md:py-5 ${
                active ? "text-foreground" : "text-foreground/50 hover:text-foreground"
              }`}
            >
              <span
                className={`font-serif-display text-lg italic ${
                  active ? "text-accent" : "text-foreground/40"
                }`}
              >
                {t.chapter}
              </span>
              <span className="font-medium tracking-tight">{t.label}</span>
              <span className="hidden text-[10px] uppercase tracking-[0.18em] text-foreground/40 md:inline">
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

      {/* ── TAB I: OVERVIEW ──────────────────────────────────── */}
      {tab === "overview" && (
        <div data-testid="panel-overview" className="space-y-10 animate-float-in">
          {/* KPI band */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCell
              label="Average payment"
              value={formatCurrency(metrics.avgPayment)}
              icon={DollarSign}
              emphasis="accent"
            />
            <KpiCell
              label="Total payments"
              value={metrics.paymentCount.toLocaleString()}
              icon={Activity}
              sparkData={timeSeries.map((t) => t.count)}
            />
            <KpiCell
              label="Unique payers"
              value={insights.totalCustomers.toLocaleString()}
              icon={Users}
              trend={
                insights.repeatRate > 0
                  ? { value: insights.repeatRate, label: "repeat rate" }
                  : null
              }
            />
            <KpiCell
              label={hasAlerts ? "Active alerts" : "Data health"}
              value={
                hasAlerts
                  ? `${advancedInsights.flaggedCount + advancedInsights.failedCount}`
                  : "All clear"
              }
              icon={hasAlerts ? AlertTriangle : Shield}
              emphasis={hasAlerts ? "danger" : "default"}
            />
          </div>

          {/* Chapter: Trend */}
          <Chapter
            n="a"
            eyebrow="Fig. 01 — Trend"
            title={
              <>
                The <span className="italic text-accent">revenue curve.</span>
              </>
            }
          />
          <Panel padded={false}>
            <div className="p-6 pb-2">
              <PanelHeader
                icon={TrendingUp}
                title="Revenue trend"
                desc="Daily revenue over the report period"
              />
            </div>
            <div className="px-2 pb-4">
              <Suspense fallback={<ChartSkeleton height={340} />}>
                <RevenueChart data={timeSeries} height={340} />
              </Suspense>
            </div>
          </Panel>

          {/* Chapter: Rhythm */}
          <Chapter
            n="b"
            eyebrow="Fig. 02 — Rhythm"
            title={
              <>
                Weekly <span className="italic text-accent">cadence.</span>
              </>
            }
          />
          <Panel>
            <PanelHeader
              icon={Calendar}
              title="Weekly pattern"
              desc="Activity intensity by day of week"
            />
            {advancedInsights.dayOfWeekPattern.length > 0 ? (
              <div className="mt-6 grid grid-cols-7 gap-2">
                {advancedInsights.dayOfWeekPattern.map((d) => {
                  const intensity = d.count / maxDayCount;
                  const isPeak = d.count === maxDayCount && d.count > 0;
                  return (
                    <div
                      key={d.day}
                      className="group flex flex-col items-center rounded-2xl p-3 transition-colors hover:bg-muted/40"
                    >
                      <span className="text-[10px] font-medium uppercase tracking-[0.16em] text-foreground/50">
                        {d.day.slice(0, 3)}
                      </span>
                      <div className="relative my-3 h-24 w-full overflow-hidden rounded-xl bg-muted/30">
                        <div
                          className={`absolute bottom-0 left-0 right-0 rounded-xl transition-all ${
                            isPeak ? "bg-accent" : "bg-foreground/70"
                          }`}
                          style={{ height: `${Math.max(intensity * 100, 4)}%` }}
                        />
                      </div>
                      <span className="font-serif-display text-xl font-light text-foreground">
                        {d.count}
                      </span>
                      <span className="text-[10px] uppercase tracking-[0.14em] text-foreground/50">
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
              <div className="mt-6 flex h-32 items-center justify-center text-sm text-foreground/50">
                No pattern data available
              </div>
            )}
          </Panel>

          {/* Alerts (only if there are any) */}
          {hasAlerts && (
            <>
              <Chapter
                n="c"
                eyebrow="Fig. 03 — Attention"
                title={
                  <>
                    Requires <span className="italic text-destructive">review.</span>
                  </>
                }
              />
              <Panel>
                <div className="flex items-start gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-destructive/40 bg-destructive/10 text-destructive">
                    <AlertTriangle className="h-4 w-4" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-serif-display text-lg font-medium">
                      {advancedInsights.flaggedCount + advancedInsights.failedCount} items need attention
                    </h3>
                    <p className="mt-1 text-sm text-foreground/70">
                      SPF/DKIM verification failed or parsing errors detected. Review the
                      Ledger tab to inspect each transaction.
                    </p>
                    <div className="mt-4 flex flex-wrap gap-2 text-xs">
                      {advancedInsights.flaggedCount > 0 && (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-destructive/30 bg-destructive/5 px-3 py-1 text-destructive">
                          <AlertTriangle className="h-3 w-3" />
                          {advancedInsights.flaggedCount} SPF/DKIM flagged
                        </span>
                      )}
                      {advancedInsights.failedCount > 0 && (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-destructive/30 bg-destructive/5 px-3 py-1 text-destructive">
                          <AlertTriangle className="h-3 w-3" />
                          {advancedInsights.failedCount} parse failed
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => setTab("ledger")}
                    data-testid="jump-to-ledger"
                    className="link-underline shrink-0 text-sm font-medium text-foreground"
                  >
                    Review in Ledger →
                  </button>
                </div>
              </Panel>
            </>
          )}
        </div>
      )}

      {/* ── TAB II: PAYERS ───────────────────────────────────── */}
      {tab === "payers" && (
        <div data-testid="panel-payers" className="space-y-10 animate-float-in">
          {/* Payer insights band */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <InsightPill
              label="Total payers"
              value={insights.totalCustomers.toLocaleString()}
              subtext="Unique senders identified"
              emphasis="accent"
            />
            <InsightPill
              label="Repeat payers"
              value={insights.repeatCustomers.toString()}
              subtext={`${insights.repeatRate.toFixed(0)}% of total`}
            />
            <InsightPill
              label="One-time payers"
              value={insights.oneTimeCustomers.toString()}
              subtext="Single transactions"
            />
            <InsightPill
              label="Avg days between"
              value={insights.avgDaysBetweenPayments?.toString() ?? "—"}
              subtext={insights.busiestDayOfWeek ? `Peak: ${insights.busiestDayOfWeek}` : "Payment frequency"}
            />
          </div>

          {/* Chapter: Roster */}
          <Chapter
            n="a"
            eyebrow="Fig. 04 — Roster"
            title={
              <>
                Top <span className="italic text-accent">payers.</span>
              </>
            }
          />

          <div className="grid gap-6 lg:grid-cols-5">
            {/* Ranked list — left 2 columns */}
            <Panel className="lg:col-span-2" padded={false}>
              <div className="p-6 pb-3">
                <PanelHeader icon={Users} title="Ranked by volume" desc="Top 5 senders" />
              </div>
              <ol className="divide-y divide-border">
                {topCustomers.slice(0, 5).map((customer, i) => {
                  const share = (customer.totalAmount / topPayerCap) * 100;
                  return (
                    <li
                      key={customer.senderName}
                      data-testid={`top-payer-${i}`}
                      className="group relative px-6 py-4 transition-colors hover:bg-muted/40"
                    >
                      <div className="flex items-center gap-4">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border bg-background font-serif-display text-lg font-light">
                          {i + 1}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium text-foreground">
                            {customer.senderName}
                          </p>
                          <p className="mt-0.5 text-[10px] uppercase tracking-[0.16em] text-foreground/50">
                            {customer.paymentCount} payments
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-serif-display text-xl font-light tracking-tight text-foreground">
                            $
                            {customer.totalAmount.toLocaleString("en-CA", {
                              minimumFractionDigits: 0,
                            })}
                          </p>
                        </div>
                      </div>
                      {/* subtle share bar */}
                      <div
                        className="pointer-events-none absolute inset-x-6 bottom-0 h-px overflow-hidden rounded-full bg-transparent"
                        aria-hidden
                      >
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

            {/* Payer breakdown chart — right 3 columns */}
            <Panel className="lg:col-span-3" padded={false}>
              <div className="p-6 pb-2">
                <PanelHeader
                  icon={BarChart3}
                  title="Payer breakdown"
                  desc="Revenue distribution by customer"
                />
              </div>
              <div className="p-4">
                <Suspense fallback={<ChartSkeleton height={300} />}>
                  <CustomerBarChart data={topCustomers} height={300} />
                </Suspense>
              </div>
            </Panel>
          </div>

          {/* Chapter: Loyalty ring */}
          <Chapter
            n="b"
            eyebrow="Fig. 05 — Loyalty"
            title={
              <>
                Repeat versus <span className="italic text-accent">one-time.</span>
              </>
            }
          />
          <Panel>
            <div className="grid gap-8 md:grid-cols-2">
              <div className="flex flex-col gap-3">
                <div className="flex items-baseline justify-between">
                  <span className="text-[10px] font-medium uppercase tracking-[0.2em] text-foreground/50">
                    Repeat payers
                  </span>
                  <span className="font-serif-display text-2xl font-light text-accent">
                    {insights.repeatCustomers} · {insights.repeatRate.toFixed(0)}%
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-accent transition-all"
                    style={{ width: `${insights.repeatRate}%` }}
                  />
                </div>
                <p className="text-xs text-foreground/60">
                  Customers who&rsquo;ve paid more than once — your recurring revenue base.
                </p>
              </div>
              <div className="flex flex-col gap-3">
                <div className="flex items-baseline justify-between">
                  <span className="text-[10px] font-medium uppercase tracking-[0.2em] text-foreground/50">
                    One-time payers
                  </span>
                  <span className="font-serif-display text-2xl font-light text-foreground">
                    {insights.oneTimeCustomers} ·{" "}
                    {(100 - insights.repeatRate).toFixed(0)}%
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-foreground/60 transition-all"
                    style={{ width: `${100 - insights.repeatRate}%` }}
                  />
                </div>
                <p className="text-xs text-foreground/60">
                  Single-transaction senders — opportunities to convert to repeat.
                </p>
              </div>
            </div>
          </Panel>
        </div>
      )}

      {/* ── TAB III: LEDGER ──────────────────────────────────── */}
      {tab === "ledger" && (
        <div data-testid="panel-ledger" className="space-y-10 animate-float-in">
          {/* Distribution + Parse status side by side */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Panel padded={false}>
              <div className="p-6 pb-2">
                <PanelHeader
                  icon={Wallet}
                  title="Payment size distribution"
                  desc="How large are the transfers?"
                />
              </div>
              <div className="p-4">
                <Suspense fallback={<ChartSkeleton height={220} />}>
                  <PaymentHistogram data={distribution.byAmount} height={220} />
                </Suspense>
              </div>
            </Panel>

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
                  height={220}
                />
              </div>
            </Panel>
          </div>

          {/* Chapter: The record */}
          <Chapter
            n="a"
            eyebrow="Fig. 06 — The record"
            title={
              <>
                Every <span className="italic text-accent">transaction.</span>
              </>
            }
            action={
              <span className="text-xs uppercase tracking-[0.2em] text-foreground/50">
                {payments.length.toLocaleString()} entries
              </span>
            }
          />
          <Panel padded={false}>
            <div className="p-6 pb-4">
              <PanelHeader
                icon={BookOpen}
                title="Recent transactions"
                desc="Search, sort, filter, and export"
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
