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
