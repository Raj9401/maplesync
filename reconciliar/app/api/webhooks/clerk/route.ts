import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { Webhook } from "svix";
import { db } from "@/drizzle/db";
import { organizations } from "@/drizzle/schema";
import { eq } from "drizzle-orm";

interface OrganizationEvent {
  data: {
    id: string;
    name: string;
    slug: string;
  };
  type: string;
}

export async function POST(request: Request) {
  const WEBHOOK_SECRET = process.env.CLERK_WEBHOOK_SECRET;

  if (!WEBHOOK_SECRET) {
    return NextResponse.json(
      { error: "Webhook secret not configured" },
      { status: 500 }
    );
  }

  const headerPayload = await headers();
  const svixId = headerPayload.get("svix-id");
  const svixTimestamp = headerPayload.get("svix-timestamp");
  const svixSignature = headerPayload.get("svix-signature");

  if (!svixId || !svixTimestamp || !svixSignature) {
    return NextResponse.json(
      { error: "Missing svix headers" },
      { status: 400 }
    );
  }

  const payload = await request.json();
  const body = JSON.stringify(payload);

  const wh = new Webhook(WEBHOOK_SECRET);
  let event: OrganizationEvent;

  try {
    event = wh.verify(body, {
      "svix-id": svixId,
      "svix-timestamp": svixTimestamp,
      "svix-signature": svixSignature,
    }) as OrganizationEvent;
  } catch {
    return NextResponse.json(
      { error: "Invalid webhook signature" },
      { status: 400 }
    );
  }

  switch (event.type) {
    case "organization.created": {
      await db.insert(organizations).values({
        clerkOrgId: event.data.id,
        name: event.data.name,
      });
      break;
    }

    case "organization.updated": {
      await db
        .update(organizations)
        .set({
          name: event.data.name,
          updatedAt: new Date(),
        })
        .where(eq(organizations.clerkOrgId, event.data.id));
      break;
    }

    case "organization.deleted": {
      await db
        .delete(organizations)
        .where(eq(organizations.clerkOrgId, event.data.id));
      break;
    }

    default:
      break;
  }

  return NextResponse.json({ received: true });
}
