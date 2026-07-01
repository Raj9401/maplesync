import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { db } from "@/drizzle/db";
import { clients, emailConnections, incomingTransfers } from "@/drizzle/schema";
import { getOrCreateDbOrgId } from "@/lib/db/org";
import { and, count, eq } from "drizzle-orm";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AddClientDialog } from "@/components/add-client-dialog";
import { DatabaseErrorPanel } from "@/components/database-error-panel";

export default async function DashboardPage() {
  const { orgId, orgSlug } = await auth();

  if (!orgId) redirect("/");

  let dbOrgId: string;
  try {
    dbOrgId = await getOrCreateDbOrgId(orgId, orgSlug ?? orgId);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown database error";
    return <DatabaseErrorPanel message={message} />;
  }

  const clientRows = await db
    .select()
    .from(clients)
    .where(and(eq(clients.orgId, dbOrgId), eq(clients.isActive, true)));

  if (clientRows.length === 0) {
    redirect("/onboarding");
  }

  const [transferRow] = await db
    .select({ total: count() })
    .from(incomingTransfers)
    .where(
      and(
        eq(incomingTransfers.orgId, dbOrgId),
        eq(incomingTransfers.parseStatus, "ok")
      )
    );

  const [fraudRow] = await db
    .select({ total: count() })
    .from(incomingTransfers)
    .where(
      and(
        eq(incomingTransfers.orgId, dbOrgId),
        eq(incomingTransfers.parseStatus, "flagged")
      )
    );

  const activeConnections = await db
    .select()
    .from(emailConnections)
    .where(
      and(
        eq(emailConnections.orgId, dbOrgId),
        eq(emailConnections.isActive, true)
      )
    );

  const transferCount = transferRow?.total ?? 0;
  const fraudCount = fraudRow?.total ?? 0;

  return (
    <div data-testid="dashboard-page" className="space-y-10 animate-float-in">
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div>
          <span className="text-xs font-medium uppercase tracking-[0.22em] text-foreground/50">
            § Workspaces
          </span>
          <h1 className="mt-4 font-serif-display text-h2 font-light tracking-tight">
            Every inbox, <span className="italic text-accent">quietly reconciled.</span>
          </h1>
          <p className="mt-3 max-w-lg text-body text-foreground/70">
            Manage Gmail-connected inboxes and Interac analytics across all your
            books.
          </p>
        </div>
        <AddClientDialog />
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card className="group relative overflow-hidden">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs uppercase tracking-[0.18em] text-foreground/50">
              Workspaces
            </CardDescription>
            <CardTitle className="font-serif-display text-5xl font-light">
              {clientRows.length}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Active Gmail inboxes
            </p>
          </CardContent>
        </Card>
        <Card className="group relative overflow-hidden">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs uppercase tracking-[0.18em] text-foreground/50">
              Interac Transfers
            </CardDescription>
            <CardTitle className="font-serif-display text-5xl font-light">
              {transferCount}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Successfully parsed payments
            </p>
          </CardContent>
        </Card>
        <Card className="group relative overflow-hidden">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs uppercase tracking-[0.18em] text-foreground/50">
              Gmail Connected
            </CardDescription>
            <CardTitle className="font-serif-display text-5xl font-light">
              {activeConnections.length}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Read-only inbox access
            </p>
          </CardContent>
        </Card>
        <Card className="group relative overflow-hidden border-destructive/30">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs uppercase tracking-[0.18em] text-destructive/70">
              Fraud Flags
            </CardDescription>
            <CardTitle className="font-serif-display text-5xl font-light text-destructive">
              {fraudCount}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              SPF/DKIM failed — review required
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="font-serif-display text-2xl font-medium tracking-tight">
              Your workspaces
            </CardTitle>
            <CardDescription>
              Each workspace connects one Gmail inbox receiving Interac
              notifications
            </CardDescription>
          </div>
          <Link
            href="/dashboard/analytics"
            className="link-underline text-sm font-medium text-foreground"
          >
            View Analytics →
          </Link>
        </CardHeader>
        <CardContent>
          <div className="divide-y divide-border">
            {clientRows.map((client) => (
              <Link
                key={client.id}
                href={`/dashboard/${client.id}`}
                data-testid={`workspace-${client.id}`}
                className="group flex items-center justify-between py-5 -mx-2 px-3 rounded-2xl transition-colors hover:bg-muted/50"
              >
                <div className="flex items-center gap-4">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full border border-border bg-card font-serif-display text-lg font-medium text-foreground transition-colors group-hover:border-accent group-hover:text-accent">
                    {client.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="font-medium text-foreground">{client.name}</p>
                    <p className="text-xs uppercase tracking-[0.14em] text-foreground/50">
                      Created{" "}
                      {new Date(client.createdAt).toLocaleDateString("en-CA")}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Badge variant={client.isActive ? "success" : "muted"}>
                    {client.isActive ? "active" : "inactive"}
                  </Badge>
                  <span className="text-foreground/40 transition-transform group-hover:translate-x-1">
                    →
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
