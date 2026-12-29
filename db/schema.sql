-- =============================================================================
-- Raas Paisa — database schema (SINGLE SOURCE OF TRUTH)
-- =============================================================================
-- Schema version: 1.3.0
--
-- This file is the only place the database shape is defined. Everything else
-- derives from it: db/schema.ts (Drizzle types) must mirror it, and the app
-- talks to it through supabase-js under Row Level Security.
--
-- HOW TO APPLY
--   New project:   Supabase Dashboard -> SQL Editor -> paste this file -> Run.
--   Existing DB:   same. The file is idempotent: re-running it is safe and
--                  brings an older database up to the current version.
--
-- HOW TO CHANGE IT (rules for every future enhancement)
--   1. Edit THIS file. Do not add files under supabase/migrations/.
--   2. Keep it idempotent: CREATE ... IF NOT EXISTS, ADD COLUMN IF NOT EXISTS,
--      DROP POLICY IF EXISTS before CREATE POLICY, DROP TRIGGER IF EXISTS before
--      CREATE TRIGGER, CREATE OR REPLACE FUNCTION.
--   3. Never drop a column or table that holds user data in this file. Retire
--      it in a later version with an explicit, reviewed step.
--   4. Bump the version (semver below) and add a changelog entry.
--   5. Mirror the change in db/schema.ts in the same commit.
--   6. Every user-owned table must have RLS enabled and an owner policy.
--
-- VERSIONING (semver for the schema)
--   MAJOR: breaking change (dropped/renamed column or table, changed meaning)
--   MINOR: additive change (new table, new nullable column, new index)
--   PATCH: policy, function, or comment fix with no shape change
--   The version is recorded in public.schema_version on every apply.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- CHANGELOG
--   1.3.0  Performance and RLS hygiene (from the Supabase Postgres best-practices review):
--          - Every policy wraps auth.uid() as (select auth.uid()), so Postgres
--            evaluates it once per statement instead of once per row. Column
--            defaults are unchanged.
--          - handle_new_user runs with an empty search_path (names are qualified).
--          - Indexes on user_id for the tables RLS filters (accounts, contacts,
--            loans, loan_payments), and on the transaction foreign keys
--            (category_id, to_account_id, payment_method_id) and budgets.category_id.
--          (additive indexes and policy rewrites with the same meaning; safe to
--          apply over 1.0.0, 1.1.0, and 1.2.0)
--   1.2.0  Budgets and subcategories:
--          - categories.parent_id: one level of subcategories under a category
--            (same kind; the parent must be visible to the owner). Trigger-checked.
--          - budgets: monthly spending limit per category (spend includes its
--            subcategories). One row per user, category, and month.
--          (additive; safe to apply over 1.0.0 and 1.1.0)
--   1.1.0  Configurable categories and payment methods:
--          - payment_methods table (system defaults + user-owned)
--          - user_hidden_items: users can hide built-in categories/methods
--          - transactions.payment_method_id
--          - expanded Indian default categories and payment methods
--          (additive; safe to apply over 1.0.0)
--   1.0.0  Initial schema: profiles, categories, accounts, transactions,
--          contacts, loans, loan_payments, networth_snapshots, RLS policies,
--          signup trigger, protected system categories.
-- -----------------------------------------------------------------------------

-- -----------------------------------------------------------------------------
-- Version registry (applied versions, for audit and upgrade checks)
-- -----------------------------------------------------------------------------
create table if not exists public.schema_version (
  version     text primary key,
  description text not null,
  applied_at  timestamptz not null default now()
);
alter table public.schema_version enable row level security;
-- No policies on purpose: only the database owner / service role can read it.

-- -----------------------------------------------------------------------------
-- profiles: one row per auth user, created by the signup trigger below
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  currency     text not null default 'INR',
  created_at   timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- categories: system defaults (user_id is null, protected) + user-owned rows
