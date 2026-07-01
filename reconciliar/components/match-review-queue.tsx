"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ConfidenceBadge } from "@/components/confidence-badge";
import {
  ManualMatchDialog,
  type ManualMatchInvoice,
  type ManualMatchTransfer,
} from "@/components/manual-match-dialog";
import type { ConfidenceLevel, MatchType } from "@/lib/matching/matchEngine";

interface ProposalTransfer {
  id: string;
  senderName: string | null;
  amount: string;
  referenceNumber: string | null;
  receivedAt: Date | string;
}

interface ProposalInvoice {
  id: string;
  customerName: string | null;
  amountDue: string;
  qboDocNumber: string | null;
}

export interface EnrichedProposal {
  id: string;
  confidenceScore: number;
  matchType?: MatchType;
  matchReason: {
    summary: string;
    confidenceLevel: ConfidenceLevel;
    matchType: MatchType;
  };
  transfers: ProposalTransfer[];
  matchedInvoices: ProposalInvoice[];
}

export function MatchReviewQueue({
  clientId,
  proposals,
  unmatchedTransfers,
  openInvoices,
}: {
  clientId: string;
  proposals: EnrichedProposal[];
  unmatchedTransfers: ManualMatchTransfer[];
  openInvoices: ManualMatchInvoice[];
}) {
  const router = useRouter();
  const [running, setRunning] = useState(false);
  const [actingId, setActingId] = useState<string | null>(null);

  async function runMatching() {
    setRunning(true);
    try {
      await fetch("/api/match-proposals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clientId }),
      });
      router.refresh();
    } finally {
      setRunning(false);
    }
  }

  async function handleAction(proposalId: string, action: "accept" | "reject") {
    setActingId(proposalId);
    try {
      await fetch(`/api/match-proposals/${proposalId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      router.refresh();
    } finally {
      setActingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={runMatching} disabled={running}>
          {running ? "Running matcher…" : "Run Matching"}
        </Button>
        <ManualMatchDialog
          clientId={clientId}
          transfers={unmatchedTransfers}
          openInvoices={openInvoices}
        />
      </div>

      {proposals.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-lg font-medium text-muted-foreground">
              No pending match proposals
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Click &quot;Run Matching&quot; after transfers and invoices are
              synced, or use Manual Match.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {proposals.map((proposal) => {
            const level = proposal.matchReason.confidenceLevel;
            const transfer = proposal.transfers[0];
            const isCombined = proposal.matchReason.matchType === "combined";

            return (
              <Card key={proposal.id}>
                <CardHeader className="pb-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <CardTitle className="text-lg">
                        {transfer
                          ? `$${parseFloat(transfer.amount).toFixed(2)} from ${transfer.senderName ?? "Unknown"}`
                          : "Match proposal"}
                      </CardTitle>
                      <CardDescription className="mt-1">
                        {proposal.matchReason.summary}
                      </CardDescription>
                    </div>
                    <ConfidenceBadge
                      level={level}
                      score={proposal.confidenceScore}
                    />
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {isCombined && (
                    <Badge variant="outline">Combined payment</Badge>
                  )}

                  <div>
                    <p className="text-xs font-medium text-muted-foreground uppercase mb-2">
                      Invoice breakdown
                    </p>
                    <ul className="divide-y rounded-md border">
                      {proposal.matchedInvoices.map((inv) => (
                        <li
                          key={inv.id}
                          className="flex justify-between px-3 py-2 text-sm"
                        >
                          <span>
                            {inv.qboDocNumber && `#${inv.qboDocNumber} · `}
                            {inv.customerName ?? "Unknown customer"}
                          </span>
                          <span className="font-medium">${inv.amountDue}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {level === "high" ? (
                      <Button
                        size="sm"
                        disabled={actingId === proposal.id}
                        onClick={() => handleAction(proposal.id, "accept")}
                      >
                        {actingId === proposal.id
                          ? "Confirming…"
                          : "Confirm Match"}
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={actingId === proposal.id}
                        onClick={() => handleAction(proposal.id, "accept")}
                      >
                        {actingId === proposal.id
                          ? "Accepting…"
                          : "Accept Match"}
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={actingId === proposal.id}
                      onClick={() => handleAction(proposal.id, "reject")}
                    >
                      Reject
                    </Button>
                  </div>
                  {level === "high" && (
                    <p className="text-xs text-muted-foreground">
                      QBO payment posting will be applied in Phase 7 after
                      confirmation.
                    </p>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
