"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { ChartSkeleton, EmptyChart } from "./chart-skeleton";

const STATUS_COLORS: Record<string, { fill: string; bg: string }> = {
  ok: { fill: "#10B981", bg: "bg-emerald-500" },
  flagged: { fill: "#EF4444", bg: "bg-red-500" },
  failed: { fill: "#F59E0B", bg: "bg-amber-500" },
  pending: { fill: "#6B7280", bg: "bg-gray-500" },
};

const SOURCE_COLORS: Record<string, { fill: string; bg: string }> = {
  gmail: { fill: "#3B82F6", bg: "bg-blue-500" },
  postmark: { fill: "#EC4899", bg: "bg-pink-500" },
};

interface PieChartProps {
  data: Array<{ label: string; count: number }>;
  colorMap?: Record<string, { fill: string; bg: string }>;
  loading?: boolean;
  height?: number;
}

function CustomTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ name: string; value: number }>;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-border bg-card px-4 py-3 shadow-xl">
      <p className="text-sm capitalize text-foreground">
        <span className="font-semibold">{payload[0]!.name}</span>: {payload[0]!.value}
      </p>
    </div>
  );
}

export function StatusPieChart({
  data,
  colorMap = STATUS_COLORS,
  loading,
  height = 250,
}: PieChartProps) {
  if (loading) return <ChartSkeleton height={height} />;
  if (data.length === 0) return <EmptyChart message="No data" />;

  const total = data.reduce((sum, d) => sum + d.count, 0);

  return (
    <div className="flex items-center gap-6">
      <ResponsiveContainer width="55%" height={height}>
        <PieChart>
          <Pie
            data={data}
            dataKey="count"
            nameKey="label"
            cx="50%"
            cy="50%"
            innerRadius={55}
            outerRadius={85}
            paddingAngle={3}
            strokeWidth={0}
          >
            {data.map((entry) => (
              <Cell
                key={entry.label}
                fill={colorMap[entry.label]?.fill ?? "#6B7280"}
              />
            ))}
          </Pie>
          <Tooltip content={<CustomTooltip />} />
        </PieChart>
      </ResponsiveContainer>
      <div className="flex flex-col gap-3">
        {data.map((entry) => {
          const color = colorMap[entry.label];
          const percentage = total > 0 ? ((entry.count / total) * 100).toFixed(0) : 0;
          return (
            <div key={entry.label} className="flex items-center gap-3">
              <div className={`h-3 w-3 rounded-full ${color?.bg ?? "bg-gray-500"}`} />
              <div>
                <p className="text-sm font-medium capitalize">{entry.label}</p>
                <p className="text-xs text-muted-foreground">
                  {entry.count} ({percentage}%)
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function SourcePieChart(props: Omit<PieChartProps, "colorMap">) {
  return <StatusPieChart {...props} colorMap={SOURCE_COLORS} />;
}