-- -----------------------------------------------------------------------------
create table if not exists public.categories (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid references auth.users (id) on delete cascade default auth.uid(),
  name       text not null check (length(trim(name)) > 0),
  kind       text not null check (kind in ('income', 'expense')),
  is_system  boolean not null default false,
  parent_id  uuid references public.categories (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, kind, name)
);
-- Upgrade path for databases created before 1.2.0 (CREATE TABLE IF NOT EXISTS
-- does not add columns to an existing table).
alter table public.categories
  add column if not exists parent_id uuid references public.categories (id) on delete cascade;
create index if not exists categories_parent_idx on public.categories (parent_id);

-- Subcategory rules: one level deep, same kind as the parent, and the parent
-- must be visible to the owner (a system category or the owner's own).
create or replace function public.categories_check_parent()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  p public.categories%rowtype;
begin
  if new.parent_id is null then
    return new;
  end if;
  if new.parent_id = new.id then
    raise exception 'a category cannot be its own parent';
  end if;
  select * into p from public.categories where id = new.parent_id;
  if not found then
    raise exception 'parent category not found';
  end if;
  if p.parent_id is not null then
    raise exception 'only one level of subcategories is allowed';
  end if;
  if p.kind <> new.kind then
    raise exception 'a subcategory must have the same kind as its parent';
  end if;
  if p.user_id is not null and p.user_id <> new.user_id then
    raise exception 'parent category belongs to another user';
  end if;
  if exists (select 1 from public.categories c where c.parent_id = new.id) then
    raise exception 'a category with subcategories cannot become a subcategory';
  end if;
  return new;
end;
$$;

drop trigger if exists categories_check_parent on public.categories;
create trigger categories_check_parent
  before insert or update of parent_id, kind on public.categories
  for each row execute function public.categories_check_parent();
-- NULLs are distinct in a unique constraint, so system rows (user_id is null)
-- need their own unique index to stay idempotent on re-runs.
create unique index if not exists categories_system_kind_name_key
  on public.categories (kind, name) where user_id is null;

-- -----------------------------------------------------------------------------
-- payment_methods: how money moved (UPI, Cash, Debit card, NEFT, ...).
-- System defaults have user_id null and are protected. Users add their own.
-- -----------------------------------------------------------------------------
create table if not exists public.payment_methods (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid references auth.users (id) on delete cascade default auth.uid(),
  name       text not null check (length(trim(name)) > 0),
  is_system  boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, name)
);
create unique index if not exists payment_methods_system_name_key
  on public.payment_methods (name) where user_id is null;

-- -----------------------------------------------------------------------------
-- user_hidden_items: a user can hide built-in categories or payment methods
-- they never use, without deleting them for everyone. item_id is polymorphic
-- (category or payment method), so there is no foreign key on it; the app
-- only writes ids it has just read from the owning tables.
-- -----------------------------------------------------------------------------
create table if not exists public.user_hidden_items (
  user_id   uuid not null references auth.users (id) on delete cascade default auth.uid(),
  item_type text not null check (item_type in ('category', 'payment_method')),
  item_id   uuid not null,
  created_at timestamptz not null default now(),
  primary key (user_id, item_type, item_id)
);

