import { and, count, desc, eq, gte, lte, sql, min, max, ne } from "drizzle-orm";
import type { NeonHttpDatabase } from "drizzle-orm/neon-http";
import * as schema from "@/drizzle/schema";
import { buildWhereConditions } from "./queryHelpers";
import type {
  AnalyticsFilters,
  RevenueMetrics,
  TimeSeriesPoint,
  TopCustomer,
  PaymentDistribution,
  CustomerInsights,
  FilterOptions,
  AdvancedInsights,
  LargestTransfer,
  DormantPayer,
  DuplicateReference,
  ParseTrend,
  DayOfWeekPattern,
} from "./types";

type Db = NeonHttpDatabase<typeof schema>;

function getPreviousPeriodRange(filters: AnalyticsFilters): {
  startDate: Date | null;
  endDate: Date | null;
} {
  if (!filters.dateRange.startDate || !filters.dateRange.endDate) {
    return { startDate: null, endDate: null };
  }
  const start = new Date(filters.dateRange.startDate);
  const end = new Date(filters.dateRange.endDate);
  const durationMs = end.getTime() - start.getTime();
  const prevEnd = new Date(start.getTime() - 1);
  const prevStart = new Date(prevEnd.getTime() - durationMs);
  return { startDate: prevStart, endDate: prevEnd };
}

export async function getRevenueMetrics(
  db: Db,
  orgId: string,
  filters: AnalyticsFilters
): Promise<RevenueMetrics> {
  const where = buildWhereConditions(orgId, filters);

  const [row] = await db
    .select({
      totalRevenue: sql<string>`coalesce(sum(${schema.incomingTransfers.amount}), 0)`,
      avgPayment: sql<string>`coalesce(avg(${schema.incomingTransfers.amount}), 0)`,
      paymentCount: count(),
    })
    .from(schema.incomingTransfers)
    .where(where);

  const totalRevenue = parseFloat(row?.totalRevenue ?? "0");
  const avgPayment = parseFloat(row?.avgPayment ?? "0");
  const paymentCount = row?.paymentCount ?? 0;

  let previousPeriodRevenue = 0;
  let growthPercent: number | null = null;

  const prevRange = getPreviousPeriodRange(filters);
  if (prevRange.startDate && prevRange.endDate) {
    const prevConditions = [
      eq(schema.incomingTransfers.orgId, orgId),
      eq(schema.incomingTransfers.parseStatus, filters.status ?? "ok"),
      gte(schema.incomingTransfers.receivedAt, prevRange.startDate),
      lte(schema.incomingTransfers.receivedAt, prevRange.endDate),
    ];
    if (filters.clientId && filters.clientId !== "all") {
      prevConditions.push(eq(schema.incomingTransfers.clientId, filters.clientId));
    }

    const [prevRow] = await db
      .select({
        totalRevenue: sql<string>`coalesce(sum(${schema.incomingTransfers.amount}), 0)`,
      })
      .from(schema.incomingTransfers)
      .where(and(...prevConditions));

    previousPeriodRevenue = parseFloat(prevRow?.totalRevenue ?? "0");
    if (previousPeriodRevenue > 0) {
      growthPercent =
        ((totalRevenue - previousPeriodRevenue) / previousPeriodRevenue) * 100;
    }
  }

  return {
    totalRevenue,
    avgPayment: Math.round(avgPayment * 100) / 100,
    paymentCount,
    growthPercent: growthPercent !== null ? Math.round(growthPercent * 10) / 10 : null,
    previousPeriodRevenue,
  };
}

export async function getRevenueTimeSeries(
  db: Db,
  orgId: string,
  filters: AnalyticsFilters,
  granularity: "day" | "week" | "month" = "day"
): Promise<TimeSeriesPoint[]> {
  const where = buildWhereConditions(orgId, filters);

  const truncExpr =
    granularity === "month"
      ? sql`to_char(date_trunc('month', ${schema.incomingTransfers.receivedAt}), 'YYYY-MM')`
      : granularity === "week"
        ? sql`to_char(date_trunc('week', ${schema.incomingTransfers.receivedAt}), 'YYYY-MM-DD')`
        : sql`to_char(date_trunc('day', ${schema.incomingTransfers.receivedAt}), 'YYYY-MM-DD')`;

  const rows = await db
    .select({
      date: truncExpr.as("date"),
      amount: sql<string>`coalesce(sum(${schema.incomingTransfers.amount}), 0)`.as("amount"),
      count: count().as("count"),
    })
    .from(schema.incomingTransfers)
    .where(where)
    .groupBy(sql`date`)
    .orderBy(sql`date`);

  return rows.map((r) => ({
    date: r.date as string,
    amount: parseFloat(r.amount as string),
    count: r.count,
  }));
}

