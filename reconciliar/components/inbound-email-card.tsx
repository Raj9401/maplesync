"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface Props {
  inboundAddress: string;
  hasGmail: boolean;
}

export function InboundEmailCard({ inboundAddress, hasGmail }: Props) {
  const [copied, setCopied] = useState(false);

  async function copyAddress() {
    await navigator.clipboard.writeText(inboundAddress);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardDescription>Email forwarding (no Gmail OAuth)</CardDescription>
        <CardTitle className="text-lg">Postmark inbound address</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Forward Interac deposit emails from{" "}
          <span className="font-mono text-xs">notify@payments.interac.ca</span>{" "}
          to this address. MapleSync will parse them the same way as Gmail OAuth.
          {hasGmail && (
            <span className="block mt-1">
              Gmail is already connected — forwarding is optional as a backup.
            </span>
          )}
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <code className="flex-1 min-w-0 truncate rounded-md border bg-muted px-3 py-2 text-sm">
            {inboundAddress}
          </code>
          <Button type="button" variant="outline" size="sm" onClick={copyAddress}>
            {copied ? "Copied" : "Copy"}
          </Button>
        </div>

        <div className="rounded-md border bg-muted/40 px-3 py-3 text-sm space-y-2">
          <p className="font-medium">Gmail filter setup</p>
          <ol className="list-decimal list-inside text-muted-foreground space-y-1 text-xs">
            <li>Gmail → Settings → Filters → Create filter</li>
            <li>From: <span className="font-mono">notify@payments.interac.ca</span></li>
            <li>Action: Forward to the address above</li>
            <li>Confirm the forwarding address in Gmail when prompted</li>
          </ol>
        </div>
      </CardContent>
    </Card>
  );
}