-- -----------------------------------------------------------------------------
-- accounts: bank / wallet / cash / investment / asset (holdings) and
-- credit_card / liability (amounts owed). Balances are derived from transactions.
-- -----------------------------------------------------------------------------
create table if not exists public.accounts (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users (id) on delete cascade default auth.uid(),
  name            text not null check (length(trim(name)) > 0),
  type            text not null check (type in ('bank','wallet','cash','investment','asset','credit_card','liability')),
  opening_balance numeric(14,2) not null default 0,
  credit_limit    numeric(14,2) check (credit_limit is null or credit_limit >= 0),
  billing_day     smallint check (billing_day is null or billing_day between 1 and 31),
  due_day         smallint check (due_day is null or due_day between 1 and 31),
  created_at      timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- transactions: income | expense | transfer (transfer uses to_account_id)
-- -----------------------------------------------------------------------------
create table if not exists public.transactions (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users (id) on delete cascade default auth.uid(),
  type          text not null check (type in ('income','expense','transfer')),
  amount        numeric(14,2) not null check (amount > 0),
  occurred_on   date not null default current_date,
  account_id    uuid not null references public.accounts (id) on delete cascade,
  to_account_id uuid references public.accounts (id) on delete cascade,
  category_id   uuid references public.categories (id) on delete set null,
  payment_method_id uuid references public.payment_methods (id) on delete set null,
  note          text,
  created_at    timestamptz not null default now(),
  check (
    (type = 'transfer' and to_account_id is not null and to_account_id <> account_id)
    or (type <> 'transfer' and to_account_id is null)
  )
);

-- Upgrade path for databases created at 1.0.0 (CREATE TABLE IF NOT EXISTS does
-- not add new columns to an existing table).
alter table public.transactions
  add column if not exists payment_method_id uuid references public.payment_methods (id) on delete set null;

-- -----------------------------------------------------------------------------
-- budgets: monthly spending limit for an expense category (and its
-- subcategories). month is always the first day of the month. Spend is
-- computed from transactions, never stored here.
-- -----------------------------------------------------------------------------
create table if not exists public.budgets (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade default auth.uid(),
  category_id uuid not null references public.categories (id) on delete cascade,
  month       date not null check (extract(day from month) = 1),
  amount      numeric(14,2) not null check (amount > 0),
  created_at  timestamptz not null default now(),
  unique (user_id, category_id, month)
);

-- -----------------------------------------------------------------------------
-- contacts: people the user lends to or borrows from (by name, single user)
-- -----------------------------------------------------------------------------
create table if not exists public.contacts (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade default auth.uid(),
  name       text not null check (length(trim(name)) > 0),
  phone      text,
  note       text,
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- loans: lent (receivable) or borrowed (payable), optional simple interest
-- -----------------------------------------------------------------------------
create table if not exists public.loans (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users (id) on delete cascade default auth.uid(),
  contact_id    uuid not null references public.contacts (id) on delete restrict,
  direction     text not null check (direction in ('lent','borrowed')),
  principal     numeric(14,2) not null check (principal > 0),
  interest_rate numeric(6,2) not null default 0 check (interest_rate >= 0),
  start_date    date not null default current_date,
  due_date      date,
  status        text not null default 'active' check (status in ('active','settled')),
  note          text,
  created_at    timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- loan_payments: partial or full settlements against a loan
-- -----------------------------------------------------------------------------
create table if not exists public.loan_payments (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade default auth.uid(),
  loan_id    uuid not null references public.loans (id) on delete cascade,
  amount     numeric(14,2) not null check (amount > 0),
  paid_on    date not null default current_date,
  note       text,
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- networth_snapshots: one row per user per day (upserted by the app)
-- -----------------------------------------------------------------------------
create table if not exists public.networth_snapshots (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users (id) on delete cascade default auth.uid(),
  snapshot_date date not null default current_date,
  assets        numeric(14,2) not null,
  liabilities   numeric(14,2) not null,
  networth      numeric(14,2) not null,
  created_at    timestamptz not null default now(),
  unique (user_id, snapshot_date)
);

-- -----------------------------------------------------------------------------
-- Indexes for common per-user queries
-- -----------------------------------------------------------------------------
create index if not exists transactions_user_date_idx on public.transactions (user_id, occurred_on desc);
create index if not exists transactions_account_idx   on public.transactions (account_id);
create index if not exists loan_payments_loan_idx     on public.loan_payments (loan_id);
create index if not exists loans_contact_idx          on public.loans (contact_id);
create index if not exists accounts_user_idx          on public.accounts (user_id);
create index if not exists contacts_user_idx          on public.contacts (user_id);
create index if not exists loans_user_idx             on public.loans (user_id);
create index if not exists loan_payments_user_idx     on public.loan_payments (user_id);
create index if not exists transactions_category_idx  on public.transactions (category_id);
create index if not exists transactions_to_account_idx on public.transactions (to_account_id);
create index if not exists transactions_payment_method_idx on public.transactions (payment_method_id);
create index if not exists budgets_category_idx       on public.budgets (category_id);

-- -----------------------------------------------------------------------------
-- Grants: signed-in users may use the tables; RLS decides which rows.
-- Explicit so the file does not depend on Supabase default privileges.
-- The anon role gets nothing, so logged-out visitors can read no user data.
-- -----------------------------------------------------------------------------
grant usage on schema public to authenticated;
grant select, insert, update, delete on
  public.profiles,
  public.categories,
  public.accounts,
  public.transactions,
  public.contacts,
  public.loans,
  public.loan_payments,
  public.networth_snapshots,
  public.payment_methods,
  public.user_hidden_items,
  public.budgets
to authenticated;

-- -----------------------------------------------------------------------------
-- Row Level Security: every row is visible and writable only by its owner.
-- -----------------------------------------------------------------------------
alter table public.profiles           enable row level security;
alter table public.categories         enable row level security;
alter table public.accounts           enable row level security;
alter table public.transactions       enable row level security;
alter table public.contacts           enable row level security;
alter table public.loans              enable row level security;
alter table public.loan_payments      enable row level security;
alter table public.networth_snapshots enable row level security;
alter table public.payment_methods    enable row level security;
alter table public.user_hidden_items  enable row level security;
alter table public.budgets            enable row level security;

drop policy if exists "profiles_own" on public.profiles;
create policy "profiles_own" on public.profiles
  for all using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Categories: everyone sees system defaults (user_id is null) plus their own.
-- Only owners can change their own, non-system categories.
drop policy if exists "categories_select" on public.categories;
create policy "categories_select" on public.categories
  for select using (user_id is null or user_id = (select auth.uid()));

drop policy if exists "categories_insert" on public.categories;
create policy "categories_insert" on public.categories
  for insert with check (user_id = (select auth.uid()) and is_system = false);

drop policy if exists "categories_update" on public.categories;
create policy "categories_update" on public.categories
  for update using (user_id = (select auth.uid()) and is_system = false)
  with check (user_id = (select auth.uid()) and is_system = false);

drop policy if exists "categories_delete" on public.categories;
create policy "categories_delete" on public.categories
  for delete using (user_id = (select auth.uid()) and is_system = false);

drop policy if exists "accounts_own" on public.accounts;
create policy "accounts_own" on public.accounts
  for all using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists "contacts_own" on public.contacts;
create policy "contacts_own" on public.contacts
  for all using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists "loans_own" on public.loans;
create policy "loans_own" on public.loans
  for all using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists "loan_payments_own" on public.loan_payments;
create policy "loan_payments_own" on public.loan_payments
  for all using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists "networth_snapshots_own" on public.networth_snapshots;
create policy "networth_snapshots_own" on public.networth_snapshots
  for all using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Payment methods: everyone sees system defaults plus their own. Users may add,
-- rename, and delete only their own, non-system methods.
drop policy if exists "payment_methods_select" on public.payment_methods;
create policy "payment_methods_select" on public.payment_methods
  for select using (user_id is null or user_id = (select auth.uid()));

drop policy if exists "payment_methods_insert" on public.payment_methods;
create policy "payment_methods_insert" on public.payment_methods
  for insert with check (user_id = (select auth.uid()) and is_system = false);

drop policy if exists "payment_methods_update" on public.payment_methods;
create policy "payment_methods_update" on public.payment_methods
  for update using (user_id = (select auth.uid()) and is_system = false)
  with check (user_id = (select auth.uid()) and is_system = false);

drop policy if exists "payment_methods_delete" on public.payment_methods;
create policy "payment_methods_delete" on public.payment_methods
  for delete using (user_id = (select auth.uid()) and is_system = false);

-- Hidden items: owner only. Hiding a built-in item never changes it for others.
drop policy if exists "user_hidden_items_own" on public.user_hidden_items;
create policy "user_hidden_items_own" on public.user_hidden_items
  for all using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Budgets: owner only. The category must be a system category or the owner's own.
drop policy if exists "budgets_own" on public.budgets;
create policy "budgets_own" on public.budgets
  for all using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.categories c
      where c.id = category_id and (c.user_id is null or c.user_id = (select auth.uid())))
  );

-- Transactions must reference accounts the caller owns (blocks cross-user links).
drop policy if exists "transactions_own" on public.transactions;
create policy "transactions_own" on public.transactions
  for all using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.accounts a where a.id = account_id and a.user_id = (select auth.uid()))
    and (to_account_id is null or exists (
      select 1 from public.accounts a where a.id = to_account_id and a.user_id = (select auth.uid())))
    and (payment_method_id is null or exists (
      select 1 from public.payment_methods pm
      where pm.id = payment_method_id and (pm.user_id is null or pm.user_id = (select auth.uid()))))
  );

