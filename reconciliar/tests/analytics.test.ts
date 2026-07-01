/**
 * @vitest-environment jsdom
 */
import { describe, it, expect } from "vitest";
import { parseAnalyticsFilters } from "@/lib/analytics/parseFilters";
import { exportToCSV, type ExportableTransfer } from "@/lib/analytics/export";

describe("parseAnalyticsFilters", () => {
  it("returns default values when no params provided", () => {
    const result = parseAnalyticsFilters({});
    expect(result.status).toBe("ok");
    expect(result.clientId).toBeNull();
    expect(result.dateRange.startDate).toBeNull();
    expect(result.dateRange.endDate).toBeNull();
    expect(result.minAmount).toBeNull();
    expect(result.maxAmount).toBeNull();
    expect(result.senderName).toBeNull();
  });

  it("parses all filter params correctly", () => {
    const result = parseAnalyticsFilters({
      clientId: "abc-123",
      startDate: "2025-01-01",
      endDate: "2025-01-31",
      minAmount: "100",
      maxAmount: "5000",
      senderName: "John Smith",
      status: "flagged",
    });

    expect(result.clientId).toBe("abc-123");
    expect(result.dateRange.startDate).toBe("2025-01-01");
    expect(result.dateRange.endDate).toBe("2025-01-31");
    expect(result.minAmount).toBe("100");
    expect(result.maxAmount).toBe("5000");
    expect(result.senderName).toBe("John Smith");
    expect(result.status).toBe("flagged");
  });

  it("handles array values (takes first)", () => {
    const result = parseAnalyticsFilters({
      clientId: ["first", "second"],
    });
    expect(result.clientId).toBe("first");
  });
});

describe("exportToCSV", () => {
  it("generates valid CSV content", () => {
    const data: ExportableTransfer[] = [
      {
        date: "2025-03-15",
        senderName: "John Smith",
        amount: "500.00",
        referenceNumber: "C1AqP4aZ5EWU",
        status: "ok",
        source: "gmail",
      },
      {
        date: "2025-03-16",
        senderName: 'Jane "Test" Doe',
        amount: "1250.00",
        referenceNumber: "",
        status: "ok",
        source: "postmark",
      },
    ];

    let capturedHref = "";
    let capturedDownload = "";
    const mockLink: Record<string, unknown> = {
      href: "",
      download: "",
      click: () => {
        capturedHref = mockLink.href as string;
        capturedDownload = mockLink.download as string;
      },
    };

    const originalCreateElement = document.createElement.bind(document);
    const originalAppendChild = document.body.appendChild.bind(document.body);
    const originalRemoveChild = document.body.removeChild.bind(document.body);
    const originalCreateObjectURL = URL.createObjectURL;
    const originalRevokeObjectURL = URL.revokeObjectURL;

    document.createElement = ((tag: string) => {
      if (tag === "a") return mockLink as unknown as HTMLElement;
      return originalCreateElement(tag);
    }) as typeof document.createElement;

    document.body.appendChild = ((_el: Node) => _el) as typeof document.body.appendChild;
    document.body.removeChild = ((_el: Node) => _el) as typeof document.body.removeChild;

    URL.createObjectURL = (blob: Blob) => {
      expect(blob.type).toContain("text/csv");
      return "blob:test";
    };
    URL.revokeObjectURL = () => {};

    exportToCSV(data, "test-export");

    expect(capturedDownload).toBe("test-export.csv");
    expect(capturedHref).toBe("blob:test");

    // Restore
    document.createElement = originalCreateElement;
    document.body.appendChild = originalAppendChild;
    document.body.removeChild = originalRemoveChild;
    URL.createObjectURL = originalCreateObjectURL;
    URL.revokeObjectURL = originalRevokeObjectURL;
  });
});
