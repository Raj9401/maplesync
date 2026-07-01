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
    <div className="mx-auto max-w-3xl space-y-12 animate-float-in">
      <div className="text-center">
        <span className="text-xs font-medium uppercase tracking-[0.22em] text-foreground/50">
          § Onboarding · Two-step setup
        </span>
        <h1 className="mt-4 font-serif-display text-h2 font-light tracking-tight">
          Welcome to <span className="italic text-accent">MapleSync.</span>
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-body text-foreground/70">
          Set up your Interac e-Transfer analytics in two quick steps — no
          credit card, no spreadsheets.
        </p>
      </div>

      <div className="flex items-center justify-center gap-4 text-sm">
        <StepIndicator n={1} label="Workspace" active={step >= 1} done={step > 1} />
        <div className="h-px w-12 bg-border" />
        <StepIndicator n={2} label="Connect Gmail" active={step >= 2} done={step > 2} />
        <div className="h-px w-12 bg-border" />
        <StepIndicator n={3} label="Analytics" active={step >= 3} done={false} />
      </div>

      {!createdWorkspace ? (
        <Card className="border-border/70 shadow-editorial">
          <CardHeader>
            <CardTitle className="font-serif-display text-2xl font-medium tracking-tight">
              Create your workspace
            </CardTitle>
            <CardDescription>
              Name the business or inbox you want to track Interac payments for
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateWorkspace} className="space-y-5">
              <div className="grid gap-2">
                <Label htmlFor="workspaceName" className="text-xs uppercase tracking-[0.18em] text-foreground/60">
                  Workspace name
                </Label>
                <Input
                  id="workspaceName"
                  data-testid="onboarding-workspace-name-input"
                  placeholder="e.g. My Business"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  minLength={2}
                  autoFocus
                  className="h-12 rounded-full px-5"
                />
              </div>
              {error && <p className="text-sm text-destructive">{error}</p>}
              <Button
                type="submit"
                data-testid="onboarding-create-workspace-btn"
                disabled={loading || name.trim().length < 2}
                className="group h-12 rounded-full bg-foreground pl-6 pr-2 text-background hover:bg-foreground/90"
              >
                {loading ? "Creating…" : "Continue"}
                <span className="ml-3 flex h-8 w-8 items-center justify-center rounded-full bg-accent text-accent-foreground transition-transform group-hover:translate-x-0.5">
                  →
                </span>
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-border/70 shadow-editorial">
          <CardHeader>
            <CardTitle className="flex items-center gap-3 font-serif-display text-2xl font-medium tracking-tight">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-foreground text-background">
                <Mail className="h-4 w-4 text-accent" />
              </span>
              Connect Gmail
            </CardTitle>
            <CardDescription>
              MapleSync needs read-only access to find Interac e-Transfer
              notification emails in{" "}
              <span className="font-serif-display italic text-accent">
                {createdWorkspace.name}
              </span>
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="relative overflow-hidden rounded-2xl border border-border bg-muted/40 p-6">
              <div className="flex items-start gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-foreground text-background">
                  <Shield className="h-4 w-4 text-accent" />
                </div>
                <div className="text-sm">
                  <p className="font-medium text-foreground">
                    Read-only & secure
                  </p>
                  <p className="mt-1 text-foreground/70">
                    We only read emails from{" "}
                    <code className="rounded bg-card px-1.5 py-0.5 text-xs text-foreground">
                      notify@payments.interac.ca
                    </code>
                    . MapleSync cannot send, delete, or modify your emails.
                  </p>
                </div>
              </div>
              <ul className="mt-5 space-y-2 pl-14 text-sm text-foreground/70">
                <li className="flex items-center gap-2">
                  <span className="h-1 w-1 rounded-full bg-accent" />
                  OAuth scoped to Gmail read-only
                </li>
                <li className="flex items-center gap-2">
                  <span className="h-1 w-1 rounded-full bg-accent" />
                  SPF/DKIM verification on every email
                </li>
                <li className="flex items-center gap-2">
                  <span className="h-1 w-1 rounded-full bg-accent" />
                  Raw email bodies are never stored
                </li>
              </ul>
            </div>

            {gmailConnected ? (
              <div className="flex flex-col items-center gap-4 py-4">
                <CheckCircle2 className="h-14 w-14 text-accent" />
                <p className="text-center text-foreground/70">
                  Gmail connected. Your Interac transfers are syncing in the
                  background.
                </p>
                <Link href="/dashboard/analytics?success=gmail_connected&syncing=1">
                  <Button
                    size="lg"
                    data-testid="onboarding-open-analytics-btn"
                    className="group h-12 rounded-full bg-foreground pl-6 pr-2 text-background hover:bg-foreground/90"
                  >
                    Open Analytics Dashboard
                    <span className="ml-3 flex h-8 w-8 items-center justify-center rounded-full bg-accent text-accent-foreground transition-transform group-hover:translate-x-0.5">
                      →
                    </span>
                  </Button>
                </Link>
              </div>
            ) : (
              <Link href={gmailConnectUrl}>
                <Button
                  size="lg"
                  data-testid="onboarding-connect-gmail-btn"
                  className="group h-12 w-full rounded-full bg-foreground pl-6 pr-2 text-background hover:bg-foreground/90"
                >
                  Connect Gmail — Read Only
                  <span className="ml-auto flex h-8 w-8 items-center justify-center rounded-full bg-accent text-accent-foreground transition-transform group-hover:translate-x-0.5">
                    →
                  </span>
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
    <div className="flex flex-col items-center gap-2">
      <div
        className={`flex h-10 w-10 items-center justify-center rounded-full font-serif-display text-sm font-medium transition-all ${
          done
            ? "bg-accent text-accent-foreground shadow-brand-sm"
            : active
              ? "border-2 border-accent text-accent"
              : "border border-border text-foreground/40"
        }`}
      >
        {done ? <CheckCircle2 className="h-4 w-4" /> : n}
      </div>
      <span
        className={`text-xs uppercase tracking-[0.16em] ${active ? "text-foreground" : "text-foreground/40"}`}
      >
        {label}
      </span>
    </div>
  );
}