-- -----------------------------------------------------------------------------
-- Signup: create the profile row for every new auth user.
-- -----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- -----------------------------------------------------------------------------
-- System default categories (shared, protected from edit/delete by RLS).
-- Idempotent via the partial unique index above.
-- -----------------------------------------------------------------------------
-- -----------------------------------------------------------------------------
-- System defaults (shared, protected by RLS). Idempotent via partial unique
-- indexes, so re-running adds only new names and never duplicates.
-- -----------------------------------------------------------------------------
insert into public.categories (user_id, name, kind, is_system) values
  (null, 'Salary', 'income', true),
  (null, 'Business', 'income', true),
  (null, 'Freelance & Consulting', 'income', true),
  (null, 'Rental Income', 'income', true),
  (null, 'Interest on FD / RD', 'income', true),
  (null, 'Interest & Dividends', 'income', true),
  (null, 'Capital Gains', 'income', true),
  (null, 'Pension', 'income', true),
  (null, 'Bonus', 'income', true),
  (null, 'Commission & Incentives', 'income', true),
  (null, 'Tax Refund', 'income', true),
  (null, 'Cashback & Refunds', 'income', true),
  (null, 'Agricultural Income', 'income', true),
  (null, 'Gifts Received', 'income', true),
  (null, 'Other Income', 'income', true),
  (null, 'Groceries', 'expense', true),
  (null, 'Vegetables & Fruits', 'expense', true),
  (null, 'Milk & Dairy', 'expense', true),
  (null, 'Kirana & Provisions', 'expense', true),
  (null, 'Food & Dining', 'expense', true),
  (null, 'Eating Out', 'expense', true),
  (null, 'Food Delivery', 'expense', true),
  (null, 'Rent', 'expense', true),
  (null, 'Home Loan EMI', 'expense', true),
  (null, 'Society Maintenance', 'expense', true),
  (null, 'Property Tax', 'expense', true),
  (null, 'Home Repairs & Maintenance', 'expense', true),
  (null, 'Domestic Help', 'expense', true),
  (null, 'Electricity', 'expense', true),
  (null, 'Piped Gas / LPG', 'expense', true),
  (null, 'Water', 'expense', true),
  (null, 'Mobile & Internet', 'expense', true),
  (null, 'DTH & Cable', 'expense', true),
  (null, 'Utilities', 'expense', true),
  (null, 'Fuel', 'expense', true),
  (null, 'Cab & Auto', 'expense', true),
  (null, 'Metro & Bus', 'expense', true),
  (null, 'Tolls & FASTag', 'expense', true),
  (null, 'Parking', 'expense', true),
  (null, 'Vehicle Service', 'expense', true),
  (null, 'Travel & Tickets', 'expense', true),
  (null, 'Hotels & Stays', 'expense', true),
  (null, 'Transport', 'expense', true),
  (null, 'Car Loan EMI', 'expense', true),
  (null, 'Personal Loan EMI', 'expense', true),
  (null, 'Education Loan EMI', 'expense', true),
  (null, 'EMI & Loans', 'expense', true),
  (null, 'Doctor & Clinic', 'expense', true),
  (null, 'Medicines', 'expense', true),
  (null, 'Diagnostics & Lab', 'expense', true),
  (null, 'Health', 'expense', true),
  (null, 'Life Insurance Premium', 'expense', true),
  (null, 'Health Insurance Premium', 'expense', true),
  (null, 'Vehicle Insurance', 'expense', true),
  (null, 'Insurance', 'expense', true),
  (null, 'School & College Fees', 'expense', true),
  (null, 'Tuition & Coaching', 'expense', true),
  (null, 'Books & Stationery', 'expense', true),
  (null, 'Education', 'expense', true),
  (null, 'Kids Expenses', 'expense', true),
  (null, 'Pocket Money', 'expense', true),
  (null, 'Childcare & Creche', 'expense', true),
  (null, 'Elder Care', 'expense', true),
  (null, 'Clothing & Footwear', 'expense', true),
  (null, 'Personal Care & Salon', 'expense', true),
  (null, 'Gym & Fitness', 'expense', true),
  (null, 'Subscriptions', 'expense', true),
  (null, 'Entertainment', 'expense', true),
  (null, 'Hobbies', 'expense', true),
  (null, 'Pets', 'expense', true),
  (null, 'Shopping', 'expense', true),
  (null, 'Gifts Given', 'expense', true),
  (null, 'Festivals & Pooja', 'expense', true),
  (null, 'Weddings & Functions', 'expense', true),
  (null, 'Donations & Charity', 'expense', true),
  (null, 'SIP & Mutual Funds', 'expense', true),
  (null, 'Stocks & Shares', 'expense', true),
  (null, 'PPF / EPF / NPS', 'expense', true),
  (null, 'Fixed / Recurring Deposit', 'expense', true),
  (null, 'Gold & Jewellery', 'expense', true),
  (null, 'Chit Fund', 'expense', true),
  (null, 'Income Tax', 'expense', true),
  (null, 'GST & Indirect Tax', 'expense', true),
  (null, 'Professional Tax', 'expense', true),
  (null, 'Taxes', 'expense', true),
  (null, 'Office Rent', 'expense', true),
  (null, 'Business Expense', 'expense', true),
  (null, 'Salaries Paid', 'expense', true),
  (null, 'Bank Charges & Fees', 'expense', true),
  (null, 'Interest Paid', 'expense', true),
  (null, 'Late Fees & Penalties', 'expense', true),
  (null, 'Other Expense', 'expense', true)
