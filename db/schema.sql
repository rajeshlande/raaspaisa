-- Raas Paisa schema. Single source of truth. Schema version 0.31.0.
-- Apply in the Supabase SQL editor. Re-running is safe for new objects.

create extension if not exists pgcrypto;

create table if not exists public.accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  kind text not null check (kind in ('bank', 'cash', 'wallet', 'credit_card', 'investment', 'other')),
  opening_balance numeric(14,2) not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.contacts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  phone text,
  relation text check (relation in ('family', 'friend', 'colleague', 'other')),
  created_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  kind text not null check (kind in ('income', 'expense')),
  created_at timestamptz not null default now(),
  unique (user_id, name, kind)
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  account_id uuid not null references public.accounts (id) on delete cascade,
  category_id uuid references public.categories (id) on delete set null,
  kind text not null check (kind in ('income', 'expense')),
  amount numeric(14,2) not null check (amount > 0),
  occurred_on date not null default current_date,
  note text,
  created_at timestamptz not null default now()
);

create index if not exists accounts_user_id_idx on public.accounts (user_id);
create index if not exists contacts_user_id_idx on public.contacts (user_id);
create index if not exists categories_user_id_idx on public.categories (user_id);
create index if not exists transactions_user_date_idx on public.transactions (user_id, occurred_on desc);
create index if not exists transactions_account_id_idx on public.transactions (account_id);
create index if not exists transactions_category_id_idx on public.transactions (category_id);

alter table public.accounts enable row level security;
alter table public.contacts enable row level security;
alter table public.categories enable row level security;
alter table public.transactions enable row level security;

drop policy if exists "owner accounts" on public.accounts;
create policy "owner accounts" on public.accounts
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "owner contacts" on public.contacts;
create policy "owner contacts" on public.contacts
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "owner categories" on public.categories;
create policy "owner categories" on public.categories
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "owner transactions" on public.transactions;
create policy "owner transactions" on public.transactions
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Keeps the category kind consistent with the transaction kind.
create or replace function public.check_transaction_category()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.category_id is not null and not exists (
    select 1 from public.categories c
    where c.id = new.category_id and c.kind = new.kind and c.user_id = new.user_id
  ) then
    raise exception 'category does not match transaction kind or owner';
  end if;
  return new;
end;
$$;

drop trigger if exists transactions_category_check on public.transactions;
create trigger transactions_category_check
  before insert or update on public.transactions
  for each row execute function public.check_transaction_category();

-- Default categories for new users (Indian personal-finance set).
create or replace function public.seed_default_categories()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.categories (user_id, name, kind) values
    (new.id, 'Salary', 'income'),
    (new.id, 'Business', 'income'),
    (new.id, 'Interest', 'income'),
    (new.id, 'Refund', 'income'),
    (new.id, 'Cashback', 'income'),
    (new.id, 'Bonus', 'income'),
    (new.id, 'Reward points', 'income'),
    (new.id, 'Tax refund', 'income'),
    (new.id, 'GST refund', 'income'),
    (new.id, 'Insurance claim', 'income'),
    (new.id, 'Dividend', 'income'),
    (new.id, 'Groceries', 'expense'),
    (new.id, 'Rent', 'expense'),
    (new.id, 'EMI / Loans', 'expense'),
    (new.id, 'Utilities', 'expense'),
    (new.id, 'Transport', 'expense'),
    (new.id, 'Dining', 'expense'),
    (new.id, 'Medical', 'expense'),
    (new.id, 'Festivals', 'expense'),
    (new.id, 'Other', 'expense')
  on conflict do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_categories on auth.users;
create trigger on_auth_user_created_categories
  after insert on auth.users
  for each row execute function public.seed_default_categories();

-- Schema version marker, read by the app and by you when checking the setup.
create table if not exists public.schema_version (
  version text primary key
);

-- Lending (0.2.0): loans to or from a contact, and repayments against them.
create table if not exists public.loans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  contact_id uuid not null references public.contacts (id) on delete cascade,
  direction text not null check (direction in ('lent', 'borrowed')),
  principal numeric(14,2) not null check (principal > 0),
  given_on date not null default current_date,
  note text,
  created_at timestamptz not null default now()
);

create table if not exists public.loan_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  loan_id uuid not null references public.loans (id) on delete cascade,
  amount numeric(14,2) not null check (amount > 0),
  paid_on date not null default current_date,
  note text,
  created_at timestamptz not null default now()
);

