"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartSkeleton, EmptyChart } from "./chart-skeleton";

interface PaymentHistogramProps {
  data: Array<{ bucket: string; count: number; total: number }>;
  loading?: boolean;
  height?: number;
}

function CustomTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: { bucket: string; count: number; total: number } }>;
}) {
  if (!active || !payload?.length) return null;
  const d = payload[0]!.payload;
  return (
    <div className="rounded-xl border border-border bg-card px-4 py-3 shadow-xl">
      <p className="font-semibold text-foreground">{d.bucket}</p>
      <p className="mt-1 text-sm text-muted-foreground">
        <span className="font-bold text-brand">{d.count}</span> payment{d.count !== 1 ? "s" : ""}
      </p>
      <p className="text-sm text-muted-foreground">
        Total: <span className="font-semibold">${d.total.toLocaleString("en-CA", { minimumFractionDigits: 2 })}</span>
      </p>
    </div>
  );
}

export function PaymentHistogram({ data, loading, height = 250 }: PaymentHistogramProps) {
  if (loading) return <ChartSkeleton height={height} />;
  if (data.length === 0) return <EmptyChart message="No payment distribution data" />;

  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="barHistogram" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="hsl(var(--brand))" stopOpacity={1} />
            <stop offset="100%" stopColor="hsl(var(--brand-strong))" stopOpacity={0.7} />
          </linearGradient>
        </defs>
        <CartesianGrid
          strokeDasharray="3 3"
          stroke="hsl(var(--border))"
          vertical={false}
        />
        <XAxis
          dataKey="bucket"
          tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
          tickLine={false}
          axisLine={false}
          tickMargin={12}
        />
        <YAxis
          tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
          tickLine={false}
          axisLine={false}
          tickMargin={8}
        />
        <Tooltip content={<CustomTooltip />} cursor={{ fill: "hsl(var(--muted) / 0.3)" }} />
        <Bar dataKey="count" fill="url(#barHistogram)" radius={[8, 8, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
