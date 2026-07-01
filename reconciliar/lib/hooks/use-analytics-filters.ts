"use client";

import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { useCallback } from "react";

export interface FilterState {
  startDate: string;
  endDate: string;
  clientId: string;
  minAmount: string;
  maxAmount: string;
  senderName: string;
  status: string;
  granularity: string;
}

function getDefaultStartDate(): string {
  const d = new Date();
  d.setDate(d.getDate() - 30);
  return d.toISOString().split("T")[0]!;
}

function getDefaultEndDate(): string {
  return new Date().toISOString().split("T")[0]!;
}

export function useAnalyticsFilters() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const filters: FilterState = {
    startDate: searchParams.get("startDate") || getDefaultStartDate(),
    endDate: searchParams.get("endDate") || getDefaultEndDate(),
    clientId: searchParams.get("clientId") || "all",
    minAmount: searchParams.get("minAmount") || "",
    maxAmount: searchParams.get("maxAmount") || "",
    senderName: searchParams.get("senderName") || "",
    status: searchParams.get("status") || "ok",
    granularity: searchParams.get("granularity") || "day",
  };

  const updateFilters = useCallback(
    (updates: Partial<FilterState>) => {
      const params = new URLSearchParams(searchParams.toString());
      Object.entries(updates).forEach(([key, value]) => {
        if (value && value !== "all" && value !== "") {
          params.set(key, value);
        } else {
          params.delete(key);
        }
      });
      router.push(`${pathname}?${params.toString()}`);
    },
    [searchParams, router, pathname]
  );

  const resetFilters = useCallback(() => {
    router.push(pathname);
  }, [router, pathname]);

  const queryString = new URLSearchParams(
    Object.entries(filters).filter(
      ([, v]) => v && v !== "all" && v !== ""
    )
  ).toString();

  return { filters, updateFilters, resetFilters, queryString };
}