create index if not exists loans_user_id_idx on public.loans (user_id);
create index if not exists loans_contact_id_idx on public.loans (contact_id);
create index if not exists loan_payments_user_id_idx on public.loan_payments (user_id);
create index if not exists loan_payments_loan_id_idx on public.loan_payments (loan_id);

alter table public.loans enable row level security;
alter table public.loan_payments enable row level security;

drop policy if exists "owner loans" on public.loans;
create policy "owner loans" on public.loans
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "owner loan payments" on public.loan_payments;
create policy "owner loan payments" on public.loan_payments
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

insert into public.schema_version (version) values ('0.1.0') on conflict do nothing;
insert into public.schema_version (version) values ('0.2.0') on conflict do nothing;

-- Due dates (0.3.0): optional due date on a loan, used for the overdue view.
alter table public.loans add column if not exists due_on date;

insert into public.schema_version (version) values ('0.3.0') on conflict do nothing;

-- Settlements (0.4.0): a loan can be closed for less than the amount owed.
-- A settlement row records the amount actually received; the rest is written off.
alter table public.loan_payments add column if not exists kind text not null default 'repayment';
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'loan_payments_kind_check') then
    alter table public.loan_payments add constraint loan_payments_kind_check check (kind in ('repayment', 'settlement'));
  end if;
end;
$$;

create unique index if not exists loan_payments_one_settlement
  on public.loan_payments (loan_id) where kind = 'settlement';

create or replace function public.check_loan_payment()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  principal_amount numeric;
  already_paid numeric;
begin
  select l.principal into principal_amount from public.loans l where l.id = new.loan_id;
  if exists (select 1 from public.loan_payments p where p.loan_id = new.loan_id and p.kind = 'settlement') then
    raise exception 'loan is already settled';
  end if;
  select coalesce(sum(p.amount), 0) into already_paid from public.loan_payments p where p.loan_id = new.loan_id;
  if already_paid + new.amount > principal_amount then
    raise exception 'payment exceeds the amount still owed';
  end if;
  return new;
end;
$$;

drop trigger if exists loan_payments_check on public.loan_payments;
create trigger loan_payments_check
  before insert on public.loan_payments
  for each row execute function public.check_loan_payment();

insert into public.schema_version (version) values ('0.4.0') on conflict do nothing;

-- Payment methods (0.5.0): how a transaction was paid (UPI, debit card, and so on).
create table if not exists public.payment_methods (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  created_at timestamptz not null default now(),
  unique (user_id, name)
);

create index if not exists payment_methods_user_id_idx on public.payment_methods (user_id);

alter table public.payment_methods enable row level security;

drop policy if exists "owner payment methods" on public.payment_methods;
create policy "owner payment methods" on public.payment_methods
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

alter table public.transactions add column if not exists payment_method_id uuid
  references public.payment_methods (id) on delete set null;
create index if not exists transactions_payment_method_id_idx on public.transactions (payment_method_id);

-- Default payment methods for new users, and for users who already exist.
create or replace function public.seed_default_payment_methods()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.payment_methods (user_id, name) values
    (new.id, 'UPI'),
    (new.id, 'Debit card'),
    (new.id, 'Credit card'),
    (new.id, 'Net banking'),
    (new.id, 'NEFT / IMPS'),
    (new.id, 'Cash'),
    (new.id, 'Cheque'),
    (new.id, 'Wallet')
  on conflict do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_payment_methods on auth.users;
create trigger on_auth_user_created_payment_methods
  after insert on auth.users
  for each row execute function public.seed_default_payment_methods();

insert into public.payment_methods (user_id, name)
select u.id, m.name
from auth.users u
cross join (values ('UPI'), ('Debit card'), ('Credit card'), ('Net banking'), ('NEFT / IMPS'), ('Cash'), ('Cheque'), ('Wallet')) as m(name)
on conflict do nothing;

insert into public.schema_version (version) values ('0.5.0') on conflict do nothing;

-- Credit card details (0.6.0): a credit card is an account of kind credit_card.
alter table public.accounts add column if not exists credit_limit numeric(14,2);
alter table public.accounts add column if not exists billing_day smallint;
alter table public.accounts add column if not exists due_day smallint;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'accounts_credit_limit_check') then
    alter table public.accounts add constraint accounts_credit_limit_check check (credit_limit is null or credit_limit > 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'accounts_billing_day_check') then
    alter table public.accounts add constraint accounts_billing_day_check check (billing_day is null or billing_day between 1 and 31);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'accounts_due_day_check') then
    alter table public.accounts add constraint accounts_due_day_check check (due_day is null or due_day between 1 and 31);
  end if;
end;
$$;

insert into public.schema_version (version) values ('0.6.0') on conflict do nothing;

