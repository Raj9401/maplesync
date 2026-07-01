"use client";

import { Suspense } from "react";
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
          <stop offset="0%" className="[stop-color:hsl(var(--brand-foreground))]" stopOpacity={0.3} />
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

function StatCard({
  title,
  value,
  change,
  icon: Icon,
  color = "brand",
  sparkData,
}: {
  title: string;
  value: string;
  change?: { value: number; label: string } | null;
  icon: React.ElementType;
  color?: "brand" | "success" | "warning" | "info";
  sparkData?: number[];
}) {
  const isPositive = change ? change.value >= 0 : true;
  const bgClasses = {
    brand: "bg-brand/10 text-brand",
    success: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    warning: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    info: "bg-cyan-500/10 text-cyan-600 dark:text-cyan-400",
  };

  return (
    <div className="group relative overflow-hidden rounded-2xl border border-border bg-card p-6 shadow-sm transition-all duration-300 hover:shadow-lg hover:shadow-brand/10 hover:-translate-y-0.5">
      <div className="absolute inset-0 bg-gradient-to-br from-transparent via-transparent to-brand/[0.02] dark:to-brand/[0.05] opacity-0 transition-opacity group-hover:opacity-100" />
      <div className="relative">
        <div className="flex items-start justify-between">
          <div className={`rounded-xl p-2.5 ${bgClasses[color]}`}>
            <Icon className="h-5 w-5" />
          </div>
          {sparkData && sparkData.length > 1 && (
            <div className="w-20 opacity-60">
              <Sparkline data={sparkData} />
            </div>
          )}
        </div>
        <div className="mt-4">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">{title}</p>
          <p className="mt-2 font-serif-display text-4xl font-light tracking-tight text-foreground">{value}</p>
        </div>
        {change && (
          <div className="mt-3 flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${
                isPositive
                  ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400"
                  : "bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400"
              }`}
            >
              {isPositive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
              {isPositive ? "+" : ""}
              {change.value.toFixed(1)}%
            </span>
            <span className="text-xs text-muted-foreground">{change.label}</span>
          </div>
        )}
      </div>
    </div>
  );
}

function GlassCard({
  children,
  className = "",
  noPadding = false,
}: {
  children: React.ReactNode;
  className?: string;
  noPadding?: boolean;
}) {
  return (
    <div
      className={`overflow-hidden rounded-2xl border border-border bg-card/80 backdrop-blur-sm shadow-sm ${
        noPadding ? "" : "p-6"
      } ${className}`}
    >
      {children}
    </div>
  );
}

function SectionHeader({ icon: Icon, title, description }: { icon: React.ElementType; title: string; description?: string }) {
  return (
    <div className="flex items-center gap-3 mb-4">
      <div className="rounded-xl bg-gradient-to-br from-brand to-brand-strong p-2 text-white shadow-brand-sm">
        <Icon className="h-4 w-4" />
      </div>
      <div>
        <h3 className="font-semibold text-foreground">{title}</h3>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
    </div>
  );
}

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
  const growth = metrics.growthPercent;
  const growthPositive = growth !== null && growth >= 0;
  const hasAlerts = advancedInsights.flaggedCount > 0 || advancedInsights.failedCount > 0;

  return (
    <div className="space-y-8 animate-float-in">
      {/* Header */}
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="text-xs font-medium uppercase tracking-[0.22em] text-foreground/50">
            § Analytics · Live intelligence
          </span>
          <h1 className="mt-4 font-serif-display text-h2 font-light tracking-tight">
            Revenue, <span className="italic text-accent">at a glance.</span>
          </h1>
          <p className="mt-2 text-body text-foreground/70">
            Real-time Interac e-Transfer intelligence for your workspaces.
          </p>
        </div>
        <Suspense fallback={null}>
          <FilterPanel clients={filterOptions.clients} senders={filterOptions.senders} />
        </Suspense>
      </div>

      {showSyncBanner && (
        <div className="flex items-center gap-3 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 px-4 py-3">
          <div className="rounded-lg bg-emerald-500 p-1.5 text-white">
            <Zap className="h-4 w-4" />
          </div>
          <p className="text-sm font-medium text-emerald-800 dark:text-emerald-300">
            Gmail connected successfully. Your transfers are syncing.
          </p>
        </div>
      )}

      {/* Hero Revenue Card */}
      <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-brand via-brand to-brand/90 p-8 text-brand-foreground shadow-brand">
        <div className="pointer-events-none absolute -right-20 -top-20 h-80 w-80 rounded-full bg-accent/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-brand-strong/30 blur-3xl" />
        <div className="pointer-events-none absolute right-1/4 top-1/2 h-40 w-40 rounded-full bg-brand-foreground/5 blur-2xl" />
        
        <div className="relative z-10">
          <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full bg-brand-foreground/15 px-3 py-1 text-xs font-medium uppercase tracking-[0.2em] backdrop-blur-sm">
                <Sparkles className="h-3.5 w-3.5" />
                Total Revenue
              </div>
              <div className="font-serif-display text-6xl font-light tracking-tight lg:text-7xl">
                {formatCurrency(metrics.totalRevenue)}
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {growth !== null && (
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold backdrop-blur-sm ${
                      growthPositive ? "bg-accent/30" : "bg-destructive/30"
                    }`}
                  >
                    {growthPositive ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
                    {growthPositive ? "+" : ""}
                    {growth.toFixed(1)}% vs previous
                  </span>
                )}
                <span className="text-brand-foreground/70">
                  {metrics.paymentCount.toLocaleString()} payments processed
                </span>
              </div>
            </div>
            <div className="w-full max-w-sm">
              <p className="mb-2 text-xs uppercase tracking-[0.2em] text-brand-foreground/60">30-day trend</p>
              <Sparkline data={timeSeries.slice(-30).map((t) => t.amount)} />
            </div>
          </div>
        </div>
      </div>

      {/* Key Metrics Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Average Payment"
          value={formatCurrency(metrics.avgPayment)}
          icon={DollarSign}
          color="brand"
        />
        <StatCard
          title="Total Payments"
          value={metrics.paymentCount.toLocaleString()}
          icon={Activity}
          color="info"
          sparkData={timeSeries.map((t) => t.count)}
        />
        <StatCard
          title="Unique Payers"
          value={insights.totalCustomers.toLocaleString()}
          change={insights.repeatRate > 0 ? { value: insights.repeatRate, label: "repeat rate" } : null}
          icon={Users}
          color="success"
        />
        <StatCard
          title={hasAlerts ? "Alerts" : "Data Health"}
          value={hasAlerts ? `${advancedInsights.flaggedCount + advancedInsights.failedCount}` : "All Clear"}
          icon={hasAlerts ? AlertTriangle : Shield}
          color={hasAlerts ? "warning" : "success"}
        />
      </div>

      {/* Bento Grid */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Revenue Chart - spans 2 columns */}
        <GlassCard className="lg:col-span-2" noPadding>
          <div className="p-6 pb-0">
            <SectionHeader icon={TrendingUp} title="Revenue Trend" description="Daily revenue over time" />
          </div>
          <div className="px-2 pb-4">
            <Suspense fallback={<ChartSkeleton height={320} />}>
              <RevenueChart data={timeSeries} height={320} />
            </Suspense>
          </div>
        </GlassCard>

        {/* Top Payers */}
        <GlassCard noPadding>
          <div className="p-6 pb-0">
            <SectionHeader icon={Users} title="Top Payers" description="By volume" />
          </div>
          <div className="p-4">
            <div className="space-y-3">
              {topCustomers.slice(0, 5).map((customer, i) => (
                <div
                  key={customer.senderName}
                  className="flex items-center justify-between rounded-xl bg-muted/50 p-3 transition-colors hover:bg-muted"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-brand to-brand-strong text-xs font-bold text-white">
                      {i + 1}
                    </div>
                    <div>
                      <p className="font-medium text-sm text-foreground">{customer.senderName}</p>
                      <p className="text-xs text-muted-foreground">
                        {customer.paymentCount} payments
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-brand">
                      ${customer.totalAmount.toLocaleString("en-CA", { minimumFractionDigits: 0 })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </GlassCard>
      </div>

      {/* Second Row */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Payment Distribution */}
        <GlassCard noPadding>
          <div className="p-6 pb-0">
            <SectionHeader icon={BarChart3} title="Distribution" description="Payment amounts" />
          </div>
          <div className="p-4">
            <Suspense fallback={<ChartSkeleton height={200} />}>
              <PaymentHistogram data={distribution.byAmount} height={200} />
            </Suspense>
          </div>
        </GlassCard>

        {/* Parse Status */}
        <GlassCard noPadding>
          <div className="p-6 pb-0">
            <SectionHeader icon={Shield} title="Parse Status" description="Email processing" />
          </div>
          <div className="p-4">
            <StatusPieChart
              data={distribution.byStatus.map((s) => ({ label: s.status, count: s.count }))}
              height={200}
            />
          </div>
        </GlassCard>

        {/* Weekly Pattern */}
        <GlassCard>
          <SectionHeader icon={Calendar} title="Weekly Pattern" description="Activity by day" />
          {advancedInsights.dayOfWeekPattern.length > 0 ? (
            <div className="grid grid-cols-7 gap-1.5 mt-4">
              {advancedInsights.dayOfWeekPattern.map((d) => {
                const maxCount = Math.max(...advancedInsights.dayOfWeekPattern.map((x) => x.count));
                const intensity = d.count / (maxCount || 1);
                return (
                  <div
                    key={d.day}
                    className="flex flex-col items-center rounded-xl p-2 transition-colors hover:bg-muted/50"
                  >
                    <span className="text-[10px] font-medium text-muted-foreground uppercase">
                      {d.day.slice(0, 3)}
                    </span>
                    <div
                      className="my-2 h-16 w-full rounded-lg transition-colors"
                      style={{
                        backgroundColor: `hsl(var(--brand) / ${0.15 + intensity * 0.45})`,
                      }}
                    />
                    <span className="text-sm font-bold text-foreground">{d.count}</span>
                    <span className="text-[10px] text-muted-foreground">
                      ${d.total >= 1000 ? `${(d.total / 1000).toFixed(0)}K` : d.total.toFixed(0)}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex h-32 items-center justify-center text-sm text-muted-foreground">
              No pattern data available
            </div>
          )}
        </GlassCard>
      </div>

      {/* Insights Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <InsightCard
          label="Repeat Payers"
          value={insights.repeatCustomers.toString()}
          subtext={`${insights.repeatRate.toFixed(0)}% of total`}
          color="brand"
        />
        <InsightCard
          label="One-time Payers"
          value={insights.oneTimeCustomers.toString()}
          subtext="Single transactions"
          color="info"
        />
        <InsightCard
          label="Avg Days Between"
          value={insights.avgDaysBetweenPayments?.toString() ?? "-"}
          subtext="Payment frequency"
          color="success"
        />
        <InsightCard
          label="Busiest Day"
          value={insights.busiestDayOfWeek ?? "-"}
          subtext="Peak activity"
          color="warning"
        />
      </div>

      {/* Top Payers Chart */}
      <GlassCard noPadding>
        <div className="p-6 pb-0">
          <SectionHeader icon={Users} title="Payer Breakdown" description="Revenue by customer" />
        </div>
        <div className="p-4">
          <Suspense fallback={<ChartSkeleton height={280} />}>
            <CustomerBarChart data={topCustomers} height={280} />
          </Suspense>
        </div>
      </GlassCard>

      {/* Transactions Table */}
      <GlassCard noPadding>
        <div className="p-6 pb-4">
          <SectionHeader icon={Activity} title="Recent Transactions" description="Search, sort, and export" />
        </div>
        <div className="px-4 pb-4">
          <PaymentsTable data={payments} />
        </div>
      </GlassCard>
    </div>
  );
}

function InsightCard({
  label,
  value,
  subtext,
  color,
}: {
  label: string;
  value: string;
  subtext: string;
  color: "brand" | "success" | "warning" | "info";
}) {
  const gradients = {
    brand: "from-brand/10 to-brand-strong/10",
    success: "from-emerald-500/10 to-teal-500/10",
    warning: "from-amber-500/10 to-orange-500/10",
    info: "from-cyan-500/10 to-blue-500/10",
  };
  const textColors = {
    brand: "text-brand",
    success: "text-emerald-600 dark:text-emerald-400",
    warning: "text-amber-600 dark:text-amber-400",
    info: "text-cyan-600 dark:text-cyan-400",
  };

  return (
    <div className={`rounded-2xl bg-gradient-to-br ${gradients[color]} border border-border p-5`}>
      <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">{label}</p>
      <p className={`mt-2 font-serif-display text-4xl font-light tracking-tight ${textColors[color]}`}>{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{subtext}</p>
    </div>
  );
}
