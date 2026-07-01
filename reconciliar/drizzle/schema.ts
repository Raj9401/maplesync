/**
 * MapleSync — Core Database Schema
 *
 * CONVENTION: Every table holding client data MUST include orgId and clientId columns.
 * Every query MUST be scoped by both. This is the primary multi-tenancy isolation mechanism.
 *
 * MONEY: All monetary columns use DECIMAL(10,2). Never use float/real/double.
 * TIMESTAMPS: All timestamps use timestamptz (UTC).
 * TOKENS: OAuth tokens are AES-256-GCM encrypted before INSERT; decrypted only in workers.
 */

import {
  pgTable,
  uuid,
  varchar,
  text,
  boolean,
  timestamp,
  decimal,
  integer,
  jsonb,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// ─── organizations ──────────────────────────────────────────────────────────────
export const organizations = pgTable("organizations", {
  id: uuid("id").defaultRandom().primaryKey(),
  clerkOrgId: varchar("clerk_org_id", { length: 255 }).notNull().unique(),
  name: varchar("name", { length: 255 }).notNull(),
  billingPlan: varchar("billing_plan", { length: 50 })
    .notNull()
    .default("free"),
  subscriptionStatus: varchar("subscription_status", { length: 50 })
    .notNull()
    .default("active"),
  stripeCustomerId: varchar("stripe_customer_id", { length: 255 }),
  stripeSubscriptionId: varchar("stripe_subscription_id", { length: 255 }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

// ─── clients ────────────────────────────────────────────────────────────────────
// One client = one QBO company. An org (bookkeeper) manages many clients.
export const clients = pgTable(
  "clients",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 255 }).notNull(),
    slug: varchar("slug", { length: 255 }).notNull(),
    /** Unique token for Postmark inbound routing: {inboundToken}@inbound.domain */
    inboundToken: varchar("inbound_token", { length: 64 }).unique(),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    orgIdIdx: index("clients_org_id_idx").on(table.orgId),
    orgSlugIdx: uniqueIndex("clients_org_slug_idx").on(table.orgId, table.slug),
    inboundTokenIdx: uniqueIndex("clients_inbound_token_idx").on(
      table.inboundToken
    ),
  })
);

// ─── email_connections ──────────────────────────────────────────────────────────
// Per-client Gmail OAuth tokens. Encrypted at rest (AES-256-GCM).
export const emailConnections = pgTable(
  "email_connections",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    clientId: uuid("client_id")
      .notNull()
      .references(() => clients.id, { onDelete: "cascade" }),
    provider: varchar("provider", { length: 50 }).notNull().default("gmail"),
    emailAddress: varchar("email_address", { length: 255 }).notNull(),
    encryptedAccessToken: text("encrypted_access_token"),
    encryptedRefreshToken: text("encrypted_refresh_token"),
    tokenExpiresAt: timestamp("token_expires_at", { withTimezone: true }),
    lastSyncedAt: timestamp("last_synced_at", { withTimezone: true }),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    orgClientIdx: index("email_conn_org_client_idx").on(
      table.orgId,
      table.clientId
    ),
  })
);

// ─── qbo_connections ────────────────────────────────────────────────────────────
// Per-client QuickBooks Online OAuth tokens. Encrypted at rest.
export const qboConnections = pgTable(
  "qbo_connections",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    clientId: uuid("client_id")
      .notNull()
      .references(() => clients.id, { onDelete: "cascade" }),
    qboRealmId: varchar("qbo_realm_id", { length: 255 }).notNull(),
    encryptedAccessToken: text("encrypted_access_token"),
    encryptedRefreshToken: text("encrypted_refresh_token"),
    tokenExpiresAt: timestamp("token_expires_at", { withTimezone: true }),
    tokenRefreshedAt: timestamp("token_refreshed_at", { withTimezone: true }),
    isSandbox: boolean("is_sandbox").notNull().default(true),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    orgClientIdx: index("qbo_conn_org_client_idx").on(
      table.orgId,
      table.clientId
    ),
    realmIdx: uniqueIndex("qbo_conn_realm_idx").on(
      table.orgId,
      table.qboRealmId
    ),
  })
);