export async function getTopCustomers(
  db: Db,
  orgId: string,
  filters: AnalyticsFilters,
  limit = 10
): Promise<TopCustomer[]> {
  const where = buildWhereConditions(orgId, filters);

  const rows = await db
    .select({
      senderName: schema.incomingTransfers.senderName,
      totalAmount: sql<string>`coalesce(sum(${schema.incomingTransfers.amount}), 0)`,
      paymentCount: count(),
      avgAmount: sql<string>`coalesce(avg(${schema.incomingTransfers.amount}), 0)`,
      lastPayment: max(schema.incomingTransfers.receivedAt),
    })
    .from(schema.incomingTransfers)
    .where(and(where, ne(schema.incomingTransfers.senderName, sql`NULL`)))
    .groupBy(schema.incomingTransfers.senderName)
    .orderBy(desc(sql`sum(${schema.incomingTransfers.amount})`))
    .limit(limit);

  return rows.map((r) => ({
    senderName: r.senderName ?? "Unknown",
    totalAmount: parseFloat(r.totalAmount),
    paymentCount: r.paymentCount,
    avgAmount: Math.round(parseFloat(r.avgAmount) * 100) / 100,
    lastPayment: r.lastPayment?.toISOString() ?? "",
  }));
}

export async function getPaymentDistribution(
  db: Db,
  orgId: string,
  filters: AnalyticsFilters
): Promise<PaymentDistribution> {
  const where = buildWhereConditions(orgId, filters);

  const bucketRows = await db
    .select({
      bucket: sql<string>`
        case
          when ${schema.incomingTransfers.amount}::numeric < 100 then '$0-100'
          when ${schema.incomingTransfers.amount}::numeric < 500 then '$100-500'
          when ${schema.incomingTransfers.amount}::numeric < 1000 then '$500-1K'
          when ${schema.incomingTransfers.amount}::numeric < 5000 then '$1K-5K'
          else '$5K+'
        end
      `.as("bucket"),
      count: count(),
      total: sql<string>`coalesce(sum(${schema.incomingTransfers.amount}), 0)`.as("total"),
    })
    .from(schema.incomingTransfers)
    .where(where)
    .groupBy(sql`bucket`);

  const statusConditions = [eq(schema.incomingTransfers.orgId, orgId)];
  if (filters.clientId && filters.clientId !== "all") {
    statusConditions.push(eq(schema.incomingTransfers.clientId, filters.clientId));
  }
  if (filters.dateRange.startDate) {
    statusConditions.push(gte(schema.incomingTransfers.receivedAt, new Date(filters.dateRange.startDate)));
  }
  if (filters.dateRange.endDate) {
    statusConditions.push(lte(schema.incomingTransfers.receivedAt, new Date(filters.dateRange.endDate)));
  }

  const statusRows = await db
    .select({
      status: schema.incomingTransfers.parseStatus,
      count: count(),
    })
    .from(schema.incomingTransfers)
    .where(and(...statusConditions))
    .groupBy(schema.incomingTransfers.parseStatus);

  const sourceRows = await db
    .select({
      source: schema.incomingTransfers.ingestionSource,
      count: count(),
    })
    .from(schema.incomingTransfers)
    .where(where)
    .groupBy(schema.incomingTransfers.ingestionSource);

  return {
    byAmount: bucketRows.map((r) => ({
      bucket: r.bucket,
      count: r.count,
      total: parseFloat(r.total),
    })),
    byStatus: statusRows.map((r) => ({
      status: r.status,
      count: r.count,
    })),
    bySource: sourceRows.map((r) => ({
      source: r.source,
      count: r.count,
    })),
  };
}

