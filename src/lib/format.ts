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

const HIDE_KEY = "raaspaisa-hide-values";
const MASK = "₹••••••"; // fixed length, so the mask does not reveal the size of a figure

// Module state read by every money formatter, so the hide option needs no
// per-call prop. The PrivacyProvider keeps it in sync with localStorage.
let valuesHidden = (() => {
  try {
    return typeof localStorage !== "undefined" && localStorage.getItem(HIDE_KEY) === "1";
  } catch {
    return false;
  }
})();

export function setValuesHidden(hidden: boolean) {
  valuesHidden = hidden;
  try {
    localStorage.setItem(HIDE_KEY, hidden ? "1" : "0");
  } catch {
    /* storage unavailable: the choice lasts for this visit only */
  }
}

export const getValuesHidden = () => valuesHidden;

/** ₹1,00,000 — Indian digit grouping, no decimals. Masked when values are hidden. */
export const inr = (n: number) => (valuesHidden ? MASK : inrFormatter.format(Math.round(n)));

/** ₹1,234.50 — two decimals, for balances and loan figures. Masked when values are hidden. */
export const inrPrecise = (n: number) => (valuesHidden ? MASK : inrPreciseFormatter.format(n));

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