// ─── incoming_transfers ─────────────────────────────────────────────────────────
// One row per parsed Interac notification email.
// parseStatus values: "pending" (awaiting parse), "ok", "failed", "flagged" (SPF/DKIM fail)
export const incomingTransfers = pgTable(
  "incoming_transfers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    clientId: uuid("client_id")
      .notNull()
      .references(() => clients.id, { onDelete: "cascade" }),
    rawEmailId: varchar("raw_email_id", { length: 255 }).notNull(),
    senderName: varchar("sender_name", { length: 255 }),
    senderEmail: varchar("sender_email", { length: 255 }),
    amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
    referenceNumber: varchar("reference_number", { length: 255 }),
    receivedAt: timestamp("received_at", { withTimezone: true }).notNull(),
    parseStatus: varchar("parse_status", { length: 20 })
      .notNull()
      .default("ok"),
    spfDkimPass: boolean("spf_dkim_pass"),
    rawBodyHash: varchar("raw_body_hash", { length: 64 }),
    /** gmail = OAuth poll; postmark = inbound forward webhook */
    ingestionSource: varchar("ingestion_source", { length: 20 })
      .notNull()
      .default("gmail"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    orgClientIdx: index("transfers_org_client_idx").on(
      table.orgId,
      table.clientId
    ),
    rawEmailIdx: uniqueIndex("transfers_raw_email_idx").on(
      table.orgId,
      table.rawEmailId
    ),
    parseStatusIdx: index("transfers_parse_status_idx").on(table.parseStatus),
    receivedAtIdx: index("transfers_received_at_idx").on(table.receivedAt),
    senderNameIdx: index("transfers_sender_name_idx").on(table.senderName),
    amountIdx: index("transfers_amount_idx").on(table.amount),
  })
);

// ─── invoices ───────────────────────────────────────────────────────────────────
// QBO invoice cache. NOT the source of truth — QBO is.
export const invoices = pgTable(
  "invoices",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    clientId: uuid("client_id")
      .notNull()
      .references(() => clients.id, { onDelete: "cascade" }),
    qboInvoiceId: varchar("qbo_invoice_id", { length: 255 }).notNull(),
    qboDocNumber: varchar("qbo_doc_number", { length: 64 }),
    customerName: varchar("customer_name", { length: 255 }),
    amountDue: decimal("amount_due", { precision: 10, scale: 2 }).notNull(),
    dueDate: timestamp("due_date", { withTimezone: true }),
    /** Cached memo/notes from QBO — used for reference-number matching */
    memoNotes: text("memo_notes"),
    lastSyncedAt: timestamp("last_synced_at", { withTimezone: true }),
    status: varchar("status", { length: 50 }).notNull().default("open"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    orgClientIdx: index("invoices_org_client_idx").on(
      table.orgId,
      table.clientId
    ),
    qboInvoiceIdx: uniqueIndex("invoices_qbo_id_idx").on(
      table.orgId,
      table.clientId,
      table.qboInvoiceId
    ),
    statusIdx: index("invoices_status_idx").on(table.status),
  })
);

// ─── match_proposals ────────────────────────────────────────────────────────────
// Output of the fuzzy matching engine.
export const matchProposals = pgTable(
  "match_proposals",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    clientId: uuid("client_id")
      .notNull()
      .references(() => clients.id, { onDelete: "cascade" }),
    transferIds: uuid("transfer_ids").array().notNull(),
    invoiceIds: uuid("invoice_ids").array().notNull(),
    confidenceScore: integer("confidence_score").notNull(),
    matchReason: jsonb("match_reason").notNull(),
    status: varchar("status", { length: 50 }).notNull().default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    orgClientIdx: index("proposals_org_client_idx").on(
      table.orgId,
      table.clientId
    ),
    statusIdx: index("proposals_status_idx").on(table.status),
    confidenceIdx: index("proposals_confidence_idx").on(
      table.confidenceScore
    ),
  })
);

