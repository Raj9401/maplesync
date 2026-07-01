"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartSkeleton, EmptyChart } from "./chart-skeleton";

interface RevenueChartProps {
  data: Array<{ date: string; amount: number; count: number }>;
  loading?: boolean;
  height?: number;
}

function CustomTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ value: number; payload: { count: number } }>;
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-border bg-card px-4 py-3 shadow-xl">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 text-lg font-bold text-foreground">
        ${payload[0]!.value.toLocaleString("en-CA", { minimumFractionDigits: 2 })}
      </p>
      <p className="text-xs text-muted-foreground">
        {payload[0]!.payload.count} payment{payload[0]!.payload.count !== 1 ? "s" : ""}
      </p>
    </div>
  );
}

export function RevenueChart({ data, loading, height = 350 }: RevenueChartProps) {
  if (loading) return <ChartSkeleton height={height} />;
  if (data.length === 0) return <EmptyChart message="No revenue data for this period" />;

  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="hsl(var(--brand))" stopOpacity={0.4} />
            <stop offset="50%" stopColor="hsl(var(--brand-strong))" stopOpacity={0.15} />
            <stop offset="100%" stopColor="hsl(var(--brand))" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="strokeRevenue" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="hsl(var(--brand))" />
            <stop offset="100%" stopColor="hsl(var(--brand-strong))" />
          </linearGradient>
        </defs>
        <CartesianGrid
          strokeDasharray="3 3"
          stroke="hsl(var(--border))"
          vertical={false}
        />
        <XAxis
          dataKey="date"
          tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
          tickLine={false}
          axisLine={false}
          tickMargin={12}
          tickFormatter={(value: string) => {
            if (value.length === 7) return value;
            const d = new Date(value);
            return d.toLocaleDateString("en-CA", { month: "short", day: "numeric" });
          }}
        />
        <YAxis
          tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
          tickLine={false}
          axisLine={false}
          tickMargin={12}
          tickFormatter={(value: number) =>
            value >= 1000 ? `$${(value / 1000).toFixed(0)}k` : `$${value}`
          }
        />
        <Tooltip content={<CustomTooltip />} />
        <Area
          type="monotone"
          dataKey="amount"
          stroke="url(#strokeRevenue)"
          strokeWidth={3}
          fillOpacity={1}
          fill="url(#colorRevenue)"
          activeDot={{
            r: 6,
            fill: "hsl(var(--brand))",
            stroke: "white",
            strokeWidth: 3,
          }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
