import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { compareVersions } from '../lib/version';
import type { CardColour } from '../lib/cardLook';

export type AccountKind = 'bank' | 'cash' | 'wallet' | 'credit_card' | 'investment' | 'other';
export type Relation = 'family' | 'friend' | 'colleague' | 'other';
export type TxKind = 'income' | 'expense';

export type CardNetwork = 'visa' | 'mastercard' | 'rupay' | 'amex' | 'other';
export interface Account { id: string; name: string; kind: AccountKind; currency: string; opening_balance: number; credit_limit: number | null; billing_day: number | null; due_day: number | null; bank: string | null; card_network: CardNetwork | null; account_type: string | null; last_digits: string | null; statement_amount: number | null; statement_date: string | null; card_colour: CardColour; cobrand_partner: string | null; share_limit: boolean; amc_amount: number | null; amc_gst_percent: number; amc_date: string | null; amc_waiver_spend: number | null; depository: string | null; broker: string | null }
export interface Contact { id: string; name: string; phone: string | null; relation: Relation | null }
export type CategoryBucket = 'need' | 'want' | 'savings';
export interface Category { id: string; name: string; kind: TxKind; parent_id: string | null; bucket: CategoryBucket | null }
export interface Transaction {
  id: string;
  account_id: string;
  to_account_id: string | null;
  category_id: string | null;
  payment_method_id: string | null;
  kind: TxKind | 'transfer';
  amount: number;
  occurred_on: string;
  note: string | null;
  refund_of_id: string | null;
  subscription_id: string | null;
}

function unwrap<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

export function useAccounts() {
  return useQuery({
    queryKey: ['accounts'],
    queryFn: async () =>
      unwrap<Account[]>(await supabase.from('accounts').select('id,name,kind,currency,opening_balance,credit_limit,billing_day,due_day,bank,card_network,account_type,last_digits,statement_amount,statement_date,card_colour,cobrand_partner,share_limit,amc_amount,amc_gst_percent,amc_date,amc_waiver_spend,depository,broker').order('name')),
  });
}

export function useContacts() {
  return useQuery({
    queryKey: ['contacts'],
    queryFn: async () =>
      unwrap<Contact[]>(await supabase.from('contacts').select('id,name,phone,relation').order('name')),
  });
}

/** Highest schema version recorded in the database, or null if none. */
export function useDatabaseSchemaVersion() {
  return useQuery({
    queryKey: ['schema-version'],
    queryFn: async () => {
      const rows = unwrap<{ version: string }[]>(await supabase.from('schema_version').select('version'));
      const versions = rows.map((r) => r.version).sort(compareVersions);
      return versions.at(-1) ?? null;
    },
  });
}

export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: async () => unwrap<Category[]>(await supabase.from('categories').select('id,name,kind,parent_id,bucket').order('name')),
  });
}

export function useTransactions() {
  return useQuery({
    queryKey: ['transactions'],
    queryFn: async () =>
      unwrap<Transaction[]>(
        await supabase
          .from('transactions')
          .select('id,account_id,to_account_id,category_id,payment_method_id,kind,amount,occurred_on,note,refund_of_id,subscription_id')
          .order('occurred_on', { ascending: false })
          .order('created_at', { ascending: false })
          .limit(200),
      ),
  });
}

export function useCreateMutation<T extends object>(table: string, keys: string[]) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (values: T) => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error('Not signed in');
      unwrap(await supabase.from(table).insert({ ...values, user_id: auth.user.id }).select().single());
    },
    onSuccess: () => keys.forEach((k) => qc.invalidateQueries({ queryKey: [k] })),
  });
}

export function useDeleteMutation(table: string, keys: string[]) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      unwrap(await supabase.from(table).delete().eq('id', id));
    },
    onSuccess: () => keys.forEach((k) => qc.invalidateQueries({ queryKey: [k] })),
  });
}