-- Monthly budgets (0.7.0): one amount per expense category per month.
create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  category_id uuid not null references public.categories (id) on delete cascade,
  month date not null check (extract(day from month) = 1),
  amount numeric(14,2) not null check (amount > 0),
  created_at timestamptz not null default now(),
  unique (user_id, category_id, month)
);

create index if not exists budgets_user_id_idx on public.budgets (user_id);
create index if not exists budgets_category_id_idx on public.budgets (category_id);

alter table public.budgets enable row level security;

drop policy if exists "owner budgets" on public.budgets;
create policy "owner budgets" on public.budgets
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- A budget can only be set on an expense category that belongs to the same user.
create or replace function public.check_budget_category()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.categories c
    where c.id = new.category_id and c.kind = 'expense' and c.user_id = new.user_id
  ) then
    raise exception 'budget must be on an expense category you own';
  end if;
  return new;
end;
$$;

drop trigger if exists budgets_category_check on public.budgets;
create trigger budgets_category_check
  before insert or update on public.budgets
  for each row execute function public.check_budget_category();

insert into public.schema_version (version) values ('0.7.0') on conflict do nothing;

-- Transfers (0.8.0): money moved between two accounts of the same user.
-- A transfer row has account_id (from) and to_account_id (to). It is not income or expense.
alter table public.transactions add column if not exists to_account_id uuid
  references public.accounts (id) on delete cascade;

alter table public.transactions drop constraint if exists transactions_kind_check;
alter table public.transactions add constraint transactions_kind_check
  check (kind in ('income', 'expense', 'transfer'));

alter table public.transactions drop constraint if exists transactions_transfer_check;
alter table public.transactions add constraint transactions_transfer_check
  check (
    (kind = 'transfer' and to_account_id is not null and to_account_id <> account_id)
    or (kind <> 'transfer' and to_account_id is null)
  );

create index if not exists transactions_to_account_id_idx on public.transactions (to_account_id);

-- Both accounts of a transfer must belong to the same user as the transaction.
create or replace function public.check_transfer_accounts()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.kind = 'transfer' and not exists (
    select 1 from public.accounts a
    where a.id = new.to_account_id and a.user_id = new.user_id
  ) then
    raise exception 'transfer destination must be an account you own';
  end if;
  return new;
end;
$$;

drop trigger if exists transactions_transfer_accounts on public.transactions;
create trigger transactions_transfer_accounts
  before insert or update on public.transactions
  for each row execute function public.check_transfer_accounts();

insert into public.schema_version (version) values ('0.8.0') on conflict do nothing;

-- Two-level categories (0.9.0): a subcategory points at a main category.
-- Only two levels: a main category has no parent, and a subcategory cannot have children.
alter table public.categories add column if not exists parent_id uuid
  references public.categories (id) on delete cascade;
create index if not exists categories_parent_id_idx on public.categories (parent_id);

create or replace function public.check_category_parent()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  parent_row public.categories%rowtype;
begin
  if new.parent_id is null then
    return new;
  end if;
  if new.parent_id = new.id then
    raise exception 'a category cannot be its own parent';
  end if;
  select * into parent_row from public.categories where id = new.parent_id;
  if not found or parent_row.user_id <> new.user_id then
    raise exception 'parent category must be one you own';
  end if;
  if parent_row.kind <> new.kind then
    raise exception 'subcategory must be the same kind as its main category';
  end if;
  if parent_row.parent_id is not null then
    raise exception 'categories have only two levels';
  end if;
  if exists (select 1 from public.categories c where c.parent_id = new.id) then
    raise exception 'a category with subcategories cannot become a subcategory';
  end if;
  return new;
end;
$$;

drop trigger if exists categories_parent_check on public.categories;
create trigger categories_parent_check
  before insert or update on public.categories
  for each row execute function public.check_category_parent();

insert into public.schema_version (version) values ('0.9.0') on conflict do nothing;

-- Hardening (0.10.0), following the Supabase Postgres best practices.
-- Security-definer seed functions are trigger-only; they must not be callable through the API.
revoke execute on function public.seed_default_categories() from public, anon, authenticated;
revoke execute on function public.seed_default_payment_methods() from public, anon, authenticated;

-- Budget screens filter by user and month, so index that pair.
create index if not exists budgets_user_id_month_idx on public.budgets (user_id, month);

-- Anonymous visitors never read or write user data. Policies only allow authenticated users.
revoke all on public.accounts, public.contacts, public.categories, public.transactions,
  public.payment_methods, public.loans, public.loan_payments, public.budgets from anon;

