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
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-h2 font-semibold tracking-tight text-mercury-ink">
            Workspaces
          </h1>
          <p className="mt-1 text-body text-mercury-muted">
            Manage Gmail-connected inboxes and Interac analytics
          </p>
        </div>
        <AddClientDialog />
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Workspaces</CardDescription>
            <CardTitle className="text-4xl">{clientRows.length}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Active Gmail inboxes
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Interac Transfers</CardDescription>
            <CardTitle className="text-4xl">{transferCount}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Successfully parsed payments
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Gmail Connected</CardDescription>
            <CardTitle className="text-4xl">{activeConnections.length}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Read-only inbox access
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Fraud Flags</CardDescription>
            <CardTitle className="text-4xl text-destructive">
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
            <CardTitle>Your Workspaces</CardTitle>
            <CardDescription>
              Each workspace connects one Gmail inbox receiving Interac
              notifications
            </CardDescription>
          </div>
          <Link
            href="/dashboard/analytics"
            className="text-sm font-medium text-primary hover:underline"
          >
            View Analytics →
          </Link>
        </CardHeader>
        <CardContent>
          <div className="divide-y divide-mercury-line">
            {clientRows.map((client) => (
              <Link
                key={client.id}
                href={`/dashboard/${client.id}`}
                className="flex items-center justify-between py-4 hover:bg-muted/50 -mx-2 px-2 rounded-md transition-colors"
              >
                <div>
                  <p className="font-medium">{client.name}</p>
                  <p className="text-sm text-muted-foreground">
                    Created{" "}
                    {new Date(client.createdAt).toLocaleDateString("en-CA")}
                  </p>
                </div>
                <Badge variant={client.isActive ? "success" : "muted"}>
                  {client.isActive ? "active" : "inactive"}
                </Badge>
              </Link>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