export function useTransactionsSince(fromDate: string) {
  return useQuery({
    queryKey: ['transactions', 'since', fromDate],
    queryFn: async () =>
      unwrap<Transaction[]>(
        await supabase
          .from('transactions')
          .select('id,account_id,to_account_id,category_id,payment_method_id,kind,amount,occurred_on,note,refund_of_id,subscription_id')
          .gte('occurred_on', fromDate)
          .order('occurred_on', { ascending: false })
          .limit(5000),
      ),
  });
}

export type LoanDirection = 'lent' | 'borrowed';
export interface Loan { id: string; contact_id: string; direction: LoanDirection; principal: number; given_on: string; due_on: string | null; note: string | null }
export interface LoanPayment { id: string; loan_id: string; amount: number; paid_on: string; kind: 'repayment' | 'settlement' }

export function useLoans() {
  return useQuery({
    queryKey: ['loans'],
    queryFn: async () =>
      unwrap<Loan[]>(await supabase.from('loans').select('id,contact_id,direction,principal,given_on,due_on,note').order('given_on', { ascending: false })),
  });
}

export function useLoanPayments() {
  return useQuery({
    queryKey: ['loan_payments'],
    queryFn: async () =>
      unwrap<LoanPayment[]>(await supabase.from('loan_payments').select('id,loan_id,amount,paid_on,kind').order('paid_on', { ascending: false })),
  });
}

export interface TxSummaryRow { account_id: string; to_account_id: string | null; kind: TxKind | 'transfer'; amount: number; occurred_on: string }

/** Every transaction's account, kind and amount, fetched in pages (PostgREST returns at most 1000 rows per request). */
export function useAccountTotals() {
  return useQuery({
    queryKey: ['transactions', 'account-totals'],
    queryFn: async () => {
      const page = 1000;
      const rows: TxSummaryRow[] = [];
      for (let from = 0; ; from += page) {
        const batch = unwrap<TxSummaryRow[]>(
          await supabase.from('transactions').select('account_id,to_account_id,kind,amount,occurred_on').order('id').range(from, from + page - 1),
        );
        rows.push(...batch.map((r) => ({ ...r, amount: Number(r.amount) })));
        if (batch.length < page) break;
      }
      return rows;
    },
  });
}

export function useUpdateMutation<T extends object>(table: string, keys: string[]) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, values }: { id: string; values: T }) => {
      unwrap(await supabase.from(table).update(values).eq('id', id));
    },
    onSuccess: () => keys.forEach((k) => qc.invalidateQueries({ queryKey: [k] })),
  });
}

export interface PaymentMethod { id: string; name: string }

export function usePaymentMethods() {
  return useQuery({
    queryKey: ['payment_methods'],
    queryFn: async () =>
      unwrap<PaymentMethod[]>(await supabase.from('payment_methods').select('id,name').order('name')),
  });
}

export interface Budget { id: string; category_id: string; period: 'month' | 'year' | 'custom'; start_on: string; end_on: string; month: string | null; amount: number }

/** Budgets whose window is exactly this one (a month, a calendar year, or a custom range). */
export function useBudgets(w: { period: string; start: string; end: string }) {
  return useQuery({
    queryKey: ['budgets', w.period, w.start, w.end],
    queryFn: async () =>
      unwrap<Budget[]>(
        await supabase
          .from('budgets')
          .select('id,category_id,period,start_on,end_on,month,amount')
          .eq('period', w.period)
          .eq('start_on', w.start)
          .eq('end_on', w.end),
      ),
  });
}

/** The Needs / Wants / Savings & Investment split, in percent of income. Null until the user saves one. */
export interface BudgetSplitRow { need: number; want: number; savings: number }

export function useBudgetSplit() {
  return useQuery({
    queryKey: ['budget_splits'],
    queryFn: async () => {
      const rows = unwrap<{ need: number | string; want: number | string; savings: number | string }[]>(
        await supabase.from('budget_splits').select('need,want,savings').limit(1),
      );
      const r = rows[0];
      return r ? { need: Number(r.need), want: Number(r.want), savings: Number(r.savings) } : null;
    },
  });
}

