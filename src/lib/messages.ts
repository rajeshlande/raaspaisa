import type { Transaction } from '../hooks/data';

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Existing transactions that may be the same payment as a pasted message:
 * same amount and type, dated within two days of the message.
 */
export function findMatches(
  txs: Transaction[],
  draft: { amount: number | null; kind: 'income' | 'expense'; date: string | null },
  limit = 5,
): Transaction[] {
  if (draft.amount === null || !draft.date) return [];
  const target = Date.parse(draft.date);
  return txs
    .filter((t) => t.kind === draft.kind && Number(t.amount) === draft.amount && Math.abs(Date.parse(t.occurred_on) - target) <= 2 * DAY_MS)
    .slice(0, limit);
}