on conflict (kind, name) where user_id is null do nothing;

insert into public.payment_methods (user_id, name, is_system) values
  (null, 'UPI', true),
  (null, 'Google Pay', true),
  (null, 'PhonePe', true),
  (null, 'Paytm', true),
  (null, 'Amazon Pay', true),
  (null, 'BHIM', true),
  (null, 'Cash', true),
  (null, 'Debit Card', true),
  (null, 'Credit Card', true),
  (null, 'RuPay Card', true),
  (null, 'Net Banking', true),
  (null, 'NEFT', true),
  (null, 'IMPS', true),
  (null, 'RTGS', true),
  (null, 'Cheque', true),
  (null, 'Demand Draft', true),
  (null, 'Auto-debit (NACH / ECS / SI)', true),
  (null, 'Bank Transfer', true),
  (null, 'Wallet (other)', true)
on conflict (name) where user_id is null do nothing;

-- -----------------------------------------------------------------------------
-- Record this version as applied.
-- -----------------------------------------------------------------------------
insert into public.schema_version (version, description)
values ('1.0.0', 'Initial schema'),
       ('1.1.0', 'Configurable categories and payment methods'),
       ('1.2.0', 'Budgets and subcategories'),
       ('1.3.0', 'Performance and RLS hygiene')
on conflict (version) do nothing;