/**
 * Sets a subscription's price so that a linked payment of `total` matches it. The GST rate is kept:
 * GST is recalculated from the new total, and the base price is the rest. A subscription with no
 * price yet (a free trial) takes the whole total as its base price.
 */
export function useSetSubscriptionTotal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (args: { subscription_id: string; total: number }) => {
      const row = unwrap<{ base_amount: number | string; gst_amount: number | string }>(
        await supabase.from('subscriptions').select('base_amount,gst_amount').eq('id', args.subscription_id).single(),
      );
      const base = Number(row.base_amount);
      const gst = Number(row.gst_amount);
      const total = Math.round(args.total * 100) / 100;
      const oldTotal = base + gst;
      const round2 = (n: number) => Math.round(n * 100) / 100;
      const newGst = oldTotal > 0 ? round2(total * (gst / oldTotal)) : 0;
      const newBase = round2(total - newGst);
      unwrap(await supabase.from('subscriptions').update({ base_amount: newBase, gst_amount: newGst }).eq('id', args.subscription_id));
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['subscriptions'] }),
  });
}

/** Saves the split for the signed-in user. The three values must add up to 100; the database checks this too. */
export function useSaveBudgetSplit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (split: BudgetSplitRow) => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error('Not signed in');
      unwrap(
        await supabase
          .from('budget_splits')
          .upsert({ user_id: auth.user.id, need: split.need, want: split.want, savings: split.savings, updated_at: new Date().toISOString() }, { onConflict: 'user_id' }),
      );
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['budget_splits'] }),
  });
}

export interface BudgetInput { category_id: string; amount: number }

/** Creates or replaces budgets for a window. A monthly budget also sets its month. */
export function useSaveBudgets() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ w, rows }: { w: { period: string; start: string; end: string }; rows: BudgetInput[] }) => {
      if (rows.length === 0) return;
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error('Not signed in');
      unwrap(
        await supabase
          .from('budgets')
          .upsert(
            rows.map((r) => ({
              user_id: auth.user!.id,
              category_id: r.category_id,
              period: w.period,
              start_on: w.start,
              end_on: w.end,
              month: w.period === 'month' ? w.start : null,
              amount: r.amount,
            })),
            { onConflict: 'user_id,category_id,period,start_on,end_on' },
          )
          .select(),
      );
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['budgets'] }),
  });
}

export function useDeleteBudget() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      unwrap(await supabase.from('budgets').delete().eq('id', id));
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['budgets'] }),
  });
}

/** Adds a payment method for the signed-in user. */
export function useAddPaymentMethod() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (name: string) => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error('Not signed in');
      unwrap(await supabase.from('payment_methods').insert({ user_id: auth.user.id, name }).select().single());
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['payment_methods'] }),
  });
}

export type MessageSource = 'email' | 'sms';
export type PendingStatus = 'pending' | 'linked' | 'added' | 'ignored';
export interface MessageDraft {
  amount: number | null;
  kind: TxKind;
  date: string | null;
  time: string | null;
  merchant: string | null;
  last4: string | null;
}
export interface PendingMessage {
  id: string;
  source: MessageSource;
  raw_text: string;
  draft: MessageDraft;
  status: PendingStatus;
  account_id: string | null;
  matched_transaction_id: string | null;
  created_at: string;
}

export function usePendingMessages() {
  return useQuery({
    queryKey: ['pending-messages'],
    queryFn: async () =>
      unwrap<PendingMessage[]>(
        await supabase
          .from('pending_messages')
          .select('id,source,raw_text,draft,status,account_id,matched_transaction_id,created_at')
          .order('created_at', { ascending: false })
          .limit(200),
      ),
  });
}

export function useSavePendingMessage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (values: { source: MessageSource; raw_text: string; draft: MessageDraft }) => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error('Not signed in');
      unwrap(await supabase.from('pending_messages').insert({ ...values, user_id: auth.user.id }).select().single());
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['pending-messages'] }),
  });
}

