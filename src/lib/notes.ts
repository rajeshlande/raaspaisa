import type { Transaction } from '../hooks/data';

type Kind = Transaction['kind'];

function tidy(s: string): string {
  return s.trim().replace(/\s+/g, ' ');
}

/**
 * Notes from past entries of one kind, most useful first. A note used with the chosen category
 * ranks above others, then by how often it was used, then by how recently.
 * Matching ignores case, and the most recent spelling is shown.
 */
export function suggestNotes(txs: Transaction[], kind: Kind, categoryId: string | null, limit = 8): string[] {
  const stats = new Map<string, { label: string; count: number; inCategory: number; last: string }>();
  for (const t of txs) {
    if (t.kind !== kind || !t.note) continue;
    const label = tidy(t.note);
    if (!label) continue;
    const key = label.toLowerCase();
    const s = stats.get(key) ?? { label, count: 0, inCategory: 0, last: '' };
    s.count += 1;
    if (categoryId && t.category_id === categoryId) s.inCategory += 1;
    if (t.occurred_on > s.last) {
      s.last = t.occurred_on;
      s.label = label;
    }
    stats.set(key, s);
  }
  return [...stats.values()]
    .sort((a, b) => b.inCategory - a.inCategory || b.count - a.count || b.last.localeCompare(a.last))
    .slice(0, limit)
    .map((s) => s.label);
}
