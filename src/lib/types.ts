export type AccountType =
  | "bank"
  | "wallet"
  | "cash"
  | "investment"
  | "asset"
  | "credit_card"
  | "liability";

export const ASSET_TYPES: AccountType[] = ["bank", "wallet", "cash", "investment", "asset"];
export const LIABILITY_TYPES: AccountType[] = ["credit_card", "liability"];

export const ACCOUNT_TYPE_LABEL: Record<AccountType, string> = {
  bank: "Bank account",
  wallet: "Wallet / UPI",
  cash: "Cash",
  investment: "Investment",
  asset: "Other asset",
  credit_card: "Credit card",
  liability: "Other liability",
};

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  opening_balance: number;
  credit_limit: number | null;
  billing_day: number | null;
  due_day: number | null;
}

export type TxType = "income" | "expense" | "transfer";

export interface Category {
  id: string;
  user_id: string | null;
  name: string;
  kind: "income" | "expense";
  is_system: boolean;
  /** Set for subcategories (one level deep). Null for top-level categories. */
  parent_id: string | null;
}

export interface Budget {
  id: string;
  category_id: string;
  month: string; // yyyy-MM-01
  amount: number;
}

export interface Transaction {
  id: string;
  type: TxType;
  amount: number;
  occurred_on: string; // yyyy-MM-dd
  account_id: string;
  to_account_id: string | null;
  category_id: string | null;
  payment_method_id: string | null;
  note: string | null;
}

export interface PaymentMethod {
  id: string;
  user_id: string | null;
  name: string;
  is_system: boolean;
}

export type HideableType = "category" | "payment_method";

export interface HiddenItem {
  item_type: HideableType;
  item_id: string;
}

export interface Contact {
  id: string;
  name: string;
  phone: string | null;
  note: string | null;
}

export interface Loan {
  id: string;
  contact_id: string;
  direction: "lent" | "borrowed";
  principal: number;
  interest_rate: number;
  start_date: string;
  due_date: string | null;
  status: "active" | "settled";
  note: string | null;
}

export interface LoanPayment {
  id: string;
  loan_id: string;
  amount: number;
  paid_on: string;
  note: string | null;
}

export interface NetworthSnapshot {
  id: string;
  snapshot_date: string;
  assets: number;
  liabilities: number;
  networth: number;
}