// ─── reconciliation_actions ─────────────────────────────────────────────────────
// Immutable audit log. NO UPDATE or DELETE ever. Append-only.
export const reconciliationActions = pgTable(
  "reconciliation_actions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict" }),
    clientId: uuid("client_id")
      .notNull()
      .references(() => clients.id, { onDelete: "restrict" }),
    proposalId: uuid("proposal_id")
      .notNull()
      .references(() => matchProposals.id, { onDelete: "restrict" }),
    actionType: varchar("action_type", { length: 50 }).notNull(),
    qboPaymentId: varchar("qbo_payment_id", { length: 255 }),
    appliedByUserId: varchar("applied_by_user_id", { length: 255 }).notNull(),
    appliedAt: timestamp("applied_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    rawQboRequest: jsonb("raw_qbo_request"),
    rawQboResponse: jsonb("raw_qbo_response"),
  },
  (table) => ({
    orgClientIdx: index("recon_actions_org_client_idx").on(
      table.orgId,
      table.clientId
    ),
    proposalIdx: index("recon_actions_proposal_idx").on(table.proposalId),
    appliedAtIdx: index("recon_actions_applied_at_idx").on(table.appliedAt),
  })
);

// ─── Relations ──────────────────────────────────────────────────────────────────

export const organizationsRelations = relations(organizations, ({ many }) => ({
  clients: many(clients),
  emailConnections: many(emailConnections),
  qboConnections: many(qboConnections),
  incomingTransfers: many(incomingTransfers),
  invoices: many(invoices),
  matchProposals: many(matchProposals),
  reconciliationActions: many(reconciliationActions),
}));

export const clientsRelations = relations(clients, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [clients.orgId],
    references: [organizations.id],
  }),
  emailConnections: many(emailConnections),
  qboConnections: many(qboConnections),
  incomingTransfers: many(incomingTransfers),
  invoices: many(invoices),
  matchProposals: many(matchProposals),
  reconciliationActions: many(reconciliationActions),
}));

export const emailConnectionsRelations = relations(
  emailConnections,
  ({ one }) => ({
    organization: one(organizations, {
      fields: [emailConnections.orgId],
      references: [organizations.id],
    }),
    client: one(clients, {
      fields: [emailConnections.clientId],
      references: [clients.id],
    }),
  })
);

export const qboConnectionsRelations = relations(
  qboConnections,
  ({ one }) => ({
    organization: one(organizations, {
      fields: [qboConnections.orgId],
      references: [organizations.id],
    }),
    client: one(clients, {
      fields: [qboConnections.clientId],
      references: [clients.id],
    }),
  })
);

export const incomingTransfersRelations = relations(
  incomingTransfers,
  ({ one }) => ({
    organization: one(organizations, {
      fields: [incomingTransfers.orgId],
      references: [organizations.id],
    }),
    client: one(clients, {
      fields: [incomingTransfers.clientId],
      references: [clients.id],
    }),
  })
);

export const invoicesRelations = relations(invoices, ({ one }) => ({
  organization: one(organizations, {
    fields: [invoices.orgId],
    references: [organizations.id],
  }),
  client: one(clients, {
    fields: [invoices.clientId],
    references: [clients.id],
  }),
}));

export const matchProposalsRelations = relations(
  matchProposals,
  ({ one, many }) => ({
    organization: one(organizations, {
      fields: [matchProposals.orgId],
      references: [organizations.id],
    }),
    client: one(clients, {
      fields: [matchProposals.clientId],
      references: [clients.id],
    }),
    reconciliationActions: many(reconciliationActions),
  })
);

export const reconciliationActionsRelations = relations(
  reconciliationActions,
  ({ one }) => ({
    organization: one(organizations, {
      fields: [reconciliationActions.orgId],
      references: [organizations.id],
    }),
    client: one(clients, {
      fields: [reconciliationActions.clientId],
      references: [clients.id],
    }),
    proposal: one(matchProposals, {
      fields: [reconciliationActions.proposalId],
      references: [matchProposals.id],
    }),
  })
);