export async function getCustomerInsights(
  db: Db,
  orgId: string,
  filters: AnalyticsFilters
): Promise<CustomerInsights> {
  const where = buildWhereConditions(orgId, filters);

  const senderCounts = await db
    .select({
      senderName: schema.incomingTransfers.senderName,
      paymentCount: count(),
    })
    .from(schema.incomingTransfers)
    .where(where)
    .groupBy(schema.incomingTransfers.senderName);

  const totalCustomers = senderCounts.length;
  const repeatCustomers = senderCounts.filter((s) => s.paymentCount > 1).length;
  const oneTimeCustomers = totalCustomers - repeatCustomers;
  const repeatRate =
    totalCustomers > 0 ? (repeatCustomers / totalCustomers) * 100 : 0;

  const dayOfWeekRows = await db
    .select({
      dow: sql<string>`to_char(${schema.incomingTransfers.receivedAt}, 'Day')`.as("dow"),
      count: count(),
    })
    .from(schema.incomingTransfers)
    .where(where)
    .groupBy(sql`dow`)
    .orderBy(desc(count()))
    .limit(1);

  const busiestDayOfWeek = dayOfWeekRows[0]?.dow?.trim() ?? null;

  let avgDaysBetweenPayments: number | null = null;
  if (repeatCustomers > 0) {
    const [avgRow] = await db
      .select({
        avgDays: sql<string>`
          avg(day_diff)
        `.as("avgDays"),
      })
      .from(
        sql`(
          select extract(epoch from (lead(${schema.incomingTransfers.receivedAt}) over (
            partition by ${schema.incomingTransfers.senderName}
            order by ${schema.incomingTransfers.receivedAt}
          ) - ${schema.incomingTransfers.receivedAt})) / 86400.0 as day_diff
          from ${schema.incomingTransfers}
          where ${where}
            and ${schema.incomingTransfers.senderName} is not null
        ) sub`
      )
      .where(sql`day_diff is not null`);

    avgDaysBetweenPayments = avgRow?.avgDays
      ? Math.round(parseFloat(avgRow.avgDays) * 10) / 10
      : null;
  }

  return {
    totalCustomers,
    repeatCustomers,
    oneTimeCustomers,
    repeatRate: Math.round(repeatRate * 10) / 10,
    avgDaysBetweenPayments,
    busiestDayOfWeek,
  };
}

export async function getFilterOptions(
  db: Db,
  orgId: string
): Promise<FilterOptions> {
  const [dateRow] = await db
    .select({
      earliest: min(schema.incomingTransfers.receivedAt),
      latest: max(schema.incomingTransfers.receivedAt),
    })
    .from(schema.incomingTransfers)
    .where(eq(schema.incomingTransfers.orgId, orgId));

  const senderRows = await db
    .select({ senderName: schema.incomingTransfers.senderName })
    .from(schema.incomingTransfers)
    .where(
      and(
        eq(schema.incomingTransfers.orgId, orgId),
        ne(schema.incomingTransfers.senderName, sql`NULL`)
      )
    )
    .groupBy(schema.incomingTransfers.senderName)
    .orderBy(schema.incomingTransfers.senderName)
    .limit(200);

  const clientRows = await db
    .select({ id: schema.clients.id, name: schema.clients.name })
    .from(schema.clients)
    .where(
      and(eq(schema.clients.orgId, orgId), eq(schema.clients.isActive, true))
    );

  const [amountRow] = await db
    .select({
      min: sql<string>`coalesce(min(${schema.incomingTransfers.amount}), 0)`,
      max: sql<string>`coalesce(max(${schema.incomingTransfers.amount}), 0)`,
    })
    .from(schema.incomingTransfers)
    .where(
      and(
        eq(schema.incomingTransfers.orgId, orgId),
        eq(schema.incomingTransfers.parseStatus, "ok")
      )
    );

  const statusRows = await db
    .select({ status: schema.incomingTransfers.parseStatus })
    .from(schema.incomingTransfers)
    .where(eq(schema.incomingTransfers.orgId, orgId))
    .groupBy(schema.incomingTransfers.parseStatus);

  return {
    dateRange: {
      earliest: dateRow?.earliest?.toISOString() ?? null,
      latest: dateRow?.latest?.toISOString() ?? null,
    },
    senders: senderRows
      .map((r) => r.senderName)
      .filter((n): n is string => n !== null),
    clients: clientRows,
    amountRange: {
      min: parseFloat(amountRow?.min ?? "0"),
      max: parseFloat(amountRow?.max ?? "0"),
    },
    statuses: statusRows.map((r) => r.status),
  };
}

const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

