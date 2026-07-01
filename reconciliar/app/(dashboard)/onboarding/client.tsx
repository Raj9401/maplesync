"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CheckCircle2, Mail, Shield } from "lucide-react";

interface Props {
  workspace: { id: string; name: string } | null;
  gmailConnected: boolean;
}

export function OnboardingClient({ workspace, gmailConnected }: Props) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdWorkspace, setCreatedWorkspace] = useState(workspace);

  const step = !createdWorkspace ? 1 : gmailConnected ? 3 : 2;

  async function handleCreateWorkspace(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });

      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setError(data.error ?? "Failed to create workspace");
        return;
      }

      const data = (await res.json()) as {
        client: { id: string; name: string };
      };
      setCreatedWorkspace({ id: data.client.id, name: data.client.name });
      router.refresh();
    } catch {
      setError("Network error — please try again");
    } finally {
      setLoading(false);
    }
  }

  const gmailConnectUrl = createdWorkspace
    ? `/api/auth/gmail?clientId=${createdWorkspace.id}`
    : "#";

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <div className="text-center">
        <h1 className="text-h2 font-semibold tracking-tight text-mercury-ink">
          Welcome to MapleSync
        </h1>
        <p className="mt-3 text-body text-mercury-muted">
          Set up your Interac e-Transfer analytics in two quick steps
        </p>
      </div>

      <div className="flex items-center justify-center gap-4 text-sm">
        <StepIndicator n={1} label="Workspace" active={step >= 1} done={step > 1} />
        <div className="h-px w-8 bg-border" />
        <StepIndicator n={2} label="Connect Gmail" active={step >= 2} done={step > 2} />
        <div className="h-px w-8 bg-border" />
        <StepIndicator n={3} label="Analytics" active={step >= 3} done={false} />
      </div>

      {!createdWorkspace ? (
        <Card>
          <CardHeader>
            <CardTitle>Create your workspace</CardTitle>
            <CardDescription>
              Name the business or inbox you want to track Interac payments for
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateWorkspace} className="space-y-4">
              <div className="grid gap-2">
                <Label htmlFor="workspaceName">Workspace name</Label>
                <Input
                  id="workspaceName"
                  placeholder="e.g. My Business"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  minLength={2}
                  autoFocus
                />
              </div>
              {error && <p className="text-sm text-destructive">{error}</p>}
              <Button type="submit" disabled={loading || name.trim().length < 2}>
                {loading ? "Creating…" : "Continue"}
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mail className="h-5 w-5" />
              Connect Gmail
            </CardTitle>
            <CardDescription>
              MapleSync needs read-only access to find Interac e-Transfer
              notification emails in{" "}
              <span className="font-medium">{createdWorkspace.name}</span>
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="rounded-card border border-mercury-line bg-mercury-fog/50 p-5 space-y-3">
              <div className="flex items-start gap-3">
                <Shield className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                <div className="text-sm">
                  <p className="font-medium">Read-only & secure</p>
                  <p className="text-muted-foreground mt-1">
                    We only read emails from{" "}
                    <code className="text-xs">notify@payments.interac.ca</code>.
                    MapleSync cannot send, delete, or modify your emails.
                  </p>
                </div>
              </div>
              <ul className="text-sm text-muted-foreground space-y-1 ml-8 list-disc">
                <li>OAuth scoped to Gmail read-only</li>
                <li>SPF/DKIM verification on every email</li>
                <li>Raw email bodies are never stored</li>
              </ul>
            </div>

            {gmailConnected ? (
              <div className="flex flex-col items-center gap-4 py-4">
                <CheckCircle2 className="h-12 w-12 text-green-600" />
                <p className="text-center text-muted-foreground">
                  Gmail connected. Your Interac transfers are syncing in the
                  background.
                </p>
                <Link href="/dashboard/analytics?success=gmail_connected&syncing=1">
                  <Button size="lg">Open Analytics Dashboard</Button>
                </Link>
              </div>
            ) : (
              <Link href={gmailConnectUrl}>
                <Button size="lg" className="w-full">
                  Connect Gmail — Read Only
                </Button>
              </Link>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function StepIndicator({
  n,
  label,
  active,
  done,
}: {
  n: number;
  label: string;
  active: boolean;
  done: boolean;
}) {
  return (
    <div className="flex flex-col items-center gap-1">
      <div
        className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-medium ${
          done
            ? "bg-primary text-primary-foreground"
            : active
              ? "border-2 border-primary text-primary"
              : "border border-muted-foreground/30 text-muted-foreground"
        }`}
      >
        {done ? <CheckCircle2 className="h-4 w-4" /> : n}
      </div>
      <span
        className={`text-xs ${active ? "text-foreground" : "text-muted-foreground"}`}
      >
        {label}
      </span>
    </div>
  );
}
