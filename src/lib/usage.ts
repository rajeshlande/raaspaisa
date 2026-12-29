/**
 * On-device usage counts for the Add Transaction choosers. Stored in PGlite (Postgres in the browser),
 * one database per signed-in user, kept in IndexedDB. Nothing here is sent to Supabase.
 */

/** The minimal query surface we use; PGlite satisfies it. */
export interface QueryDb {
  exec(sql: string): Promise<unknown>;
  query<T>(sql: string, params?: unknown[]): Promise<{ rows: T[] }>;
}

export const USAGE_FIELDS = {
  account: 'account',
  toAccount: 'to_account',
  paymentMethod: 'payment_method',
  category: (kind: 'expense' | 'income') => `category.${kind}`,
} as const;

const SCHEMA = `
create table if not exists option_usage (
  field text not null,
  value text not null,
  count integer not null default 0,
  last_used timestamptz not null default now(),
  primary key (field, value)
);`;

/** Creates the table if needed. Safe to call more than once. */
export async function initUsageStore(db: QueryDb): Promise<void> {
  await db.exec(SCHEMA);
}

/** Adds one to the count for each picked value. */
export async function recordUsage(db: QueryDb, picks: { field: string; value: string }[]): Promise<void> {
  for (const p of picks) {
    await db.query(
      `insert into option_usage (field, value, count) values ($1, $2, 1)
       on conflict (field, value) do update set count = option_usage.count + 1, last_used = now()`,
      [p.field, p.value],
    );
  }
}

/** Counts per value for one field, most used first. */
export async function loadUsage(db: QueryDb, field: string): Promise<Record<string, number>> {
  const res = await db.query<{ value: string; count: number }>(
    'select value, count from option_usage where field = $1 order by count desc, last_used desc',
    [field],
  );
  return Object.fromEntries(res.rows.map((r) => [r.value, Number(r.count)]));
}

const dbs = new Map<string, Promise<QueryDb>>();

/** Opens (once per user) the browser database. PGlite loads only when first used. */
export function openUsageDb(userId: string): Promise<QueryDb> {
  let db = dbs.get(userId);
  if (!db) {
    db = (async () => {
      const { PGlite } = await import('@electric-sql/pglite');
      const pg = new PGlite(`idb://raas-paisa-usage-${userId}`);
      await initUsageStore(pg);
      return pg as unknown as QueryDb;
    })();
    dbs.set(userId, db);
  }
  return db;
}

/** Stable sort: most used first, ties keep the original order. */
export function sortByUsage<T>(items: T[], idOf: (item: T) => string, counts: Record<string, number>): T[] {
  return items
    .map((item, index) => ({ item, index, n: counts[idOf(item)] ?? 0 }))
    .sort((a, b) => b.n - a.n || a.index - b.index)
    .map((x) => x.item);
}

/** The IndexedDB name PGlite uses for a user's usage database. May carry a path prefix. */
export function isUsageDbName(name: string, userId: string): boolean {
  return name.endsWith(`raas-paisa-usage-${userId}`);
}

function deleteIndexedDb(name: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.deleteDatabase(name);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error(`usage database is still open: ${name}`));
  });
}

/**
 * Removes this user's usage data from the browser: closes the open handle, then deletes the
 * IndexedDB database. Other users' databases are not touched. Throws on failure; callers decide.
 */
export async function clearUsageForUser(userId: string): Promise<void> {
  const pending = dbs.get(userId);
  dbs.delete(userId);
  if (pending) {
    try {
      const db = (await pending) as unknown as { close?: () => Promise<void> };
      await db.close?.();
    } catch {
      // A database that never opened has nothing to close.
    }
  }
  if (typeof indexedDB === 'undefined' || typeof indexedDB.databases !== 'function') {
    return;
  }
  const all = await indexedDB.databases();
  for (const info of all) {
    if (info.name && isUsageDbName(info.name, userId)) {
      await deleteIndexedDb(info.name);
    }
  }
}
