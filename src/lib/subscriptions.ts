import type { Cycle, Subscription, SubscriptionCategory, Transaction } from '../hooks/data';

export const CYCLES: { value: Cycle; label: string; months: number }[] = [
  { value: 'monthly', label: 'Monthly', months: 1 },
  { value: 'quarterly', label: 'Quarterly', months: 3 },
  { value: 'half_yearly', label: 'Half-yearly', months: 6 },
  { value: 'yearly', label: 'Yearly', months: 12 },
];

export const SUB_CATEGORIES: { value: SubscriptionCategory; label: string }[] = [
  { value: 'digital', label: 'Digital (OTT, music, cloud, apps)' },
  { value: 'telecom', label: 'Telecom and broadband' },
  { value: 'utility', label: 'Utility (electricity, gas, water)' },
  { value: 'insurance', label: 'Insurance premium' },
  { value: 'rent', label: 'Rent' },
  { value: 'investment', label: 'Investment (SIP)' },
  { value: 'other', label: 'Other' },
];

export const GST_RATE = 0.18;

/** Indian GST on most services is 18%. The helper fills it in; the user can change the amount. */
export function gstOn(base: number): number {
  return round2(base * GST_RATE);
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function categoryLabel(c: SubscriptionCategory): string {
  return SUB_CATEGORIES.find((x) => x.value === c)?.label ?? 'Other';
}

export function cycleLabel(c: Cycle): string {
  return CYCLES.find((x) => x.value === c)?.label ?? 'Monthly';
}

export function monthsOf(c: Cycle): number {
  return CYCLES.find((x) => x.value === c)?.months ?? 1;
}

/** What the customer pays each time: base price plus GST. */
export function totalOf(s: Pick<Subscription, 'base_amount' | 'gst_amount'>): number {
  return round2(Number(s.base_amount) + Number(s.gst_amount));
}

/** The total spread over one month, so a yearly plan can be compared with a monthly one. */
export function monthlyCost(s: Pick<Subscription, 'base_amount' | 'gst_amount' | 'cycle'>): number {
  return round2(totalOf(s) / monthsOf(s.cycle));
}

function utc(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

function isoOf(ms: number): string {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
}

export function addDays(iso: string, days: number): string {
  return isoOf(utc(iso) + days * 86_400_000);
}

/** The next due date one billing cycle after `iso`. A 31st moves to the last day of shorter months. */
export function addCycle(iso: string, c: Cycle): string {
  const [y, m, d] = iso.split('-').map(Number);
  const total = m - 1 + monthsOf(c);
  const ny = y + Math.floor(total / 12);
  const nm = total % 12;
  const last = new Date(Date.UTC(ny, nm + 1, 0)).getUTCDate();
  return isoOf(Date.UTC(ny, nm, Math.min(d, last)));
}

/** Whole days from `from` to `to`. Negative when `to` is in the past. */
export function daysUntil(from: string, to: string): number {
  return Math.round((utc(to) - utc(from)) / 86_400_000);
}

/**
 * Unlinked expenses that could be this subscription's renewal. The amount must equal the total or the base
 * price, the note must name the subscription or its provider, and the date must fall within 45 days before
 * the due date to 10 days after it. Newest first.
 */
export function suggestMatches(sub: Subscription, txs: Transaction[]): Transaction[] {
  const total = totalOf(sub);
  const base = round2(Number(sub.base_amount));
  const name = sub.name.trim().toLowerCase();
  const provider = (sub.provider ?? '').trim().toLowerCase();
  const from = addDays(sub.next_due, -45);
  const to = addDays(sub.next_due, 10);
  return txs
    .filter((t) => {
      if (t.kind !== 'expense' || t.subscription_id) return false;
      const amount = Number(t.amount);
      if (Math.abs(amount - total) > 0.005 && Math.abs(amount - base) > 0.005) return false;
      if (t.occurred_on < from || t.occurred_on > to) return false;
      const note = (t.note ?? '').toLowerCase();
      return (name !== '' && note.includes(name)) || (provider !== '' && note.includes(provider));
    })
    .sort((a, b) => b.occurred_on.localeCompare(a.occurred_on));
}
