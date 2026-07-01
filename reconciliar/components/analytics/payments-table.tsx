"use client";

import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Download, ArrowUpDown, Search, ChevronLeft, ChevronRight } from "lucide-react";
import { exportToCSV, type ExportableTransfer } from "@/lib/analytics/export";

export interface TransferRow {
  id: string;
  senderName: string | null;
  amount: string;
  referenceNumber: string | null;
  receivedAt: string;
  parseStatus: string;
  ingestionSource: string;
}

type SortField = "receivedAt" | "amount" | "senderName";
type SortDir = "asc" | "desc";

const PAGE_SIZE = 15;

const STATUS_STYLES: Record<string, { bg: string; text: string; dot: string }> = {
  ok: { bg: "bg-emerald-50", text: "text-emerald-700", dot: "bg-emerald-500" },
  flagged: { bg: "bg-red-50", text: "text-red-700", dot: "bg-red-500" },
  failed: { bg: "bg-amber-50", text: "text-amber-700", dot: "bg-amber-500" },
  pending: { bg: "bg-gray-50", text: "text-gray-600", dot: "bg-gray-400" },
};

const DEFAULT_STATUS_STYLE = { bg: "bg-gray-50", text: "text-gray-600", dot: "bg-gray-400" };

export function PaymentsTable({ data }: { data: TransferRow[] }) {
  const [search, setSearch] = useState("");
  const [sortField, setSortField] = useState<SortField>("receivedAt");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => {
    if (!search) return data;
    const q = search.toLowerCase();
    return data.filter(
      (t) =>
        (t.senderName ?? "").toLowerCase().includes(q) ||
        (t.referenceNumber ?? "").toLowerCase().includes(q) ||
        t.amount.includes(q)
    );
  }, [data, search]);

  const sorted = useMemo(() => {
    return [...filtered].sort((a, b) => {
      let cmp = 0;
      if (sortField === "receivedAt") {
        cmp = new Date(a.receivedAt).getTime() - new Date(b.receivedAt).getTime();
      } else if (sortField === "amount") {
        cmp = parseFloat(a.amount) - parseFloat(b.amount);
      } else {
        cmp = (a.senderName ?? "").localeCompare(b.senderName ?? "");
      }
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [filtered, sortField, sortDir]);

  const paged = sorted.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const totalPages = Math.ceil(sorted.length / PAGE_SIZE);

  function toggleSort(field: SortField) {
    if (sortField === field) {
      setSortDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDir("desc");
    }
    setPage(0);
  }

  function handleExport() {
    const exportData: ExportableTransfer[] = sorted.map((t) => ({
      date: new Date(t.receivedAt).toLocaleDateString("en-CA"),
      senderName: t.senderName || "Unknown",
      amount: t.amount,
      referenceNumber: t.referenceNumber || "",
      status: t.parseStatus,
      source: t.ingestionSource,
    }));
    exportToCSV(exportData, `maplesync-payments-${new Date().toISOString().slice(0, 10)}`);
  }

  const SortButton = ({ field, children }: { field: SortField; children: React.ReactNode }) => (
    <button
      onClick={() => toggleSort(field)}
      className={`flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide transition-colors ${
        sortField === field ? "text-brand" : "text-muted-foreground hover:text-foreground"
      }`}
    >
      {children}
      <ArrowUpDown className="h-3 w-3" />
    </button>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search transactions..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            className="pl-10 h-10 rounded-xl border-border bg-muted/30 focus:bg-background"
          />
        </div>
        <Button 
          size="sm" 
          variant="outline" 
          onClick={handleExport}
          className="h-10 rounded-xl gap-2"
        >
          <Download className="h-4 w-4" />
          Export
        </Button>
      </div>

      <div className="overflow-hidden rounded-xl border border-border">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="px-4 py-3 text-left">
                  <SortButton field="receivedAt">Date</SortButton>
                </th>
                <th className="px-4 py-3 text-left">
                  <SortButton field="senderName">Sender</SortButton>
                </th>
                <th className="px-4 py-3 text-right">
                  <SortButton field="amount">Amount</SortButton>
                </th>
                <th className="hidden px-4 py-3 text-left sm:table-cell">
                  <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Reference
                  </span>
                </th>
                <th className="px-4 py-3 text-left">
                  <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Status
                  </span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-16 text-center">
                    <div className="mx-auto w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-3">
                      <Search className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <p className="text-sm font-medium text-muted-foreground">No transactions found</p>
                    <p className="text-xs text-muted-foreground mt-1">Try adjusting your search or filters</p>
                  </td>
                </tr>
              ) : (
                paged.map((t) => {
                  const statusStyle = STATUS_STYLES[t.parseStatus] ?? DEFAULT_STATUS_STYLE;
                  return (
                    <tr 
                      key={t.id} 
                      className="group transition-colors hover:bg-muted/30"
                    >
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className="text-sm text-muted-foreground">
                          {new Date(t.receivedAt).toLocaleDateString("en-CA", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 max-w-[180px]">
                        <p className="truncate text-sm font-medium">
                          {t.senderName || "Unknown"}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <span className="text-sm font-semibold tabular-nums text-foreground">
                          ${parseFloat(t.amount).toLocaleString("en-CA", { minimumFractionDigits: 2 })}
                        </span>
                      </td>
                      <td className="hidden px-4 py-3.5 sm:table-cell">
                        <span className="font-mono text-xs text-muted-foreground">
                          {t.referenceNumber || "—"}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${statusStyle.bg} ${statusStyle.text}`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${statusStyle.dot}`} />
                          {t.parseStatus}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Showing <span className="font-medium text-foreground">{page * PAGE_SIZE + 1}</span> to{" "}
            <span className="font-medium text-foreground">{Math.min((page + 1) * PAGE_SIZE, sorted.length)}</span> of{" "}
            <span className="font-medium text-foreground">{sorted.length}</span> results
          </p>
          <div className="flex items-center gap-1">
            <Button
              size="sm"
              variant="outline"
              disabled={page === 0}
              onClick={() => setPage(page - 1)}
              className="h-8 w-8 p-0 rounded-lg"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            {Array.from({ length: Math.min(5, totalPages) }).map((_, i) => {
              const pageNum = page < 3 ? i : page - 2 + i;
              if (pageNum >= totalPages) return null;
              return (
                <Button
                  key={pageNum}
                  size="sm"
                  variant={page === pageNum ? "default" : "outline"}
                  onClick={() => setPage(pageNum)}
                  className={`h-8 w-8 p-0 rounded-lg ${page === pageNum ? "bg-brand hover:bg-brand/90" : ""}`}
                >
                  {pageNum + 1}
                </Button>
              );
            })}
            <Button
              size="sm"
              variant="outline"
              disabled={page >= totalPages - 1}
              onClick={() => setPage(page + 1)}
              className="h-8 w-8 p-0 rounded-lg"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