/** Attaches a pending message to an existing transaction. Totals do not change. */
export function useLinkPendingMessage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, transactionId }: { id: string; transactionId: string }) => {
      unwrap(await supabase.from('pending_messages').update({ status: 'linked', matched_transaction_id: transactionId }).eq('id', id));
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['pending-messages'] }),
  });
}

export function useIgnorePendingMessage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      unwrap(await supabase.from('pending_messages').update({ status: 'ignored' }).eq('id', id));
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['pending-messages'] }),
  });
}

/** Creates a transaction from a draft, then marks the message as added. Two writes: see specs/006-message-parsing. */
export function useAddDraftTransaction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (args: {
      messageId: string;
      values: { account_id: string; category_id: string | null; kind: TxKind; amount: number; occurred_on: string; note: string | null };
    }) => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error('Not signed in');
      const tx = unwrap<{ id: string }>(
        await supabase.from('transactions').insert({ ...args.values, user_id: auth.user.id }).select('id').single(),
      );
      unwrap(await supabase.from('pending_messages').update({ status: 'added', account_id: args.values.account_id, matched_transaction_id: tx.id }).eq('id', args.messageId));
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['pending-messages'] });
      qc.invalidateQueries({ queryKey: ['transactions'] });
      qc.invalidateQueries({ queryKey: ['accounts'] });
    },
  });
}

export interface RewardPoint {
  id: string;
  account_id: string;
  kind: 'earn' | 'redeem';
  points: number;
  rupee_value: number | null;
  occurred_on: string;
  note: string | null;
}

export function useRewardPoints() {
  return useQuery({
    queryKey: ['reward-points'],
    queryFn: async () =>
      unwrap<RewardPoint[]>(
        await supabase
          .from('reward_points')
          .select('id,account_id,kind,points,rupee_value,occurred_on,note')
          .order('occurred_on', { ascending: false })
          .limit(500),
      ),
  });
}

export function useAddPointsEarned() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (values: { account_id: string; points: number; occurred_on: string; note: string | null }) => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error('Not signed in');
      unwrap(await supabase.from('reward_points').insert({ ...values, kind: 'earn', user_id: auth.user.id }).select().single());
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['reward-points'] }),
  });
}

/**
 * Redeems points as a credit against a purchase. Writes an income row (category "Reward points")
 * that points at the purchase, then the ledger row. Two writes: see specs/006-message-parsing for the same pattern.
 */
export function useRedeemPoints() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (args: {
      account_id: string;
      points: number;
      rupee_value: number;
      occurred_on: string;
      note: string | null;
      refund_of_id: string | null;
      category_id: string | null;
    }) => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error('Not signed in');
      const tx = unwrap<{ id: string }>(
        await supabase
          .from('transactions')
          .insert({
            user_id: auth.user.id,
            account_id: args.account_id,
            category_id: args.category_id,
            kind: 'income',
            amount: args.rupee_value,
            occurred_on: args.occurred_on,
            note: args.note || 'Reward points redeemed',
            refund_of_id: args.refund_of_id,
          })
          .select('id')
          .single(),
      );
      unwrap(
        await supabase.from('reward_points').insert({
          user_id: auth.user.id,
          account_id: args.account_id,
          kind: 'redeem',
          points: args.points,
          rupee_value: args.rupee_value,
          occurred_on: args.occurred_on,
          note: args.note,
          transaction_id: tx.id,
        }),
      );
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['reward-points'] });
      qc.invalidateQueries({ queryKey: ['transactions'] });
      qc.invalidateQueries({ queryKey: ['accounts'] });
    },
  });
}

export type Cycle = 'monthly' | 'quarterly' | 'half_yearly' | 'yearly';
export type SubscriptionCategory = 'digital' | 'telecom' | 'utility' | 'insurance' | 'rent' | 'investment' | 'other';
export type SubscriptionStatus = 'active' | 'paused' | 'cancelled';
export interface Subscription {
  id: string;
  name: string;
  provider: string | null;
  category: SubscriptionCategory;
  base_amount: number;
  gst_amount: number;
  cycle: Cycle;
  next_due: string;
  account_id: string | null;
  status: SubscriptionStatus;
  cancel_by: string | null;
  notes: string | null;
  trial_ends_on: string | null;
}

