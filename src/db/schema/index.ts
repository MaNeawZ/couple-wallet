import { sql } from "drizzle-orm";
import {
  pgTable,
  uuid,
  text,
  timestamp,
  numeric,
  integer,
  boolean,
  jsonb,
  index,
  uniqueIndex,
  check,
} from "drizzle-orm/pg-core";

const id = () => uuid("id").defaultRandom().primaryKey();
const created = () =>
  timestamp("created_at", { withTimezone: true }).defaultNow().notNull();
const money = (name: string) => numeric(name, { precision: 18, scale: 2 });
export const households = pgTable("households", {
  id: id(),
  name: text("name").notNull().default("พื้นที่ของเรา"),
  createdAt: created(),
});
export const users = pgTable(
  "users",
  {
    id: id(),
    googleId: text("google_id").unique().notNull(),
    email: text("email").unique().notNull(),
    name: text("name").notNull(),
    image: text("image"),
    nickname: text("nickname"),
    color: text("color").default("#267b67").notNull(),
    householdId: uuid("household_id")
      .references(() => households.id)
      .notNull(),
    slot: integer("slot").notNull(),
    createdAt: created(),
  },
  (t) => [
    uniqueIndex("household_slot").on(t.householdId, t.slot),
    check("two_slots", sql`${t.slot} in (0,1)`),
  ],
);
export const wallets = pgTable(
  "wallets",
  {
    id: id(),
    ownerId: uuid("owner_id")
      .references(() => users.id)
      .notNull(),
    householdId: uuid("household_id")
      .references(() => households.id)
      .notNull(),
    name: text("name").notNull(),
    icon: text("icon").default("wallet").notNull(),
    type: text("type").notNull(),
    visibility: text("visibility").notNull().default("PERSONAL"),
    openingBalance: money("opening_balance").notNull().default("0"),
    color: text("color").default("#267b67"),
    bank: text("bank"),
    creditLimit: money("credit_limit"),
    closingDay: integer("closing_day"),
    dueDay: integer("due_day"),
    minimumBalance: money("minimum_balance").default("0"),
    archived: boolean("archived").notNull().default(false),
    createdAt: created(),
  },
  (t) => [
    index("wallet_access").on(t.householdId, t.ownerId, t.visibility),
    check(
      "wallet_type",
      sql`${t.type} in ('CASH','BANK_ACCOUNT','CREDIT_CARD','E_WALLET','SHARED_FUND')`,
    ),
    check(
      "wallet_visibility",
      sql`(${t.type} = 'SHARED_FUND' and ${t.visibility} = 'SHARED') or (${t.type} <> 'SHARED_FUND' and ${t.visibility} = 'PERSONAL')`,
    ),
  ],
);
export const categories = pgTable("categories", {
  id: id(),
  ownerId: uuid("owner_id")
    .references(() => users.id)
    .notNull(),
  householdId: uuid("household_id")
    .references(() => households.id)
    .notNull(),
  name: text("name").notNull(),
  kind: text("kind").notNull().default("EXPENSE"),
  visibility: text("visibility").notNull().default("PERSONAL"),
  color: text("color").default("#267b67"),
  icon: text("icon").default("tag"),
  parentId: uuid("parent_id"),
  sortOrder: integer("sort_order").default(0),
  archived: boolean("archived").default(false).notNull(),
  createdAt: created(),
});
export const transactions = pgTable(
  "transactions",
  {
    id: id(),
    householdId: uuid("household_id")
      .references(() => households.id)
      .notNull(),
    createdBy: uuid("created_by")
      .references(() => users.id)
      .notNull(),
    paidBy: uuid("paid_by")
      .references(() => users.id)
      .notNull(),
    type: text("type").notNull(),
    amount: money("amount").notNull(),
    currency: text("currency").default("THB").notNull(),
    visibility: text("visibility").notNull().default("PERSONAL"),
    walletId: uuid("wallet_id")
      .references(() => wallets.id)
      .notNull(),
    destinationWalletId: uuid("destination_wallet_id").references(
      () => wallets.id,
    ),
    categoryId: uuid("category_id").references(() => categories.id),
    merchant: text("merchant").notNull().default(""),
    description: text("description").notNull().default(""),
    note: text("note").notNull().default(""),
    transactionDate: timestamp("transaction_date", {
      withTimezone: true,
    }).notNull(),
    originalId: uuid("original_id"),
    bankCode: text("bank_code"),
    reference: text("reference"),
    qrHash: text("qr_hash"),
    imageHash: text("image_hash"),
    splitAmounts: jsonb("split_amounts")
      .$type<Record<string, string>>()
      .notNull()
      .default({}),
    adjustmentDirection: text("adjustment_direction")
      .default("INCREASE")
      .notNull(),
    favorite: boolean("favorite").notNull().default(false),
    version: integer("version").notNull().default(1),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: created(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    index("transaction_access_date").on(
      t.householdId,
      t.visibility,
      t.createdBy,
      t.transactionDate,
    ),
    index("transaction_category").on(t.categoryId),
    uniqueIndex("slip_reference_unique")
      .on(t.householdId, t.bankCode, t.reference)
      .where(sql`${t.reference} is not null and ${t.deletedAt} is null`),
    uniqueIndex("slip_image_unique")
      .on(t.householdId, t.imageHash)
      .where(sql`${t.imageHash} is not null and ${t.deletedAt} is null`),
    uniqueIndex("slip_qr_unique")
      .on(t.householdId, t.qrHash)
      .where(sql`${t.qrHash} is not null and ${t.deletedAt} is null`),
    check("positive_amount", sql`${t.amount} > 0`),
    check(
      "transaction_visibility",
      sql`${t.visibility} in ('PERSONAL','SHARED')`,
    ),
    check(
      "transaction_type",
      sql`${t.type} in ('INCOME','EXPENSE','TRANSFER','CONTRIBUTION','FUND_WITHDRAWAL','SETTLEMENT','REFUND','ADJUSTMENT','CREDIT_CARD_PAYMENT')`,
    ),
  ],
);
export const walletEntries = pgTable(
  "wallet_entries",
  {
    id: id(),
    transactionId: uuid("transaction_id")
      .references(() => transactions.id)
      .notNull(),
    walletId: uuid("wallet_id")
      .references(() => wallets.id)
      .notNull(),
    amount: money("amount").notNull(),
    createdAt: created(),
  },
  (t) => [
    uniqueIndex("entry_transaction_wallet").on(t.transactionId, t.walletId),
    index("entry_wallet").on(t.walletId),
  ],
);
export const attachments = pgTable("attachments", {
  id: id(),
  transactionId: uuid("transaction_id")
    .references(() => transactions.id)
    .notNull(),
  uploadedBy: uuid("uploaded_by")
    .references(() => users.id)
    .notNull(),
  storagePath: text("storage_path").unique().notNull(),
  originalFilename: text("original_filename").notNull(),
  contentType: text("content_type").notNull(),
  fileSize: integer("file_size").notNull(),
  sha256: text("sha256").notNull(),
  shared: boolean("shared").default(false).notNull(),
  createdAt: created(),
});
export const plans = pgTable(
  "plans",
  {
    id: id(),
    householdId: uuid("household_id")
      .references(() => households.id)
      .notNull(),
    ownerId: uuid("owner_id")
      .references(() => users.id)
      .notNull(),
    kind: text("kind").notNull(),
    name: text("name").notNull(),
    icon: text("icon").default("target").notNull(),
    visibility: text("visibility").default("PERSONAL").notNull(),
    amount: money("amount").notNull(),
    walletId: uuid("wallet_id").references(() => wallets.id),
    categoryId: uuid("category_id").references(() => categories.id),
    startDate: text("start_date").notNull(),
    endDate: text("end_date"),
    frequency: text("frequency"),
    paused: boolean("paused").default(false).notNull(),
    archived: boolean("archived").default(false).notNull(),
    createdAt: created(),
  },
  (t) => [
    index("plans_access").on(t.householdId, t.ownerId, t.visibility),
    check(
      "plan_kind",
      sql`${t.kind} in ('BUDGET','SAVING','RECURRING','WISHLIST')`,
    ),
    check("plan_amount", sql`${t.amount} > 0`),
  ],
);
export const savingsContributions = pgTable("savings_contributions", {
  id: id(),
  planId: uuid("plan_id")
    .references(() => plans.id)
    .notNull(),
  userId: uuid("user_id")
    .references(() => users.id)
    .notNull(),
  amount: money("amount").notNull(),
  createdAt: created(),
});
export const recurringOccurrences = pgTable(
  "recurring_occurrences",
  {
    id: id(),
    planId: uuid("plan_id")
      .references(() => plans.id)
      .notNull(),
    dueDate: text("due_date").notNull(),
    status: text("status").notNull(),
    transactionId: uuid("transaction_id").references(() => transactions.id),
    createdAt: created(),
  },
  (t) => [uniqueIndex("recurring_once").on(t.planId, t.dueDate)],
);
export const financialCycles = pgTable(
  "financial_cycles",
  {
    id: id(),
    householdId: uuid("household_id")
      .references(() => households.id)
      .notNull(),
    ownerId: uuid("owner_id")
      .references(() => users.id)
      .notNull(),
    visibility: text("visibility").default("PERSONAL").notNull(),
    startDay: integer("start_day").notNull(),
    effectiveDate: text("effective_date").notNull(),
    createdAt: created(),
  },
  (t) => [check("cycle_day", sql`${t.startDay} between 1 and 31`)],
);
export const settings = pgTable("settings", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id),
  preferences: jsonb("preferences").notNull().default({}),
});
export const notifications = pgTable("notifications", {
  id: id(),
  userId: uuid("user_id")
    .references(() => users.id)
    .notNull(),
  type: text("type").notNull(),
  title: text("title").notNull(),
  href: text("href").notNull().default("/notifications"),
  dedupeKey: text("dedupe_key").notNull().unique(),
  read: boolean("read").default(false).notNull(),
  createdAt: created(),
});
export const pushSubscriptions = pgTable("push_subscriptions", {
  id: id(),
  userId: uuid("user_id")
    .references(() => users.id)
    .notNull(),
  endpoint: text("endpoint").unique().notNull(),
  subscription: jsonb("subscription").notNull(),
  createdAt: created(),
});
export const notificationOutbox = pgTable("notification_outbox", {
  id: id(),
  notificationId: uuid("notification_id")
    .references(() => notifications.id)
    .unique()
    .notNull(),
  attempts: integer("attempts").default(0).notNull(),
  availableAt: timestamp("available_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  createdAt: created(),
});
export const auditLogs = pgTable("audit_logs", {
  id: id(),
  actorId: uuid("actor_id")
    .references(() => users.id)
    .notNull(),
  resourceId: uuid("resource_id").notNull(),
  action: text("action").notNull(),
  snapshot: jsonb("snapshot").notNull(),
  createdAt: created(),
});
export const idempotencyKeys = pgTable(
  "idempotency_keys",
  {
    id: id(),
    userId: uuid("user_id")
      .references(() => users.id)
      .notNull(),
    key: text("key").notNull(),
    fingerprint: text("fingerprint").notNull(),
    resourceId: uuid("resource_id").notNull(),
    createdAt: created(),
  },
  (t) => [uniqueIndex("idempotent_user_key").on(t.userId, t.key)],
);
export const changeRequests = pgTable("change_requests", {
  id: id(),
  transactionId: uuid("transaction_id")
    .references(() => transactions.id)
    .notNull(),
  requestedBy: uuid("requested_by")
    .references(() => users.id)
    .notNull(),
  message: text("message").notNull(),
  createdAt: created(),
});
export const merchantRules = pgTable("merchant_rules", {
  id: id(),
  ownerId: uuid("owner_id")
    .references(() => users.id)
    .notNull(),
  merchant: text("merchant").notNull(),
  categoryId: uuid("category_id").references(() => categories.id),
  walletId: uuid("wallet_id").references(() => wallets.id),
  createdAt: created(),
});
export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  window: timestamp("window", { withTimezone: true }).notNull(),
  count: integer("count").notNull(),
});
