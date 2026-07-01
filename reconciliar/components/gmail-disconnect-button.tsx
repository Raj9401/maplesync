"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

interface Props {
  connectionId: string;
}

export function GmailDisconnectButton({ connectionId }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleDisconnect() {
    if (
      !confirm(
        "Disconnect Gmail? MapleSync will stop syncing Interac emails from this inbox."
      )
    ) {
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/email-connections", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ connectionId }),
      });

      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        alert(data.error ?? "Failed to disconnect Gmail");
        return;
      }

      router.refresh();
    } catch {
      alert("Network error — please try again");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button
      size="sm"
      variant="outline"
      onClick={handleDisconnect}
      disabled={loading}
      className="text-destructive hover:text-destructive"
    >
      {loading ? "Disconnecting…" : "Disconnect Gmail"}
    </Button>
  );
}