export async function getAdvancedInsights(
  db: Db,
  orgId: string,
  filters: AnalyticsFilters
): Promise<AdvancedInsights> {
  const where = buildWhereConditions(orgId, filters);

  const largestRows = await db
    .select({
      id: schema.incomingTransfers.id,
      senderName: schema.incomingTransfers.senderName,
      amount: schema.incomingTransfers.amount,
      referenceNumber: schema.incomingTransfers.referenceNumber,
      receivedAt: schema.incomingTransfers.receivedAt,
    })
    .from(schema.incomingTransfers)
    .where(where)
    .orderBy(desc(schema.incomingTransfers.amount))
    .limit(5);

  const largestTransfers: LargestTransfer[] = largestRows.map((r) => ({
    id: r.id,
    senderName: r.senderName ?? "Unknown",
    amount: parseFloat(r.amount),
    referenceNumber: r.referenceNumber,
    receivedAt: r.receivedAt.toISOString(),
  }));

  const dormantCutoff = new Date();
  dormantCutoff.setDate(dormantCutoff.getDate() - 90);

  const payerHistory = await db
    .select({
      senderName: schema.incomingTransfers.senderName,
      lastPayment: max(schema.incomingTransfers.receivedAt),
      totalAmount: sql<string>`coalesce(sum(${schema.incomingTransfers.amount}), 0)`,
    })
    .from(schema.incomingTransfers)
    .where(
      and(
        eq(schema.incomingTransfers.orgId, orgId),
        eq(schema.incomingTransfers.parseStatus, "ok"),
        ne(schema.incomingTransfers.senderName, sql`NULL`)
      )
    )
    .groupBy(schema.incomingTransfers.senderName);

  const dormantPayers: DormantPayer[] = payerHistory
    .filter((p) => p.lastPayment && p.lastPayment < dormantCutoff)
    .map((p) => {
      const days = Math.floor(
        (Date.now() - p.lastPayment!.getTime()) / (1000 * 60 * 60 * 24)
      );
      return {
        senderName: p.senderName ?? "Unknown",
        lastPayment: p.lastPayment!.toISOString(),
        totalAmount: parseFloat(p.totalAmount),
        daysSinceLastPayment: days,
      };
    })
    .sort((a, b) => b.daysSinceLastPayment - a.daysSinceLastPayment)
    .slice(0, 5);

  const dupRows = await db
    .select({
      referenceNumber: schema.incomingTransfers.referenceNumber,
      count: count(),
      total: sql<string>`coalesce(sum(${schema.incomingTransfers.amount}), 0)`,
    })
    .from(schema.incomingTransfers)
    .where(
      and(
        eq(schema.incomingTransfers.orgId, orgId),
        ne(schema.incomingTransfers.referenceNumber, sql`NULL`)
      )
    )
    .groupBy(schema.incomingTransfers.referenceNumber)
    .having(sql`count(*) > 1`);

  const duplicateReferences: DuplicateReference[] = dupRows
    .filter((r) => r.referenceNumber)
    .map((r) => ({
      referenceNumber: r.referenceNumber!,
      count: r.count,
      totalAmount: parseFloat(r.total),
    }))
    .slice(0, 5);

  const parseTrendRows = await db
    .select({
      status: schema.incomingTransfers.parseStatus,
      count: count(),
    })
    .from(schema.incomingTransfers)
    .where(eq(schema.incomingTransfers.orgId, orgId))
    .groupBy(schema.incomingTransfers.parseStatus);

  const parseTrend: ParseTrend[] = parseTrendRows.map((r) => ({
    status: r.status,
    count: r.count,
  }));

  const flaggedCount =
    parseTrend.find((p) => p.status === "flagged")?.count ?? 0;
  const failedCount =
    parseTrend.find((p) => p.status === "failed")?.count ?? 0;

  const dowRows = await db
    .select({
      dow: sql<number>`extract(dow from ${schema.incomingTransfers.receivedAt})`.as(
        "dow"
      ),
      count: count(),
      total: sql<string>`coalesce(sum(${schema.incomingTransfers.amount}), 0)`.as(
        "total"
      ),
    })
    .from(schema.incomingTransfers)
    .where(where)
    .groupBy(sql`dow`)
    .orderBy(sql`dow`);

  const dayOfWeekPattern: DayOfWeekPattern[] = dowRows.map((r) => ({
    day: DAY_NAMES[r.dow as number] ?? "Unknown",
    count: r.count,
    total: parseFloat(r.total as string),
  }));

  const narrativeInsights: string[] = [];
  if (largestTransfers[0]) {
    narrativeInsights.push(
      `Largest payment: $${largestTransfers[0].amount.toLocaleString("en-CA", { minimumFractionDigits: 2 })} from ${largestTransfers[0].senderName}`
    );
  }
  if (dormantPayers.length > 0) {
    narrativeInsights.push(
      `${dormantPayers.length} payer(s) inactive for 90+ days`
    );
  }
  if (duplicateReferences.length > 0) {
    narrativeInsights.push(
      `${duplicateReferences.length} duplicate reference number(s) detected — review for data quality`
    );
  }
  if (flaggedCount > 0) {
    narrativeInsights.push(
      `${flaggedCount} email(s) failed SPF/DKIM — possible spoof attempts`
    );
  }

  return {
    largestTransfers,
    dormantPayers,
    duplicateReferences,
    parseTrend,
    dayOfWeekPattern,
    flaggedCount,
    failedCount,
    narrativeInsights,
  };
}
