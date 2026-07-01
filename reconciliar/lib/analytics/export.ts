export interface ExportableTransfer {
  date: string;
  senderName: string;
  amount: string;
  referenceNumber: string;
  status: string;
  source: string;
}

export function exportToCSV(
  data: ExportableTransfer[],
  filename: string
): void {
  const headers = ["Date", "Sender", "Amount", "Reference", "Status", "Source"];
  const rows = data.map((r) => [
    r.date,
    `"${(r.senderName || "Unknown").replace(/"/g, '""')}"`,
    r.amount,
    r.referenceNumber || "",
    r.status,
    r.source,
  ]);

  const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
