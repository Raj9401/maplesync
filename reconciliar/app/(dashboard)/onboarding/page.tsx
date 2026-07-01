import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { db } from "@/drizzle/db";
import { clients, emailConnections } from "@/drizzle/schema";
import { getOrCreateDbOrgId } from "@/lib/db/org";
import { and, eq } from "drizzle-orm";
import { OnboardingClient } from "./client";

export default async function OnboardingPage() {
  const { orgId, orgSlug } = await auth();
  if (!orgId) redirect("/sign-in");

  const dbOrgId = await getOrCreateDbOrgId(orgId, orgSlug ?? orgId);

  const clientRows = await db
    .select()
    .from(clients)
    .where(and(eq(clients.orgId, dbOrgId), eq(clients.isActive, true)));

  const activeConnections = await db
    .select()
    .from(emailConnections)
    .where(
      and(
        eq(emailConnections.orgId, dbOrgId),
        eq(emailConnections.isActive, true)
      )
    );

  if (clientRows.length > 0 && activeConnections.length > 0) {
    redirect("/dashboard/analytics");
  }

  const workspace =
    clientRows.length > 0
      ? { id: clientRows[0]!.id, name: clientRows[0]!.name }
      : null;

  return (
    <OnboardingClient
      workspace={workspace}
      gmailConnected={activeConnections.length > 0}
    />
  );
}
