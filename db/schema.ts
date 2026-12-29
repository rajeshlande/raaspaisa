/**
 * Drizzle ORM schema — the canonical data model for Raas Paisa.
 *
 * Mirrors supabase/migrations/0001_init.sql (RLS, trigger, and default
 * categories live in that SQL file). The browser app talks to Supabase with
 * the anon key under RLS; Drizzle provides the typed schema and drizzle-kit
 * generates migrations from it. `user_id` defaults to auth.uid() in Postgres.
 */
import { sql } from "drizzle-orm";
import {
  boolean,
  date,
  index,
  numeric,
  pgTable,
  smallint,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

const ownerId = () => uuid("user_id").notNull().default(sql`auth.uid()`);
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const profiles = pgTable("profiles", {
  id: uuid("id").primaryKey(),
  displayName: text("display_name"),
  currency: text("currency").notNull().default("INR"),
  createdAt: createdAt(),
});

export const categories = pgTable("categories", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").default(sql`auth.uid()`),
  name: text("name").notNull(),
  kind: text("kind", { enum: ["income", "expense"] }).notNull(),
  isSystem: boolean("is_system").notNull().default(false),
  createdAt: createdAt(),
}, (t) => [unique("categories_user_kind_name_key").on(t.userId, t.kind, t.name)]);

export const accounts = pgTable("accounts", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: ownerId(),
  name: text("name").notNull(),
  type: text("type", {
    enum: ["bank", "wallet", "cash", "investment", "asset", "credit_card", "liability"],
  }).notNull(),
  openingBalance: numeric("opening_balance", { precision: 14, scale: 2 }).notNull().default("0"),
  creditLimit: numeric("credit_limit", { precision: 14, scale: 2 }),
  billingDay: smallint("billing_day"),
  dueDay: smallint("due_day"),
  createdAt: createdAt(),
});

export const transactions = pgTable("transactions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: ownerId(),
  type: text("type", { enum: ["income", "expense", "transfer"] }).notNull(),
  amount: numeric("amount", { precision: 14, scale: 2 }).notNull(),
  occurredOn: date("occurred_on").notNull().default(sql`current_date`),
  accountId: uuid("account_id").notNull().references(() => accounts.id, { onDelete: "cascade" }),
  toAccountId: uuid("to_account_id").references(() => accounts.id, { onDelete: "cascade" }),
  categoryId: uuid("category_id").references(() => categories.id, { onDelete: "set null" }),
  note: text("note"),
  createdAt: createdAt(),
}, (t) => [index("transactions_user_date_idx").on(t.userId, t.occurredOn)]);

export const contacts = pgTable("contacts", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: ownerId(),
  name: text("name").notNull(),
  phone: text("phone"),
  note: text("note"),
  createdAt: createdAt(),
});

export const loans = pgTable("loans", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: ownerId(),
  contactId: uuid("contact_id").notNull().references(() => contacts.id, { onDelete: "restrict" }),
  direction: text("direction", { enum: ["lent", "borrowed"] }).notNull(),
  principal: numeric("principal", { precision: 14, scale: 2 }).notNull(),
  interestRate: numeric("interest_rate", { precision: 6, scale: 2 }).notNull().default("0"),
  startDate: date("start_date").notNull().default(sql`current_date`),
  dueDate: date("due_date"),
  status: text("status", { enum: ["active", "settled"] }).notNull().default("active"),
  note: text("note"),
  createdAt: createdAt(),
}, (t) => [index("loans_contact_idx").on(t.contactId)]);

export const loanPayments = pgTable("loan_payments", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: ownerId(),
  loanId: uuid("loan_id").notNull().references(() => loans.id, { onDelete: "cascade" }),
  amount: numeric("amount", { precision: 14, scale: 2 }).notNull(),
  paidOn: date("paid_on").notNull().default(sql`current_date`),
  note: text("note"),
  createdAt: createdAt(),
}, (t) => [index("loan_payments_loan_idx").on(t.loanId)]);

export const networthSnapshots = pgTable("networth_snapshots", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: ownerId(),
  snapshotDate: date("snapshot_date").notNull().default(sql`current_date`),
  assets: numeric("assets", { precision: 14, scale: 2 }).notNull(),
  liabilities: numeric("liabilities", { precision: 14, scale: 2 }).notNull(),
  networth: numeric("networth", { precision: 14, scale: 2 }).notNull(),
  createdAt: createdAt(),
}, (t) => [unique("networth_user_date_key").on(t.userId, t.snapshotDate)]);