export function useSubscriptions() {
  return useQuery({
    queryKey: ['subscriptions'],
    queryFn: async () =>
      unwrap<Subscription[]>(
        await supabase
          .from('subscriptions')
          .select('id,name,provider,category,base_amount,gst_amount,cycle,next_due,account_id,status,cancel_by,notes,trial_ends_on')
          .order('next_due'),
      ),
  });
}

/** Records a paid renewal: an expense for the full amount, linked to the subscription, and the next due date moves on. */
export function useRecordRenewal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (args: { subscription_id: string; name: string; account_id: string; amount: number; occurred_on: string; next_due: string }) => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error('Not signed in');
      unwrap(
        await supabase.from('transactions').insert({
          user_id: auth.user.id,
          account_id: args.account_id,
          kind: 'expense',
          amount: args.amount,
          occurred_on: args.occurred_on,
          note: `${args.name} renewal`,
          subscription_id: args.subscription_id,
        }),
      );
      unwrap(await supabase.from('subscriptions').update({ next_due: args.next_due }).eq('id', args.subscription_id));
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['transactions'] });
      qc.invalidateQueries({ queryKey: ['subscriptions'] });
      qc.invalidateQueries({ queryKey: ['accounts'] });
    },
  });
}

/** Links an existing expense to a subscription as its renewal, and moves the next due date on. */
export function useLinkRenewal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (args: { transaction_id: string; subscription_id: string; next_due: string }) => {
      unwrap(await supabase.from('transactions').update({ subscription_id: args.subscription_id }).eq('id', args.transaction_id));
      unwrap(await supabase.from('subscriptions').update({ next_due: args.next_due }).eq('id', args.subscription_id));
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['transactions'] });
      qc.invalidateQueries({ queryKey: ['subscriptions'] });
    },
  });
}

export type InvestmentKind =
  | 'stock' | 'etf' | 'reit' | 'invit' | 'mutual_fund' | 'sip' | 'elss' | 'bond' | 'fd' | 'rd' | 'corporate_deposit'
  | 'ppf' | 'nps' | 'frsb' | 'scss' | 'pomis' | 'gold' | 'sgb' | 'other';
export type InvestmentStatus = 'active' | 'matured' | 'sold';
export interface Investment {
  id: string;
  name: string;
  kind: InvestmentKind;
  symbol: string | null;
  scheme_code: string | null;
  account_id: string | null;
  invested: number;
  units: number | null;
  current_value: number | null;
  value_as_of: string | null;
  last_price: number | null;
  price_date: string | null;
  last_price_at: string | null;
  rate: number | null;
  monthly_amount: number | null;
  started_on: string;
  maturity_on: string | null;
  status: InvestmentStatus;
  notes: string | null;
}

export function useInvestments() {
  return useQuery({
    queryKey: ['investments'],
    queryFn: async () =>
      unwrap<Investment[]>(
        await supabase
          .from('investments')
          .select('id,name,kind,symbol,scheme_code,account_id,invested,units,current_value,value_as_of,last_price,price_date,last_price_at,rate,monthly_amount,started_on,maturity_on,status,notes')
          .order('started_on', { ascending: false }),
      ),
  });
}

/** Every transaction that touches one account, oldest first. Used by the account statement, which needs the full history for the opening balance. */
export function useAccountTransactions(accountId: string | null) {
  return useQuery({
    queryKey: ['transactions', 'statement', accountId],
    enabled: !!accountId,
    queryFn: async () =>
      unwrap<Transaction[]>(
        await supabase
          .from('transactions')
          .select('id,account_id,to_account_id,category_id,payment_method_id,kind,amount,occurred_on,note,refund_of_id,subscription_id')
          .or(`account_id.eq.${accountId},to_account_id.eq.${accountId}`)
          .order('occurred_on', { ascending: true })
          .order('created_at', { ascending: true }),
      ),
  });
}
