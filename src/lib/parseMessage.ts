/**
 * Reads a bank email or SMS that the user pasted. Rules only: no network calls.
 * Unreadable text returns amount null and readable false. An AI fallback can be added later
 * for those cases; see specs/006-message-parsing.
 */

export type MessageKind = 'expense' | 'income';

export interface ParsedMessage {
  readable: boolean;
  amount: number | null;
  kind: MessageKind;
  /** YYYY-MM-DD, or null if the message has no date. */
  date: string | null;
  /** HH:MM (24-hour), or null. */
  time: string | null;
  merchant: string | null;
  /** Last four digits of a card or account, or null. */
  last4: string | null;
}

const MONTHS: Record<string, number> = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12,
};

const MAX_LENGTH = 5000;

function clean(input: string): string {
  return input.replace(/[\u00a0\u2007\u202f]/g, ' ').replace(/\s+/g, ' ').trim();
}

function findAmount(text: string): number | null {
  const m = text.match(/(?:₹|\b(?:INR|Inr|Rs|RS|rs)\.?\s?|\bR\s?)([0-9][0-9,]*(?:\.[0-9]{1,2})?)/);
  if (!m) return null;
  const value = Number(m[1].replace(/,+$/, '').replace(/,/g, ''));
  return Number.isFinite(value) && value > 0 && value < 1e9 ? Math.round(value * 100) / 100 : null;
}

function findKind(text: string): MessageKind {
  if (/\b(debited|debit|spent|paid|purchase|withdrawn|withdrawal|sent|charged)\b/i.test(text)) return 'expense';
  if (/\b(credited|credit|received|deposited|refund|reversal|cashback)\b/i.test(text)) return 'income';
  return 'expense';
}

function toISO(year: number, month: number, day: number): string | null {
  const d = new Date(Date.UTC(year, month - 1, day));
  if (d.getUTCFullYear() !== year || d.getUTCMonth() !== month - 1 || d.getUTCDate() !== day) return null;
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function findDate(text: string): string | null {
  // "28 Dec 2026", "28-Dec-2026"
  let m = text.match(/\b(\d{1,2})[ -/]([A-Za-z]{3,9})[ -/,]+(\d{4}|\d{2})\b/);
  if (m) {
    const month = MONTHS[m[2].slice(0, 3).toLowerCase()];
    if (month) return toISO(fullYear(m[3]), month, Number(m[1]));
  }
  // "05-01-2027", "05/01/27" (day first, as used in India)
  m = text.match(/\b(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})\b/);
  if (m) return toISO(fullYear(m[3]), Number(m[2]), Number(m[1]));
  return null;
}

function fullYear(y: string): number {
  return y.length === 2 ? 2000 + Number(y) : Number(y);
}

function findTime(text: string): string | null {
  const m = text.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
  return m ? `${m[1].padStart(2, '0')}:${m[2]}` : null;
}

const NOT_A_MERCHANT = /\b(your|account|a\/c|card|bank|bal|balance|ending|ref|upi)\b|^\d{1,2}:\d{2}|^\d+$/i;

function tidy(candidate: string): string | null {
  const name = candidate.replace(/[.,;:\s]+$/, '').trim();
  if (name.length < 2 || NOT_A_MERCHANT.test(name)) return null;
  return name;
}

function findMerchant(text: string, kind: MessageKind): string | null {
  // Income usually says "from <payer>"; spending says "at <merchant>" or "to <payee>".
  const order = kind === 'income' ? ['from', 'to'] : ['at', 'to', 'towards', 'info'];
  for (const word of order) {
    const re = new RegExp(
      `\\b${word}:?\\s+([A-Za-z0-9][A-Za-z0-9&'._*/\\- ]{1,40}?)(?=\\s+(?:on|using|via|ref|with|dated|for|authorized|authorised|avl|if|at|from|to|through)\\b|[.,;]|\\s*$)`,
      'i',
    );
    const m = text.match(re);
    const name = m ? tidy(m[1]) : null;
    if (name) return name;
  }
  return null;
}

function findLast4(text: string): string | null {
  const m = text.match(/(?:ending(?:\s+in)?|card|a\/c|acct\.?|account)\s*(?:no\.?\s*)?(?:[xX*]+\s*)?(\d{4})\b/i);
  return m ? m[1] : null;
}

export function parseMessage(input: string): ParsedMessage {
  const text = clean(input.slice(0, MAX_LENGTH));
  const amount = findAmount(text);
  const kind = findKind(text);
  return {
    readable: amount !== null,
    amount,
    kind,
    date: findDate(text),
    time: findTime(text),
    merchant: findMerchant(text, kind),
    last4: findLast4(text),
  };
}