insert into public.schema_version (version) values ('0.10.0') on conflict do nothing;

-- Versioning (0.11.0): the app reads schema_version to compare with the schema it expects.
-- Signed-in users may read it; anonymous visitors may not. Only the SQL editor writes it.
alter table public.schema_version enable row level security;
drop policy if exists schema_version_read on public.schema_version;
create policy schema_version_read on public.schema_version
  for select to authenticated using (true);
revoke all on public.schema_version from anon;
revoke insert, update, delete on public.schema_version from authenticated;

insert into public.schema_version (version) values ('0.11.0') on conflict do nothing;

-- Ownership of references (0.12.0): a row may only point at records owned by the same user.
-- Each check compares user_id on the referenced row with the row being written. The explicit
-- comparison also holds in the SQL editor, where row level security does not apply.
create or replace function public.check_transaction_refs()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.accounts a
    where a.id = new.account_id and a.user_id = new.user_id
  ) then
    raise exception 'account must belong to you';
  end if;
  if new.payment_method_id is not null and not exists (
    select 1 from public.payment_methods pm
    where pm.id = new.payment_method_id and pm.user_id = new.user_id
  ) then
    raise exception 'payment method must belong to you';
  end if;
  return new;
end;
$$;

drop trigger if exists transactions_refs_check on public.transactions;
create trigger transactions_refs_check
  before insert or update on public.transactions
  for each row execute function public.check_transaction_refs();

create or replace function public.check_loan_refs()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.contacts c
    where c.id = new.contact_id and c.user_id = new.user_id
  ) then
    raise exception 'contact must belong to you';
  end if;
  return new;
end;
$$;

drop trigger if exists loans_refs_check on public.loans;
create trigger loans_refs_check
  before insert or update on public.loans
  for each row execute function public.check_loan_refs();

create or replace function public.check_loan_payment_owner()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.loans l
    where l.id = new.loan_id and l.user_id = new.user_id
  ) then
    raise exception 'loan must belong to you';
  end if;
  return new;
end;
$$;

drop trigger if exists loan_payments_owner_check on public.loan_payments;
create trigger loan_payments_owner_check
  before insert or update on public.loan_payments
  for each row execute function public.check_loan_payment_owner();

insert into public.schema_version (version) values ('0.12.0') on conflict do nothing;

