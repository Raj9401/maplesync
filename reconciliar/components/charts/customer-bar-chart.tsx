"use client";

import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Cell,
} from "recharts";
import { ChartSkeleton, EmptyChart } from "./chart-skeleton";

interface CustomerBarChartProps {
  data: Array<{ senderName: string; totalAmount: number; paymentCount: number }>;
  loading?: boolean;
  height?: number;
}

function CustomTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: { senderName: string; totalAmount: number; paymentCount: number } }>;
}) {
  if (!active || !payload?.length) return null;
  const d = payload[0]!.payload;
  return (
    <div className="rounded-xl border border-border bg-card px-4 py-3 shadow-xl">
      <p className="font-semibold text-foreground">{d.senderName}</p>
      <p className="mt-1 text-lg font-bold text-brand">
        ${d.totalAmount.toLocaleString("en-CA", { minimumFractionDigits: 2 })}
      </p>
      <p className="text-xs text-muted-foreground">
        {d.paymentCount} payment{d.paymentCount !== 1 ? "s" : ""}
      </p>
    </div>
  );
}

const COLORS = [
  "hsl(221, 83%, 53%)",
  "hsl(250, 95%, 62%)",
  "hsl(199, 89%, 48%)",
  "hsl(142, 76%, 36%)",
  "hsl(262, 83%, 58%)",
  "hsl(38, 92%, 50%)",
  "hsl(330, 81%, 60%)",
  "hsl(173, 80%, 40%)",
  "hsl(12, 76%, 61%)",
  "hsl(280, 65%, 60%)",
];

export function CustomerBarChart({ data, loading, height = 300 }: CustomerBarChartProps) {
  if (loading) return <ChartSkeleton height={height} />;
  if (data.length === 0) return <EmptyChart message="No customer data" />;

  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} layout="vertical" margin={{ top: 0, right: 20, left: 0, bottom: 0 }}>
        <XAxis
          type="number"
          tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
          tickLine={false}
          axisLine={false}
          tickFormatter={(value: number) =>
            value >= 1000 ? `$${(value / 1000).toFixed(0)}k` : `$${value}`
          }
        />
        <YAxis
          type="category"
          dataKey="senderName"
          tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
          tickLine={false}
          axisLine={false}
          width={120}
          tickFormatter={(value: string) =>
            value.length > 14 ? value.slice(0, 12) + "..." : value
          }
        />
        <Tooltip content={<CustomTooltip />} cursor={{ fill: "hsl(var(--muted) / 0.3)" }} />
        <Bar dataKey="totalAmount" radius={[0, 8, 8, 0]}>
          {data.map((_, index) => (
            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
