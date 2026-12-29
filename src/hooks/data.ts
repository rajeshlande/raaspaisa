/**
 * TanStack Query hooks for every module. Reads and writes go through
 * supabase-js; RLS scopes every row to the signed-in user.
 * (Consolidated into one module instead of one file per module — see plan.md.)
 */
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import type {
  Account,
  Category,
  Contact,
  HiddenItem,
  Budget,
  HideableType,
  Loan,
  LoanPayment,
  NetworthSnapshot,
  PaymentMethod,
  Transaction,
  TxType,
} from "@/lib/types";

// PostgREST returns `numeric` as strings; normalise to numbers at the edge.
const num = (v: unknown) => (v === null || v === undefined ? 0 : Number(v));

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = any;
type Result = { data: Row; error: { message: string } | null };

async function must(p: PromiseLike<Result>): Promise<Row> {
  const { data, error } = await p;
  if (error) throw new Error(error.message);
  return data;
}

export const qk = {
  accounts: ["accounts"] as const,
  categories: ["categories"] as const,
  transactions: ["transactions"] as const,
  contacts: ["contacts"] as const,
  loans: ["loans"] as const,
  payments: ["loan_payments"] as const,
  snapshots: ["networth_snapshots"] as const,
  paymentMethods: ["payment_methods"] as const,
  hidden: ["user_hidden_items"] as const,
  budgets: ["budgets"] as const,
};

/* ------------------------------- reads --------------------------------- */

export function useAccounts() {
  return useQuery({
    queryKey: qk.accounts,
    queryFn: async (): Promise<Account[]> =>
      (await must(supabase.from("accounts").select("*").order("created_at"))).map(
        (r: Row): Account => ({
          id: r.id,
          name: r.name,
          type: r.type,
          opening_balance: num(r.opening_balance),
          credit_limit: r.credit_limit === null ? null : num(r.credit_limit),
          billing_day: r.billing_day,
          due_day: r.due_day,
        }),
      ),
  });
}

export function useCategories() {
  return useQuery({
    queryKey: qk.categories,
    queryFn: async (): Promise<Category[]> =>
      must(supabase.from("categories").select("*").order("name")),
  });
}

export function useTransactions() {
  return useQuery({
    queryKey: qk.transactions,
    queryFn: async (): Promise<Transaction[]> =>
      (await must(
        supabase.from("transactions").select("*").order("occurred_on", { ascending: false }).order("created_at", { ascending: false }),
      )).map((r: Row): Transaction => ({ ...r, amount: num(r.amount) })),
  });
}

/* ----------------------- Transactions: paged list ---------------------- */

export const PAGE_SIZE = 50;

export interface TxFilters {
  month: string; // YYYY-MM, or "" for every month
  type: "all" | TxType;
  accountId: string; // "all" or an account id (matches from and to)
}

