import { supabase } from './supabase';
import { priceKeyOf, priceKeyText, type PriceKey } from './investments';
import type { Investment } from '../hooks/data';

/*
 * Client for the `quotes` Edge Function (supabase/functions/quotes). The app holds no price-source keys.
 * Prices are cached on each investment row (last_price, price_date, last_price_at), so every screen reads the same value.
 */

const FUNCTION_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/quotes`;
const PUBLISHABLE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;

export interface QuoteResult {
  key: string;
  ok: boolean;
  price?: number;
  date?: string;
  error?: string;
}

export async function callQuotes(body: Record<string, unknown>): Promise<Record<string, unknown>> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error('Sign in again to update prices.');
  const res = await fetch(FUNCTION_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: PUBLISHABLE_KEY, Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });
  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) throw new Error(typeof json.error === 'string' ? json.error : `Price service returned ${res.status}`);
  return json;
}

export interface RefreshSummary {
  updated: number;
  failed: { name: string; error: string }[];
  fetchedAt: string;
}

/** Fetch prices for every active holding that has a price key, and save the ones that succeed. */
export async function refreshPrices(investments: Investment[]): Promise<RefreshSummary> {
  const holdings = investments.filter((i) => i.status === 'active' && priceKeyOf(i));
  const byKey = new Map<string, { key: PriceKey; rows: Investment[] }>();
  for (const i of holdings) {
    const key = priceKeyOf(i)!;
    const text = priceKeyText(key);
    const entry = byKey.get(text) ?? { key, rows: [] };
    entry.rows.push(i);
    byKey.set(text, entry);
  }
  const keys = [...byKey.values()];
  const items = keys.map((e) => (e.key.kind === 'mf' ? { kind: 'mf', code: e.key.code } : { kind: 'stock', symbol: e.key.symbol }));

  const fetchedAt = new Date().toISOString();
  const failed: RefreshSummary['failed'] = [];
  let updated = 0;

  // The function takes at most 50 prices per call.
  for (let start = 0; start < items.length; start += 50) {
    const chunk = items.slice(start, start + 50);
    const json = await callQuotes({ action: 'quote', items: chunk });
    const results = (json.results ?? []) as QuoteResult[];
    for (const r of results) {
      const entry = byKey.get(r.key);
      if (!entry) continue;
      if (!r.ok || r.price === undefined || !r.date) {
        for (const row of entry.rows) failed.push({ name: row.name, error: r.error ?? 'No price' });
        continue;
      }
      for (const row of entry.rows) {
        const { error } = await supabase
          .from('investments')
          .update({ last_price: r.price, price_date: r.date, last_price_at: fetchedAt })
          .eq('id', row.id);
        if (error) failed.push({ name: row.name, error: 'Could not save the price' });
        else updated++;
      }
    }
  }
  return { updated, failed, fetchedAt };
}

/** Scheme search for the add and edit form, via mfapi.in through the function. */
export async function searchSchemes(q: string): Promise<{ code: string; name: string }[]> {
  const json = await callQuotes({ action: 'search', q });
  return (json.results ?? []) as { code: string; name: string }[];
}
