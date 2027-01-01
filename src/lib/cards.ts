/** Credit card due-date rules. Dates are local YYYY-MM-DD strings. */

export function isoOf(y: number, m: number, d: number): string {
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

/** Due date in a given year and month (0-based), with the day capped to the month's length. */
export function dueInMonth(year: number, monthIndex: number, dueDay: number): string {
  const last = new Date(year, monthIndex + 1, 0).getDate();
  return isoOf(year, monthIndex + 1, Math.min(dueDay, last));
}

export interface CardDueInfo {
  lastDue: string | null; // most recent due date on or before today
  nextDue: string | null; // next due date after the last one
}

export function dueDates(dueDay: number | null, today: string): CardDueInfo {
  if (!dueDay) return { lastDue: null, nextDue: null };
  const [y, m] = today.split('-').map(Number);
  const thisMonth = dueInMonth(y, m - 1, dueDay);
  const prev = new Date(y, m - 2, 1);
  const prevMonth = dueInMonth(prev.getFullYear(), prev.getMonth(), dueDay);
  const next = new Date(y, m, 1);
  const nextMonth = dueInMonth(next.getFullYear(), next.getMonth(), dueDay);
  if (thisMonth <= today) return { lastDue: thisMonth, nextDue: nextMonth };
  return { lastDue: prevMonth, nextDue: thisMonth };
}

export function daysBetween(fromISO: string, toISO: string): number {
  const [a1, a2, a3] = fromISO.split('-').map(Number);
  const [b1, b2, b3] = toISO.split('-').map(Number);
  return Math.round((Date.UTC(b1, b2 - 1, b3) - Date.UTC(a1, a2 - 1, a3)) / 86400000);
}

/** Cards from the same bank share one limit, unless the card has sharing turned off. A card with no bank has its own. */
export function sharedLimitKey(card: { id: string; bank: string | null; share_limit?: boolean }): string {
  const bank = (card.bank ?? '').trim().toLowerCase();
  if (!bank || card.share_limit === false) return `card:${card.id}`;
  return `bank:${bank}`;
}

function lastDayOf(year: number, month1: number): number {
  return new Date(year, month1, 0).getDate();
}

export interface AmcCycle { start: string; next: string } // start = last anniversary, next = next charge date

/** The AMC cycle around today: from the last renewal date to the next one. */
export function amcCycle(amcDate: string, today: string): AmcCycle {
  const [, m, d] = amcDate.split('-').map(Number);
  const ty = Number(today.slice(0, 4));
  const on = (y: number) => isoOf(y, m, Math.min(d, lastDayOf(y, m)));
  const thisYear = on(ty);
  if (thisYear >= today) return { start: on(ty - 1), next: thisYear };
  return { start: thisYear, next: on(ty + 1) };
}

export interface AmcStatus {
  label: string;
  tone: 'ok' | 'soon' | 'none';
  next: string | null;
  spend: number;
  target: number | null;
}

function rupees(n: number): string {
  return `₹${Math.round(n).toLocaleString('en-IN')}`;
}

/** The AMC the card is charged, including GST. */
export function amcTotal(card: { amc_amount: number | null; amc_gst_percent: number }): number {
  return Math.round(Number(card.amc_amount ?? 0) * (1 + Number(card.amc_gst_percent ?? 0) / 100) * 100) / 100;
}

/** AMC status for a card, from its AMC amount and renewal date, and the expenses on the card. Waiver is all or nothing at the spend target. */
export function amcStatus(
  card: { amc_amount: number | null; amc_gst_percent: number; amc_date: string | null; amc_waiver_spend: number | null },
  expenses: { occurred_on: string; amount: number }[],
  today: string,
): AmcStatus {
  if (!card.amc_amount || !card.amc_date) {
    return { label: 'No AMC set', tone: 'none', next: null, spend: 0, target: null };
  }
  const total = amcTotal(card);
  const cycle = amcCycle(card.amc_date, today);
  const spend = expenses.reduce((s, e) => (e.occurred_on >= cycle.start && e.occurred_on < cycle.next ? s + e.amount : s), 0);
  const target = card.amc_waiver_spend ?? null;
  const days = daysBetween(today, cycle.next);
  if (target !== null && spend >= target) {
    return { label: `Waived: spend reached ${rupees(target)}`, tone: 'ok', next: cycle.next, spend, target };
  }
  if (target !== null) {
    return {
      label: `${rupees(target - spend)} more spend by ${cycle.next} waives the ${rupees(total)} AMC`,
      tone: days <= 30 ? 'soon' : 'ok',
      next: cycle.next,
      spend,
      target,
    };
  }
  return {
    label: `${rupees(total)} AMC due ${cycle.next}`,
    tone: days <= 30 ? 'soon' : 'ok',
    next: cycle.next,
    spend,
    target,
  };
}
