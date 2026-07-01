export interface DateRange {
  startDate: string | null;
  endDate: string | null;
}

export interface AnalyticsFilters {
  clientId?: string | null;
  dateRange: DateRange;
  minAmount?: string | null;
  maxAmount?: string | null;
  senderName?: string | null;
  status?: string | null;
}

export interface RevenueMetrics {
  totalRevenue: number;
  avgPayment: number;
  paymentCount: number;
  growthPercent: number | null;
  previousPeriodRevenue: number;
}

export interface TimeSeriesPoint {
  date: string;
  amount: number;
  count: number;
}

export interface TopCustomer {
  senderName: string;
  totalAmount: number;
  paymentCount: number;
  avgAmount: number;
  lastPayment: string;
}

export interface PaymentDistribution {
  byAmount: Array<{ bucket: string; count: number; total: number }>;
  byStatus: Array<{ status: string; count: number }>;
  bySource: Array<{ source: string; count: number }>;
}

export interface CustomerInsights {
  totalCustomers: number;
  repeatCustomers: number;
  oneTimeCustomers: number;
  repeatRate: number;
  avgDaysBetweenPayments: number | null;
  busiestDayOfWeek: string | null;
}

export interface FilterOptions {
  dateRange: { earliest: string | null; latest: string | null };
  senders: string[];
  clients: Array<{ id: string; name: string }>;
  amountRange: { min: number; max: number };
  statuses: string[];
}

export interface LargestTransfer {
  id: string;
  senderName: string;
  amount: number;
  referenceNumber: string | null;
  receivedAt: string;
}

export interface DormantPayer {
  senderName: string;
  lastPayment: string;
  totalAmount: number;
  daysSinceLastPayment: number;
}

export interface DuplicateReference {
  referenceNumber: string;
  count: number;
  totalAmount: number;
}

export interface ParseTrend {
  status: string;
  count: number;
}

export interface DayOfWeekPattern {
  day: string;
  count: number;
  total: number;
}

export interface AdvancedInsights {
  largestTransfers: LargestTransfer[];
  dormantPayers: DormantPayer[];
  duplicateReferences: DuplicateReference[];
  parseTrend: ParseTrend[];
  dayOfWeekPattern: DayOfWeekPattern[];
  flaggedCount: number;
  failedCount: number;
  narrativeInsights: string[];
}