/** [start, next) bounds of a YYYY-MM month, as ISO dates. */
function monthBounds(month: string) {
  const [y, m] = month.split("-").map(Number);
  const start = `${month}-01`;
  const next = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, "0")}-01`;
  return { start, next };
}

interface TxPage {
  rows: Transaction[];
  count: number;
  offset: number;
}

/** One page of transactions, newest first, filtered on the server. */
export function useTransactionPage(f: TxFilters) {
  return useInfiniteQuery({
    queryKey: [...qk.transactions, "page", f] as const,
    initialPageParam: 0,
    queryFn: async ({ pageParam }): Promise<TxPage> => {
      let q = supabase
        .from("transactions")
        .select("*", { count: "exact" })
        .order("occurred_on", { ascending: false })
        .order("created_at", { ascending: false })
        .range(pageParam, pageParam + PAGE_SIZE - 1);
      if (f.month) {
        const b = monthBounds(f.month);
        q = q.gte("occurred_on", b.start).lt("occurred_on", b.next);
      }
      if (f.type !== "all") q = q.eq("type", f.type);
      if (f.accountId !== "all") q = q.or(`account_id.eq.${f.accountId},to_account_id.eq.${f.accountId}`);
      const { data, error, count } = (await q) as { data: Row; error: { message: string } | null; count: number | null };
      if (error) throw new Error(error.message);
      const rows = (data ?? []).map((r: Row): Transaction => ({ ...r, amount: num(r.amount) }));
      return { rows, count: count ?? 0, offset: pageParam };
    },
    getNextPageParam: (last) =>
      last.offset + last.rows.length < last.count ? last.offset + PAGE_SIZE : undefined,
  });
}

/**
 * Income and expense totals for a whole month, ignoring the list filters and
 * transfers. Reads in chunks of 1,000 (PostgREST's default row cap) until done.
 */
export function useMonthTotals(month: string) {
  return useQuery({
    queryKey: [...qk.transactions, "totals", month],
    enabled: month !== "",
    queryFn: async () => {
      const b = monthBounds(month);
      const sum = async (type: "income" | "expense") => {
        let total = 0;
        for (let from = 0; ; from += 1000) {
          const { data, error } = await supabase
            .from("transactions")
            .select("id, amount")
            .eq("type", type)
            .gte("occurred_on", b.start)
            .lt("occurred_on", b.next)
            .order("id")
            .range(from, from + 999);
          if (error) throw new Error(error.message);
          const rows: Row[] = data ?? [];
          for (const r of rows) total += num(r.amount);
          if (rows.length < 1000) break;
        }
        return total;
      };
      const [income, expense] = await Promise.all([sum("income"), sum("expense")]);
      return { income, expense, net: income - expense };
    },
  });
}

export function useContacts() {
  return useQuery({
    queryKey: qk.contacts,
    queryFn: async (): Promise<Contact[]> =>
      must(supabase.from("contacts").select("*").order("name")),
  });
}

export function useLoans() {
  return useQuery({
    queryKey: qk.loans,
    queryFn: async (): Promise<Loan[]> =>
      (await must(supabase.from("loans").select("*").order("start_date", { ascending: false }))).map(
        (r: Row): Loan => ({ ...r, principal: num(r.principal), interest_rate: num(r.interest_rate) }),
      ),
  });
}

export function useLoanPayments() {
  return useQuery({
    queryKey: qk.payments,
    queryFn: async (): Promise<LoanPayment[]> =>
      (await must(supabase.from("loan_payments").select("*").order("paid_on", { ascending: false }))).map(
        (r: Row): LoanPayment => ({ ...r, amount: num(r.amount) }),
      ),
  });
}

export function useNetworthSnapshots() {
  return useQuery({
    queryKey: qk.snapshots,
    queryFn: async (): Promise<NetworthSnapshot[]> =>
      (await must(supabase.from("networth_snapshots").select("*").order("snapshot_date"))).map(
        (r: Row): NetworthSnapshot => ({
          ...r,
          assets: num(r.assets),
          liabilities: num(r.liabilities),
          networth: num(r.networth),
        }),
      ),
  });
}

/* ------------------------------ writes --------------------------------- */

interface WriteInput {
  id?: string;
  values?: Record<string, unknown>;
  remove?: boolean;
}

/** Generic insert / update / delete for a table. Invalidates all queries on success. */
export function useTableWrite(table: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, values, remove }: WriteInput) => {
      if (remove && id) return must(supabase.from(table).delete().eq("id", id));
      if (id) return must(supabase.from(table).update(values ?? {}).eq("id", id).select());
      return must(supabase.from(table).insert(values ?? {}).select());
    },
    onSuccess: () => qc.invalidateQueries(),
  });
}

/** Capture today's networth snapshot (one row per day, upserted). */
export function useCaptureSnapshot() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { assets: number; liabilities: number; networth: number }) =>
      must(
        supabase
          .from("networth_snapshots")
          .upsert(
            { ...v, snapshot_date: new Date().toISOString().slice(0, 10) },
            { onConflict: "user_id,snapshot_date" },
          )
          .select(),
      ),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.snapshots }),
  });
}

/** Update the signed-in user's profile display name. */
export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { id: string; display_name: string }) =>
      must(supabase.from("profiles").update({ display_name: v.display_name }).eq("id", v.id).select()),
    onSuccess: () => qc.invalidateQueries(),
  });
}

/* ----------------- configurable categories & payment methods ------------- */

export function usePaymentMethods() {
  return useQuery({
    queryKey: qk.paymentMethods,
    queryFn: async (): Promise<PaymentMethod[]> =>
      must(supabase.from("payment_methods").select("*").order("name")),
  });
}

/** The signed-in user's hide list. Hidden items stay in the lists, just not in pickers. */
export function useHiddenItems() {
  return useQuery({
    queryKey: qk.hidden,
    queryFn: async (): Promise<HiddenItem[]> =>
      must(supabase.from("user_hidden_items").select("item_type, item_id")),
  });
}

/** Hide or show a built-in category or payment method for this user only. */
export function useSetHidden() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { type: HideableType; id: string; hide: boolean }) => {
      if (v.hide) {
        return must(supabase.from("user_hidden_items").insert({ item_type: v.type, item_id: v.id }).select());
      }
      return must(
        supabase.from("user_hidden_items").delete().eq("item_type", v.type).eq("item_id", v.id),
      );
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.hidden }),
  });
}

/** Budgets for one month. `month` is yyyy-MM. */
export function useBudgets(month: string) {
  return useQuery({
    queryKey: [...qk.budgets, month],
    queryFn: async (): Promise<Budget[]> =>
      (await must(
        supabase.from("budgets").select("id, category_id, month, amount").eq("month", `${month}-01`),
      )).map((r: Row): Budget => ({ ...r, month: String(r.month).slice(0, 7), amount: num(r.amount) })),
  });
}