-- Pasted bank messages (0.13.0). The user copies an email or SMS in; the app reads it into a draft.
-- A row is visible only to its owner. A row can only link to records the same user owns.
create table if not exists public.pending_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  source text not null check (source in ('email', 'sms')),
  raw_text text not null check (char_length(raw_text) between 1 and 5000),
  draft jsonb not null default '{}'::jsonb,
  status text not null default 'pending' check (status in ('pending', 'linked', 'added', 'ignored')),
  account_id uuid references public.accounts (id) on delete set null,
  matched_transaction_id uuid references public.transactions (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists pending_messages_user_id_idx on public.pending_messages (user_id, created_at desc);
create index if not exists pending_messages_account_id_idx on public.pending_messages (account_id);
create index if not exists pending_messages_matched_transaction_id_idx on public.pending_messages (matched_transaction_id);

alter table public.pending_messages enable row level security;

drop policy if exists "owner pending_messages" on public.pending_messages;
create policy "owner pending_messages" on public.pending_messages
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Anonymous visitors never read or write pasted messages.
revoke all on public.pending_messages from anon;

create or replace function public.check_pending_message_refs()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.account_id is not null and not exists (
    select 1 from public.accounts a
    where a.id = new.account_id and a.user_id = new.user_id
  ) then
    raise exception 'account must belong to you';
  end if;
  if new.matched_transaction_id is not null and not exists (
    select 1 from public.transactions t
    where t.id = new.matched_transaction_id and t.user_id = new.user_id
  ) then
    raise exception 'transaction must belong to you';
  end if;
  return new;
end;
$$;

drop trigger if exists pending_messages_refs_check on public.pending_messages;
create trigger pending_messages_refs_check
  before insert or update on public.pending_messages
  for each row execute function public.check_pending_message_refs();

insert into public.schema_version (version) values ('0.13.0') on conflict do nothing;

-- Refunds, cashback and reward redemptions (0.14.0).
-- An income row with refund_of_id reduces the cost of the expense it points to. It is not income.
alter table public.transactions add column if not exists refund_of_id uuid references public.transactions (id) on delete set null;
create index if not exists transactions_refund_of_id_idx on public.transactions (refund_of_id);

-- Add the new income categories for existing users. Skipped if they already exist.
insert into public.categories (user_id, name, kind)
select u.id, c.name, 'income'
from auth.users u
cross join (values
  ('Refund'), ('Cashback'), ('Bonus'), ('Reward points'),
  ('Tax refund'), ('GST refund'), ('Insurance claim'), ('Dividend')
) as c(name)
on conflict do nothing;

create or replace function public.check_refund_link()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  original record;
begin
  if new.refund_of_id is null then
    return new;
  end if;
  if new.kind <> 'income' then
    raise exception 'only income can refund a purchase';
  end if;
  select t.id, t.kind, t.user_id into original
  from public.transactions t
  where t.id = new.refund_of_id;
  if original.id is null or original.user_id <> new.user_id then
    raise exception 'refunded transaction must belong to you';
  end if;
  if original.kind <> 'expense' then
    raise exception 'a refund can only point to an expense';
  end if;
  if original.id = new.id then
    raise exception 'a transaction cannot refund itself';
  end if;
  return new;
end;
$$;

drop trigger if exists transactions_refund_check on public.transactions;
create trigger transactions_refund_check
  before insert or update on public.transactions
  for each row execute function public.check_refund_link();

-- Reward points ledger (0.14.0). Points earned on a card, and redemptions that were turned into a credit.
create table if not exists public.reward_points (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  account_id uuid not null references public.accounts (id) on delete cascade,
  kind text not null check (kind in ('earn', 'redeem')),
  points integer not null check (points > 0),
  rupee_value numeric(14,2) check (rupee_value is null or rupee_value >= 0),
  occurred_on date not null default current_date,
  note text check (note is null or char_length(note) <= 200),
  transaction_id uuid references public.transactions (id) on delete set null,
  created_at timestamptz not null default now(),
  check ((kind = 'earn' and rupee_value is null) or (kind = 'redeem' and rupee_value is not null))
);

create index if not exists reward_points_user_id_idx on public.reward_points (user_id, occurred_on desc);
create index if not exists reward_points_account_id_idx on public.reward_points (account_id);

alter table public.reward_points enable row level security;

drop policy if exists "owner reward_points" on public.reward_points;
create policy "owner reward_points" on public.reward_points
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

revoke all on public.reward_points from anon;

create or replace function public.check_reward_point_refs()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.accounts a where a.id = new.account_id and a.user_id = new.user_id
  ) then
    raise exception 'account must belong to you';
  end if;
  if new.transaction_id is not null and not exists (
    select 1 from public.transactions t where t.id = new.transaction_id and t.user_id = new.user_id
  ) then
    raise exception 'transaction must belong to you';
  end if;
  return new;
end;
$$;

drop trigger if exists reward_points_refs_check on public.reward_points;
create trigger reward_points_refs_check
  before insert or update on public.reward_points
  for each row execute function public.check_reward_point_refs();

insert into public.schema_version (version) values ('0.14.0') on conflict do nothing;

-- Bank and card network on accounts (0.15.0). Both optional. They only choose the logo tile on the Accounts screen.
alter table public.accounts add column if not exists bank text;
alter table public.accounts add column if not exists card_network text;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'accounts_bank_check') then
    alter table public.accounts add constraint accounts_bank_check check (bank is null or char_length(bank) between 1 and 60);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'accounts_card_network_check') then
    alter table public.accounts add constraint accounts_card_network_check check (card_network is null or card_network in ('visa', 'mastercard', 'rupay', 'amex', 'other'));
  end if;
end $$;

insert into public.schema_version (version) values ('0.15.0') on conflict do nothing;

-- Subscriptions and recurring payments (0.16.0). Digital, telecom, utilities, insurance, rent and SIPs.
-- The base price and GST are stored separately. A paid renewal is an expense transaction linked here.
create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  provider text check (provider is null or char_length(provider) between 1 and 60),
  category text not null default 'digital' check (category in ('digital', 'telecom', 'utility', 'insurance', 'rent', 'investment', 'other')),
  base_amount numeric(14,2) not null check (base_amount > 0),
  gst_amount numeric(14,2) not null default 0 check (gst_amount >= 0),
  cycle text not null check (cycle in ('monthly', 'quarterly', 'half_yearly', 'yearly')),
  next_due date not null,
  account_id uuid references public.accounts (id) on delete set null,
  status text not null default 'active' check (status in ('active', 'paused', 'cancelled')),
  cancel_by date,
  notes text check (notes is null or char_length(notes) <= 200),
  created_at timestamptz not null default now()
);

create index if not exists subscriptions_user_id_idx on public.subscriptions (user_id, next_due);
create index if not exists subscriptions_account_id_idx on public.subscriptions (account_id);

