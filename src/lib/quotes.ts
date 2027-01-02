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

export interface InstrumentHit {
  source: 'listed' | 'fund';
  name: string;
  detail: string;        // shown under the name, for example "RELIANCE.NS · NSE · Stock" or "Scheme 125497"
  symbol?: string;       // listed only
  code?: string;         // fund only
  listedKind?: 'stock' | 'etf';
}

/**
 * Searches stocks and ETFs (Yahoo) and mutual funds (mfapi.in) at once.
 * If one source fails, the other's results are still returned. Both failing throws.
 */
export async function searchInstruments(q: string): Promise<{ hits: InstrumentHit[]; warning: string | null }> {
  const [listed, funds] = await Promise.allSettled([callQuotes({ action: 'search_listed', q }), callQuotes({ action: 'search', q })]);
  if (listed.status === 'rejected' && funds.status === 'rejected') {
    throw new Error(listed.reason instanceof Error ? listed.reason.message : 'Search failed');
  }
  const hits: InstrumentHit[] = [];
  if (listed.status === 'fulfilled') {
    for (const r of (listed.value.results ?? []) as { symbol: string; name: string; exchange: string; type: 'stock' | 'etf' }[]) {
      hits.push({
        source: 'listed', name: r.name, symbol: r.symbol, listedKind: r.type,
        detail: `${r.symbol} · ${r.exchange} · ${r.type === 'etf' ? 'ETF' : 'Stock'}`,
      });
    }
  }
  if (funds.status === 'fulfilled') {
    for (const r of (funds.value.results ?? []) as { code: string; name: string }[]) {
      hits.push({ source: 'fund', name: r.name, code: r.code, detail: `Mutual fund · scheme ${r.code}` });
    }
  }
  const warning = listed.status === 'rejected'
    ? `Stock and ETF search failed: ${listed.reason instanceof Error ? listed.reason.message : 'unknown error'}`
    : funds.status === 'rejected' ? 'Mutual fund search failed. Stock and ETF results are shown.' : null;
  return { hits, warning };
}
