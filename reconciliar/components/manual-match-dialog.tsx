"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

export interface ManualMatchTransfer {
  id: string;
  senderName: string | null;
  amount: string;
  referenceNumber: string | null;
  receivedAt: string;
}

export interface ManualMatchInvoice {
  id: string;
  customerName: string | null;
  amountDue: string;
  qboDocNumber: string | null;
}

export function ManualMatchDialog({
  clientId,
  transfers,
  openInvoices,
}: {
  clientId: string;
  transfers: ManualMatchTransfer[];
  openInvoices: ManualMatchInvoice[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [transferId, setTransferId] = useState("");
  const [selectedInvoices, setSelectedInvoices] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function toggleInvoice(id: string) {
    setSelectedInvoices((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/match-proposals/manual", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clientId, transferId, invoiceIds: selectedInvoices }),
      });

      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setError(data.error ?? "Failed to create manual match");
        return;
      }

      setOpen(false);
      setTransferId("");
      setSelectedInvoices([]);
      router.refresh();
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  }

  const selectedTotal = selectedInvoices.reduce((sum, id) => {
    const inv = openInvoices.find((i) => i.id === id);
    return sum + (inv ? parseFloat(inv.amountDue) : 0);
  }, 0);

  const selectedTransfer = transfers.find((t) => t.id === transferId);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">Manual Match</Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Manual Match</DialogTitle>
            <DialogDescription>
              Select a transfer and one or more open invoices to link manually.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="transfer">Transfer</Label>
              <select
                id="transfer"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={transferId}
                onChange={(e) => setTransferId(e.target.value)}
                required
              >
                <option value="">Select transfer…</option>
                {transfers.map((t) => (
                  <option key={t.id} value={t.id}>
                    ${t.amount} — {t.senderName ?? "Unknown"} (
                    {new Date(t.receivedAt).toLocaleDateString("en-CA")})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-2">
              <Label>Open invoices</Label>
              <div className="max-h-48 overflow-y-auto rounded-md border divide-y">
                {openInvoices.length === 0 ? (
                  <p className="p-3 text-sm text-muted-foreground">
                    No open invoices cached. Connect QBO and sync first.
                  </p>
                ) : (
                  openInvoices.map((inv) => (
                    <label
                      key={inv.id}
                      className="flex items-center gap-3 p-3 cursor-pointer hover:bg-muted/50"
                    >
                      <input
                        type="checkbox"
                        checked={selectedInvoices.includes(inv.id)}
                        onChange={() => toggleInvoice(inv.id)}
                        className="h-4 w-4"
                      />
                      <span className="text-sm flex-1">
                        {inv.qboDocNumber && (
                          <span className="text-muted-foreground mr-1">
                            #{inv.qboDocNumber}
                          </span>
                        )}
                        {inv.customerName ?? "Unknown"} — ${inv.amountDue}
                      </span>
                    </label>
                  ))
                )}
              </div>
            </div>

            {selectedTransfer && selectedInvoices.length > 0 && (
              <p className="text-sm text-muted-foreground">
                Transfer: ${selectedTransfer.amount} · Selected invoices: $
                {selectedTotal.toFixed(2)}
                {Math.abs(
                  parseFloat(selectedTransfer.amount) - selectedTotal
                ) > 0.01 && (
                  <span className="text-amber-600 ml-1">(amounts differ)</span>
                )}
              </p>
            )}

            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={
                loading || !transferId || selectedInvoices.length === 0
              }
            >
              {loading ? "Saving…" : "Create Match"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
