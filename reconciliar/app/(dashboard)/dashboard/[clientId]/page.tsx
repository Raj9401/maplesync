import { auth } from "@clerk/nextjs/server";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { db } from "@/drizzle/db";
import {
  clients,
  emailConnections,
  incomingTransfers,
} from "@/drizzle/schema";
import { getOrCreateDbOrgId } from "@/lib/db/org";
import { and, count, desc, eq } from "drizzle-orm";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { GmailDisconnectButton } from "@/components/gmail-disconnect-button";

interface Props {
  params: { clientId: string };
  searchParams: { success?: string; error?: string; syncing?: string };
}

const PARSE_STATUS_LABEL: Record<string, string> = {
  ok: "Parsed",
  pending: "Pending",
  failed: "Parse Error",
  flagged: "Fraud Flag",
};

const PARSE_STATUS_VARIANT: Record<
  string,
  "default" | "secondary" | "destructive" | "outline"
> = {
  ok: "default",
  pending: "secondary",
  failed: "outline",
  flagged: "destructive",
};

export default async function ClientPage({ params, searchParams }: Props) {
  const { orgId, orgSlug } = await auth();
  if (!orgId) redirect("/");

  const dbOrgId = await getOrCreateDbOrgId(orgId, orgSlug ?? orgId);

  const [client] = await db
    .select()
    .from(clients)
    .where(
      and(
        eq(clients.id, params.clientId),
        eq(clients.orgId, dbOrgId),
        eq(clients.isActive, true)
      )
    )
    .limit(1);

  if (!client) notFound();

  const [emailConn] = await db
    .select()
    .from(emailConnections)
    .where(
      and(
        eq(emailConnections.clientId, client.id),
        eq(emailConnections.orgId, dbOrgId),
        eq(emailConnections.isActive, true)
      )
    )
    .limit(1);

  const [transferTotalRow] = await db
    .select({ total: count() })
    .from(incomingTransfers)
    .where(
      and(
        eq(incomingTransfers.clientId, client.id),
        eq(incomingTransfers.orgId, dbOrgId)
      )
    );

  const [fraudRow] = await db
    .select({ total: count() })
    .from(incomingTransfers)
    .where(
      and(
        eq(incomingTransfers.clientId, client.id),
        eq(incomingTransfers.orgId, dbOrgId),
        eq(incomingTransfers.parseStatus, "flagged")
      )
    );

  const recentTransfers = await db
    .select()
    .from(incomingTransfers)
    .where(
      and(
        eq(incomingTransfers.clientId, client.id),
        eq(incomingTransfers.orgId, dbOrgId)
      )
    )
    .orderBy(desc(incomingTransfers.receivedAt))
    .limit(20);

  const transferTotal = transferTotalRow?.total ?? 0;
  const fraudTotal = fraudRow?.total ?? 0;

  const gmailConnectUrl = `/api/auth/gmail?clientId=${client.id}`;

  return (
    <div className="space-y-8">
      {searchParams.success === "gmail_connected" && (
        <div className="rounded-input bg-green-50 px-4 py-3 text-sm text-green-700 border border-green-200">
          Gmail connected successfully. Syncing your Interac emails — check
          Analytics in a few minutes.
        </div>
      )}
      {searchParams.syncing === "1" && (
        <div className="rounded-input bg-mercury-fog px-4 py-3 text-sm text-mercury-ink border border-mercury-line">
          Sync in progress. Your Interac transfers will appear shortly.
        </div>
      )}
      {searchParams.error && (
        <div className="rounded-input bg-red-50 px-4 py-3 text-sm text-red-700 border border-red-200">
          Error: {searchParams.error.replace(/_/g, " ")}
        </div>
      )}

      <div className="flex items-center gap-4">
        <Link
          href="/dashboard"
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          &larr; Back to workspaces
        </Link>
      </div>

      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <span className="text-xs font-medium uppercase tracking-[0.22em] text-foreground/50">
            § Workspace
          </span>
          <h1 className="mt-4 font-serif-display text-h2 font-light tracking-tight">
            {client.name}
          </h1>
          <p className="mt-2 text-body text-foreground/70">
            Interac inbox and transfer overview
          </p>
        </div>
        <div className="flex items-center gap-2">
          {fraudTotal > 0 && (
            <Badge variant="destructive" className="text-sm px-3 py-1">
              {fraudTotal} fraud {fraudTotal === 1 ? "flag" : "flags"}
            </Badge>
          )}
          <Link href="/dashboard/analytics">
            <Button
              variant="default"
              className="group rounded-full bg-foreground pl-5 pr-2 h-11 text-background hover:bg-foreground/90"
            >
              View Analytics
              <span className="ml-3 flex h-8 w-8 items-center justify-center rounded-full bg-accent text-accent-foreground transition-transform group-hover:translate-x-0.5">
                →
              </span>
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Gmail Connection</CardDescription>
            <CardTitle className="text-lg">
              {emailConn ? "Connected" : "Not Connected"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {emailConn ? (
              <>
                <p className="text-xs text-muted-foreground truncate">
                  {emailConn.emailAddress}
                </p>
                <p className="text-xs text-muted-foreground">
                  Read-only access · Interac emails only
                </p>
                {emailConn.lastSyncedAt && (
                  <p className="text-xs text-muted-foreground">
                    Last synced:{" "}
                    {new Date(emailConn.lastSyncedAt).toLocaleString("en-CA")}
                  </p>
                )}
                <GmailDisconnectButton connectionId={emailConn.id} />
              </>
            ) : (
              <Link href={gmailConnectUrl}>
                <Button size="sm">Connect Gmail</Button>
              </Link>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Transfers</CardDescription>
            <CardTitle className="text-4xl">{transferTotal}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">All time</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Security</CardDescription>
            <CardTitle className="text-lg">
              {fraudTotal > 0 ? "Review Required" : "All Clear"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              {fraudTotal > 0
                ? `${fraudTotal} spoof-risk email(s) flagged`
                : "No SPF/DKIM failures detected"}
            </p>
          </CardContent>
        </Card>
      </div>

      {fraudTotal > 0 && (
        <Card className="border-destructive">
          <CardHeader>
            <CardTitle className="text-destructive">
              Fraud Alert — SPF/DKIM Failures
            </CardTitle>
            <CardDescription>
              These emails claim to be from Interac but failed authentication.
              Do NOT act on them.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="divide-y">
              {recentTransfers
                .filter((t) => t.parseStatus === "flagged")
                .map((t) => (
                  <div
                    key={t.id}
                    className="py-3 flex items-center justify-between"
                  >
                    <div>
                      <p className="text-sm font-medium text-destructive">
                        SPF/DKIM failed — possible spoofed email
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Received:{" "}
                        {new Date(t.receivedAt).toLocaleString("en-CA")}
                      </p>
                    </div>
                    <a
                      href="https://www.interac.ca/en/consumers/security/report-fraud/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-destructive underline"
                    >
                      Report to Interac
                    </a>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Interac Inbox</CardTitle>
          <CardDescription>
            Incoming e-Transfer notifications from Gmail
            {emailConn?.lastSyncedAt && (
              <span className="ml-2 text-xs text-muted-foreground">
                · Last synced:{" "}
                {new Date(emailConn.lastSyncedAt).toLocaleString("en-CA")}
              </span>
            )}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {recentTransfers.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <p className="text-lg font-medium text-muted-foreground">
                No transfers yet
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {emailConn
                  ? "The background job polls Gmail every 5 minutes."
                  : "Connect Gmail to start importing Interac notifications."}
              </p>
              {!emailConn && (
                <Link href={gmailConnectUrl} className="mt-4">
                  <Button>Connect Gmail</Button>
                </Link>
              )}
            </div>
          ) : (
            <div className="divide-y">
              {recentTransfers
                .filter((t) => t.parseStatus !== "flagged")
                .map((t) => (
                  <div
                    key={t.id}
                    className="py-4 flex items-center justify-between"
                  >
                    <div className="min-w-0">
                      <p className="font-medium">
                        {t.senderName ?? "Unknown sender"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {t.referenceNumber && (
                          <span className="mr-2">Ref: {t.referenceNumber}</span>
                        )}
                        {new Date(t.receivedAt).toLocaleDateString("en-CA")}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 ml-4 shrink-0">
                      {t.parseStatus === "ok" && t.amount !== "0.00" && (
                        <span className="font-semibold text-green-700">
                          $
                          {parseFloat(t.amount).toLocaleString("en-CA", {
                            minimumFractionDigits: 2,
                          })}
                        </span>
                      )}
                      <Badge
                        variant={
                          PARSE_STATUS_VARIANT[t.parseStatus] ?? "outline"
                        }
                      >
                        {PARSE_STATUS_LABEL[t.parseStatus] ?? t.parseStatus}
                      </Badge>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
