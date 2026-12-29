-- Raas Paisa — initial schema, RLS, signup trigger, default categories.
-- Apply in Supabase: Dashboard → SQL Editor → paste → Run (or `supabase db push`).
-- Mirrors db/schema.ts (Drizzle is the schema source of truth; keep both in sync).

-- ---------------------------------------------------------------------------
-- profiles: one row per auth user, created by trigger below
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  currency     text not null default 'INR',
  created_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- categories: system defaults (user_id is null, protected) + user-owned
-- ---------------------------------------------------------------------------
create table if not exists public.categories (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid references auth.users (id) on delete cascade default auth.uid(),
  name       text not null check (length(trim(name)) > 0),
  kind       text not null check (kind in ('income', 'expense')),
  is_system  boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, kind, name)
);

-- ---------------------------------------------------------------------------
-- accounts: bank/wallet/cash/investment/asset (holdings) and
-- credit_card/liability (amounts owed). Balances are derived from transactions.
-- ---------------------------------------------------------------------------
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

-- ---------------------------------------------------------------------------
-- transactions: income | expense | transfer (transfer uses to_account_id)
-- ---------------------------------------------------------------------------
create table if not exists public.transactions (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users (id) on delete cascade default auth.uid(),
  type          text not null check (type in ('income','expense','transfer')),
  amount        numeric(14,2) not null check (amount > 0),
  occurred_on   date not null default current_date,
  account_id    uuid not null references public.accounts (id) on delete cascade,
  to_account_id uuid references public.accounts (id) on delete cascade,
  category_id   uuid references public.categories (id) on delete set null,
  note          text,
  created_at    timestamptz not null default now(),
  check (
    (type = 'transfer' and to_account_id is not null and to_account_id <> account_id)
    or (type <> 'transfer' and to_account_id is null)
  )
);

-- ---------------------------------------------------------------------------
-- contacts: people the user lends to / borrows from (by name, single-user)
-- ---------------------------------------------------------------------------
create table if not exists public.contacts (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade default auth.uid(),
  name       text not null check (length(trim(name)) > 0),
  phone      text,
  note       text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- loans: lent (receivable) or borrowed (payable) with optional simple interest
-- ---------------------------------------------------------------------------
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

-- ---------------------------------------------------------------------------
-- loan_payments: partial or full settlements against a loan
-- ---------------------------------------------------------------------------
create table if not exists public.loan_payments (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade default auth.uid(),
  loan_id    uuid not null references public.loans (id) on delete cascade,
  amount     numeric(14,2) not null check (amount > 0),
  paid_on    date not null default current_date,
  note       text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- networth_snapshots: one row per user per day (upserted)
-- ---------------------------------------------------------------------------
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

-- ---------------------------------------------------------------------------
-- Indexes for the common per-user queries
-- ---------------------------------------------------------------------------
create index if not exists transactions_user_date_idx on public.transactions (user_id, occurred_on desc);
create index if not exists transactions_account_idx on public.transactions (account_id);
create index if not exists loan_payments_loan_idx on public.loan_payments (loan_id);
create index if not exists loans_contact_idx on public.loans (contact_id);

-- ---------------------------------------------------------------------------
-- Row Level Security: every row is visible/writable only by its owner.
-- ---------------------------------------------------------------------------
alter table public.profiles            enable row level security;
alter table public.categories          enable row level security;
alter table public.accounts            enable row level security;
alter table public.transactions        enable row level security;
alter table public.contacts            enable row level security;
alter table public.loans               enable row level security;
alter table public.loan_payments       enable row level security;
alter table public.networth_snapshots  enable row level security;

create policy "profiles_own" on public.profiles
  for all using (id = auth.uid()) with check (id = auth.uid());

-- Categories: everyone sees system defaults (user_id is null) plus their own.
-- Only owners can change their own, non-system categories.
create policy "categories_select" on public.categories
  for select using (user_id is null or user_id = auth.uid());
create policy "categories_insert" on public.categories
  for insert with check (user_id = auth.uid() and is_system = false);
create policy "categories_update" on public.categories
  for update using (user_id = auth.uid() and is_system = false)
  with check (user_id = auth.uid() and is_system = false);
create policy "categories_delete" on public.categories
  for delete using (user_id = auth.uid() and is_system = false);

create policy "accounts_own" on public.accounts
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "contacts_own" on public.contacts
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "loans_own" on public.loans
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "loan_payments_own" on public.loan_payments
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "networth_snapshots_own" on public.networth_snapshots
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Transactions must reference accounts the caller owns (blocks cross-user links).
create policy "transactions_own" on public.transactions
  for all using (user_id = auth.uid())
  with check (
    user_id = auth.uid()
    and exists (select 1 from public.accounts a where a.id = account_id and a.user_id = auth.uid())
    and (to_account_id is null or exists (
      select 1 from public.accounts a where a.id = to_account_id and a.user_id = auth.uid()))
  );

-- ---------------------------------------------------------------------------
-- Signup: create the profile row for every new auth user.
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1)));
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- System default categories (shared, protected from edit/delete by RLS).
-- ---------------------------------------------------------------------------
insert into public.categories (user_id, name, kind, is_system) values
  (null, 'Salary', 'income', true),
  (null, 'Business', 'income', true),
  (null, 'Interest & Dividends', 'income', true),
  (null, 'Gifts Received', 'income', true),
  (null, 'Other Income', 'income', true),
  (null, 'Groceries', 'expense', true),
  (null, 'Food & Dining', 'expense', true),
  (null, 'Rent', 'expense', true),
  (null, 'Utilities', 'expense', true),
  (null, 'Transport', 'expense', true),
  (null, 'Fuel', 'expense', true),
  (null, 'Shopping', 'expense', true),
  (null, 'Health', 'expense', true),
  (null, 'Education', 'expense', true),
  (null, 'Entertainment', 'expense', true),
  (null, 'EMI & Loans', 'expense', true),
  (null, 'Insurance', 'expense', true),
  (null, 'Taxes', 'expense', true),
  (null, 'Other Expense', 'expense', true)
on conflict do nothing;