alter table public.subscriptions enable row level security;

drop policy if exists "owner subscriptions" on public.subscriptions;
create policy "owner subscriptions" on public.subscriptions
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

revoke all on public.subscriptions from anon;

create or replace function public.check_subscription_refs()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.account_id is not null and not exists (
    select 1 from public.accounts a where a.id = new.account_id and a.user_id = new.user_id
  ) then
    raise exception 'account must belong to you';
  end if;
  return new;
end;
$$;

drop trigger if exists subscriptions_refs_check on public.subscriptions;
create trigger subscriptions_refs_check
  before insert or update on public.subscriptions
  for each row execute function public.check_subscription_refs();

-- A transaction can be linked to one subscription. Only expenses can be linked.
alter table public.transactions add column if not exists subscription_id uuid references public.subscriptions (id) on delete set null;
create index if not exists transactions_subscription_id_idx on public.transactions (subscription_id);

create or replace function public.check_transaction_subscription()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.subscription_id is not null then
    if new.kind <> 'expense' then
      raise exception 'only an expense can be linked to a subscription';
    end if;
    if not exists (
      select 1 from public.subscriptions s where s.id = new.subscription_id and s.user_id = new.user_id
    ) then
      raise exception 'subscription must belong to you';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists transactions_subscription_check on public.transactions;
create trigger transactions_subscription_check
  before insert or update on public.transactions
  for each row execute function public.check_transaction_subscription();

insert into public.schema_version (version) values ('0.16.0') on conflict do nothing;

-- Investment tracker (0.17.0). Values are entered by hand in phase 1. Prices can be fetched later.
create table if not exists public.investments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  kind text not null check (kind in ('stock', 'etf', 'reit', 'invit', 'mutual_fund', 'sip', 'elss', 'bond', 'fd', 'rd', 'corporate_deposit', 'ppf', 'nps', 'frsb', 'scss', 'pomis', 'gold', 'sgb', 'other')),
  symbol text check (symbol is null or char_length(symbol) between 1 and 40),
  account_id uuid references public.accounts (id) on delete set null,
  invested numeric(14,2) not null check (invested >= 0),
  units numeric(18,4) check (units is null or units >= 0),
  current_value numeric(14,2) check (current_value is null or current_value >= 0),
  value_as_of date,
  rate numeric(6,3) check (rate is null or (rate >= 0 and rate <= 100)),
  monthly_amount numeric(14,2) check (monthly_amount is null or monthly_amount > 0),
  started_on date not null default current_date,
  maturity_on date,
  status text not null default 'active' check (status in ('active', 'matured', 'sold')),
  notes text check (notes is null or char_length(notes) <= 200),
  created_at timestamptz not null default now()
);

create index if not exists investments_user_id_idx on public.investments (user_id, started_on desc);
create index if not exists investments_account_id_idx on public.investments (account_id);

alter table public.investments enable row level security;

drop policy if exists "owner investments" on public.investments;
create policy "owner investments" on public.investments
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

revoke all on public.investments from anon;

create or replace function public.check_investment_refs()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.account_id is not null and not exists (
    select 1 from public.accounts a where a.id = new.account_id and a.user_id = new.user_id
  ) then
    raise exception 'account must belong to you';
  end if;
  return new;
end;
$$;

drop trigger if exists investments_refs_check on public.investments;
create trigger investments_refs_check
  before insert or update on public.investments
  for each row execute function public.check_investment_refs();

insert into public.schema_version (version) values ('0.17.0') on conflict do nothing;

-- Account type and last digits (0.18.0). Type separates savings, current and similar bank accounts.
-- Last digits (up to 6, optional) tell apart accounts or cards from the same bank and type. Display only.
alter table public.accounts add column if not exists account_type text;
alter table public.accounts add column if not exists last_digits text;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'accounts_account_type_check') then
    alter table public.accounts add constraint accounts_account_type_check
      check (account_type is null or account_type in ('savings', 'current', 'salary', 'nre', 'nro', 'other'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'accounts_last_digits_check') then
    alter table public.accounts add constraint accounts_last_digits_check
      check (last_digits is null or last_digits ~ '^[0-9]{1,6}$');
  end if;
end $$;

insert into public.schema_version (version) values ('0.18.0') on conflict do nothing;

-- Budgets for a year or a custom date range (0.19.0). Monthly budgets keep their month and now also
-- store their start and end dates, so every budget has the same shape. A year or range has no month.
alter table public.budgets add column if not exists period text not null default 'month';
alter table public.budgets add column if not exists start_on date;
alter table public.budgets add column if not exists end_on date;
alter table public.budgets alter column month drop not null;

update public.budgets
  set start_on = month,
      end_on = ((month + interval '1 month')::date - 1)
  where start_on is null and month is not null;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'budgets_period_check') then
    alter table public.budgets add constraint budgets_period_check
      check (period in ('month', 'year', 'custom'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'budgets_range_check') then
    alter table public.budgets add constraint budgets_range_check
      check (start_on is not null and end_on is not null and start_on <= end_on);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'budgets_month_period_check') then
    alter table public.budgets add constraint budgets_month_period_check
      check (period <> 'month' or (month is not null and month = start_on
        and extract(day from start_on) = 1 and end_on = ((start_on + interval '1 month')::date - 1)));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'budgets_period_key') then
    alter table public.budgets add constraint budgets_period_key
      unique (user_id, category_id, period, start_on, end_on);
  end if;
