import { format, parseISO } from "date-fns";

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const inrPreciseFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** ₹1,00,000 — Indian digit grouping, no decimals. */
export const inr = (n: number) => inrFormatter.format(Math.round(n));

/** ₹1,234.50 — two decimals, for balances and loan figures. */
export const inrPrecise = (n: number) => inrPreciseFormatter.format(n);

/** Signed display for flows: "+₹500" / "−₹500" (sign carries meaning, not color). */
export const signedInr = (n: number) => `${n < 0 ? "−" : "+"}${inr(Math.abs(n))}`;

/** Parse user input ("1,00,000.50", "500") into a positive number or NaN. */
export function parseAmount(input: string): number {
  const cleaned = input.replace(/[₹,\s]/g, "");
  return cleaned === "" ? NaN : Number(cleaned);
}

export const todayISO = () => format(new Date(), "yyyy-MM-dd");

export const monthKey = (d: Date = new Date()) => format(d, "yyyy-MM");

/** "12 Mar 2026" from yyyy-MM-dd. */
export const fmtDate = (iso: string) => format(parseISO(iso), "d MMM yyyy");
