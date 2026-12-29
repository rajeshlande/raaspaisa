/**
 * Drizzle ORM table definitions: TypeScript types for the database.
 *
 * db/schema.sql is the SINGLE SOURCE OF TRUTH for the database. This file
 * mirrors its tables for types only. It does not create or migrate anything.
 * When db/schema.sql changes, update this file in the same commit.
 * Mirrors schema version 1.3.0. RLS, triggers, and seed rows live in the SQL.
 */
import { sql } from "drizzle-orm";
import {
  type AnyPgColumn,
  boolean,
  date,
  index,
  numeric,
  pgTable,
  primaryKey,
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
  // One level of subcategories. Enforced by the categories_check_parent trigger.
  parentId: uuid("parent_id").references((): AnyPgColumn => categories.id, { onDelete: "cascade" }),
  createdAt: createdAt(),
}, (t) => [unique("categories_user_kind_name_key").on(t.userId, t.kind, t.name)]);

export const budgets = pgTable("budgets", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().default(sql`auth.uid()`),
  categoryId: uuid("category_id").notNull().references(() => categories.id, { onDelete: "cascade" }),
  month: date("month").notNull(), // first day of the month
  amount: numeric("amount", { precision: 14, scale: 2 }).notNull(),
  createdAt: createdAt(),
}, (t) => [
  unique("budgets_user_category_month_key").on(t.userId, t.categoryId, t.month),
  index("budgets_category_idx").on(t.categoryId),
]);

export const paymentMethods = pgTable("payment_methods", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").default(sql`auth.uid()`),
  name: text("name").notNull(),
  isSystem: boolean("is_system").notNull().default(false),
  createdAt: createdAt(),
}, (t) => [unique("payment_methods_user_name_key").on(t.userId, t.name)]);

export const userHiddenItems = pgTable("user_hidden_items", {
  userId: ownerId(),
  itemType: text("item_type", { enum: ["category", "payment_method"] }).notNull(),
  itemId: uuid("item_id").notNull(),
  createdAt: createdAt(),
}, (t) => [primaryKey({ columns: [t.userId, t.itemType, t.itemId] })]);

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
}, (t) => [index("accounts_user_idx").on(t.userId)]);

export const transactions = pgTable("transactions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: ownerId(),
  type: text("type", { enum: ["income", "expense", "transfer"] }).notNull(),
  amount: numeric("amount", { precision: 14, scale: 2 }).notNull(),
  occurredOn: date("occurred_on").notNull().default(sql`current_date`),
  accountId: uuid("account_id").notNull().references(() => accounts.id, { onDelete: "cascade" }),
  toAccountId: uuid("to_account_id").references(() => accounts.id, { onDelete: "cascade" }),
  categoryId: uuid("category_id").references(() => categories.id, { onDelete: "set null" }),
  paymentMethodId: uuid("payment_method_id").references(() => paymentMethods.id, { onDelete: "set null" }),
  note: text("note"),
  createdAt: createdAt(),
}, (t) => [
  index("transactions_user_date_idx").on(t.userId, t.occurredOn),
  index("transactions_category_idx").on(t.categoryId),
  index("transactions_to_account_idx").on(t.toAccountId),
  index("transactions_payment_method_idx").on(t.paymentMethodId),
]);

export const contacts = pgTable("contacts", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: ownerId(),
  name: text("name").notNull(),
  phone: text("phone"),
  note: text("note"),
  createdAt: createdAt(),
}, (t) => [index("contacts_user_idx").on(t.userId)]);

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
}, (t) => [
  index("loans_contact_idx").on(t.contactId),
  index("loans_user_idx").on(t.userId),
]);

export const loanPayments = pgTable("loan_payments", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: ownerId(),
  loanId: uuid("loan_id").notNull().references(() => loans.id, { onDelete: "cascade" }),
  amount: numeric("amount", { precision: 14, scale: 2 }).notNull(),
  paidOn: date("paid_on").notNull().default(sql`current_date`),
  note: text("note"),
  createdAt: createdAt(),
}, (t) => [
  index("loan_payments_loan_idx").on(t.loanId),
  index("loan_payments_user_idx").on(t.userId),
]);

export const networthSnapshots = pgTable("networth_snapshots", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: ownerId(),
  snapshotDate: date("snapshot_date").notNull().default(sql`current_date`),
  assets: numeric("assets", { precision: 14, scale: 2 }).notNull(),
  liabilities: numeric("liabilities", { precision: 14, scale: 2 }).notNull(),
  networth: numeric("networth", { precision: 14, scale: 2 }).notNull(),
  createdAt: createdAt(),
}, (t) => [unique("networth_user_date_key").on(t.userId, t.snapshotDate)]);