end $$;

create index if not exists budgets_user_period_idx on public.budgets (user_id, period, start_on);

insert into public.schema_version (version) values ('0.19.0') on conflict do nothing;

-- Card statement and card look (0.20.0). The last statement amount and date show as the card's bill.
-- The colour only changes how the card is drawn. All three are optional or have a default.
alter table public.accounts add column if not exists statement_amount numeric(14,2);
alter table public.accounts add column if not exists statement_date date;
alter table public.accounts add column if not exists card_colour text not null default 'blue';

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'accounts_statement_amount_check') then
    alter table public.accounts add constraint accounts_statement_amount_check
      check (statement_amount is null or statement_amount >= 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'accounts_card_colour_check') then
    alter table public.accounts add constraint accounts_card_colour_check
      check (card_colour in ('blue', 'teal', 'violet', 'rose', 'graphite'));
  end if;
end $$;

insert into public.schema_version (version) values ('0.20.0') on conflict do nothing;

-- Needs, wants and savings (0.21.0). A main expense category can be a Need, a Want or Savings / investment.
-- Subcategories use their main category's bucket. Null means no bucket.
alter table public.categories add column if not exists bucket text;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'categories_bucket_check') then
    alter table public.categories add constraint categories_bucket_check
      check (bucket is null or bucket in ('need', 'want', 'savings'));
  end if;
end $$;

insert into public.schema_version (version) values ('0.21.0') on conflict do nothing;

-- Credit card co-brand partner and a wider colour palette (0.22.0).
-- Statement and due dates are now calculated from billing_day and due_day, so statement_date is no longer written.
alter table public.accounts add column if not exists cobrand_partner text;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'accounts_cobrand_partner_check') then
    alter table public.accounts add constraint accounts_cobrand_partner_check
      check (cobrand_partner is null or char_length(cobrand_partner) <= 60);
  end if;
end $$;

alter table public.accounts drop constraint if exists accounts_card_colour_check;
alter table public.accounts add constraint accounts_card_colour_check
  check (card_colour in ('blue', 'navy', 'teal', 'green', 'olive', 'yellow', 'orange', 'red', 'rose', 'pink', 'violet', 'purple', 'brown', 'graphite', 'silver'));

insert into public.schema_version (version) values ('0.22.0') on conflict do nothing;

-- Share a bank's credit limit (0.23.0). On by default. A card with this off keeps its own limit.
alter table public.accounts add column if not exists share_limit boolean not null default true;

insert into public.schema_version (version) values ('0.23.0') on conflict do nothing;

-- Annual maintenance charge (AMC) for credit cards (0.24.0).
-- amc_amount is the yearly charge as entered (including GST). amc_date is the renewal date; the year is ignored.
-- amc_waiver_spend is the spend in a cycle that waives the AMC. Null means no spend waiver.
alter table public.accounts add column if not exists amc_amount numeric(14,2);
alter table public.accounts add column if not exists amc_date date;
alter table public.accounts add column if not exists amc_waiver_spend numeric(14,2);

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'accounts_amc_amount_check') then
    alter table public.accounts add constraint accounts_amc_amount_check check (amc_amount is null or amc_amount >= 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'accounts_amc_waiver_spend_check') then
    alter table public.accounts add constraint accounts_amc_waiver_spend_check check (amc_waiver_spend is null or amc_waiver_spend >= 0);
  end if;
end $$;

insert into public.schema_version (version) values ('0.24.0') on conflict do nothing;

-- AMC before GST plus GST percent (0.25.0). amc_amount is now the fee before GST; the total is amc_amount * (1 + amc_gst_percent / 100).
-- Existing rows default to 0 because their amc_amount already includes GST.
alter table public.accounts add column if not exists amc_gst_percent numeric(5,2) not null default 0;

insert into public.schema_version (version) values ('0.25.0') on conflict do nothing;

-- Free trials for subscriptions (0.26.0). A trial has an end date and may have no price yet.
-- Outside a trial the price must be above zero, as before.
alter table public.subscriptions add column if not exists trial_ends_on date;
alter table public.subscriptions drop constraint if exists subscriptions_base_amount_check;
alter table public.subscriptions add constraint subscriptions_base_amount_check
  check (base_amount >= 0 and (base_amount > 0 or trial_ends_on is not null));

insert into public.schema_version (version) values ('0.26.0') on conflict do nothing;

-- Needs / Wants / Savings & Investment split (0.27.0). One row per user: each value is a percent of income.
-- The three values must add up to 100. Saved on the account, so every device sees the same split.
create table if not exists public.budget_splits (
  user_id uuid primary key references auth.users (id) on delete cascade,
  need numeric(5,2) not null default 50 check (need >= 0 and need <= 100),
  want numeric(5,2) not null default 30 check (want >= 0 and want <= 100),
  savings numeric(5,2) not null default 20 check (savings >= 0 and savings <= 100),
  updated_at timestamptz not null default now(),
  constraint budget_splits_total_check check (need + want + savings = 100)
);

alter table public.budget_splits enable row level security;

drop policy if exists "owner budget splits" on public.budget_splits;
create policy "owner budget splits" on public.budget_splits
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

revoke all on public.budget_splits from anon;

insert into public.schema_version (version) values ('0.27.0') on conflict do nothing;

-- Currency per account (0.28.0). Amounts are stored as numbers; the currency only changes how they are shown.
-- Totals across different currencies are not converted.
alter table public.accounts add column if not exists currency text not null default 'INR';

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'accounts_currency_check') then
    alter table public.accounts add constraint accounts_currency_check check (currency in ('INR', 'USD', 'EUR', 'GBP', 'AED', 'SGD'));
  end if;
end $$;

insert into public.schema_version (version) values ('0.28.0') on conflict do nothing;

-- Live prices for investments (0.29.0). Mutual funds use scheme_code (the AMFI scheme code, digits only).
-- Stocks, ETFs, REITs and InvITs use symbol (a Yahoo Finance symbol such as RELIANCE.NS). Prices are fetched
-- by the quotes Edge Function. last_price is per unit; price_date is the NAV or market date; last_price_at is when the app saved it.
alter table public.investments add column if not exists scheme_code text;
alter table public.investments add column if not exists last_price numeric(18,4);
alter table public.investments add column if not exists price_date date;
alter table public.investments add column if not exists last_price_at timestamptz;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'investments_scheme_code_check') then
    alter table public.investments add constraint investments_scheme_code_check
      check (scheme_code is null or scheme_code ~ '^[0-9]{1,10}$');
  end if;
  if not exists (select 1 from pg_constraint where conname = 'investments_last_price_check') then
    alter table public.investments add constraint investments_last_price_check
      check (last_price is null or last_price >= 0);
  end if;
end $$;

insert into public.schema_version (version) values ('0.29.0') on conflict do nothing;

-- Demat and trading accounts for Indian depositories (0.30.0). An investment account can be a demat or trading
-- account and names its depository (NSDL or CDSL). Its last digits are the client ID. Display only.
alter table public.accounts add column if not exists depository text;

do $$
begin
  if exists (select 1 from pg_constraint where conname = 'accounts_account_type_check') then
    alter table public.accounts drop constraint accounts_account_type_check;
  end if;
  alter table public.accounts add constraint accounts_account_type_check
    check (account_type is null or account_type in ('savings', 'current', 'salary', 'nre', 'nro', 'other', 'demat', 'trading'));
  if not exists (select 1 from pg_constraint where conname = 'accounts_depository_check') then
    alter table public.accounts add constraint accounts_depository_check
      check (depository is null or depository in ('NSDL', 'CDSL'));
  end if;
end $$;

insert into public.schema_version (version) values ('0.30.0') on conflict do nothing;

-- Broker for a demat or trading account (0.31.0). Free text with suggestions in the app (Zerodha, Upstox, ...). Display only.
alter table public.accounts add column if not exists broker text;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'accounts_broker_check') then
    alter table public.accounts add constraint accounts_broker_check
      check (broker is null or length(broker) <= 60);
  end if;
end $$;

insert into public.schema_version (version) values ('0.31.0') on conflict do nothing;
