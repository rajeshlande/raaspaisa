// Parsing for the quotes Edge Function. Plain TypeScript with no Deno imports, so it can be tested in Node.

export type Quote = { ok: true; price: number; date: string } | { ok: false; error: string };

export interface SchemeHit {
  code: string;
  name: string;
}

/** An AMFI scheme code: digits only, up to 10. */
export function cleanCode(v: unknown): string | null {
  if (typeof v !== 'string') return null;
  const s = v.trim();
  return /^[0-9]{1,10}$/.test(s) ? s : null;
}

/** A stock or ETF symbol such as RELIANCE.NS or NIFTYBEES.NS. Upper-cased. */
export function cleanSymbol(v: unknown): string | null {
  if (typeof v !== 'string') return null;
  const s = v.trim().toUpperCase();
  return /^[A-Z0-9.\-&]{1,20}$/.test(s) ? s : null;
}

/**
 * mfapi.in "latest" response:
 * { meta: {...}, data: [{ date: "26-10-2024", nav: "892.45600" }], status: "SUCCESS" }
 */
export function parseMfLatest(body: unknown): Quote {
  const b = body as { status?: unknown; data?: unknown } | null;
  const row = Array.isArray(b?.data) ? (b.data[0] as { date?: unknown; nav?: unknown } | undefined) : undefined;
  if (b?.status !== 'SUCCESS' || !row) return { ok: false, error: 'No NAV found for this scheme code' };
  const price = Number(row.nav);
  const m = /^(\d{2})-(\d{2})-(\d{4})$/.exec(String(row.date ?? ''));
  if (!Number.isFinite(price) || price <= 0 || !m) return { ok: false, error: 'The NAV could not be read' };
  return { ok: true, price, date: `${m[3]}-${m[2]}-${m[1]}` };
}

/**
 * Yahoo Finance v8 chart response (range 1d):
 * { chart: { result: [{ meta: { currency, regularMarketPrice, regularMarketTime } }], error: null } }
 * Only INR prices are accepted, because holdings are tracked in rupees.
 */
export function parseYahooChart(body: unknown, today: string): Quote {
  const c = (body as { chart?: { result?: unknown; error?: { description?: string } | null } } | null)?.chart;
  const first = Array.isArray(c?.result) ? (c?.result[0] as { meta?: unknown } | undefined) : undefined;
  const meta = first?.meta as
    | { currency?: unknown; regularMarketPrice?: unknown; regularMarketTime?: unknown }
    | undefined;
  const price = Number(meta?.regularMarketPrice);
  if (!Number.isFinite(price) || price <= 0) {
    return { ok: false, error: c?.error?.description ?? 'No price found for this symbol' };
  }
  if (meta?.currency !== undefined && meta.currency !== 'INR') {
    return { ok: false, error: `Price is in ${String(meta.currency)}. Only rupee listings are supported` };
  }
  const t = Number(meta?.regularMarketTime);
  const date = Number.isFinite(t) && t > 0 ? new Date(t * 1000).toISOString().slice(0, 10) : today;
  return { ok: true, price, date };
}

/** mfapi.in search response: [{ schemeCode: 125497, schemeName: "..." }, ...] */
export function parseSearch(body: unknown, limit = 20): SchemeHit[] {
  if (!Array.isArray(body)) return [];
  const out: SchemeHit[] = [];
  for (const item of body) {
    const code = cleanCode(String((item as { schemeCode?: unknown })?.schemeCode ?? ''));
    const name = String((item as { schemeName?: unknown })?.schemeName ?? '').trim();
    if (code && name) out.push({ code, name });
    if (out.length >= limit) break;
  }
  return out;
}

export interface ListedHit {
  symbol: string;   // Yahoo symbol, for example RELIANCE.NS
  name: string;
  exchange: string; // NSE or BSE
  type: 'stock' | 'etf';
}

/**
 * Yahoo Finance v1 search response: { quotes: [{ symbol, shortname, longname, quoteType, exchDisp }, ...] }
 * Keeps Indian listings only (.NS and .BO) and only equities (EQUITY) and ETFs (ETF).
 */
export function parseYahooSearch(body: unknown, limit = 10): ListedHit[] {
  const quotes = (body as { quotes?: unknown } | null)?.quotes;
  if (!Array.isArray(quotes)) return [];
  const out: ListedHit[] = [];
  const seen = new Set<string>();
  for (const q of quotes as Record<string, unknown>[]) {
    const symbol = cleanSymbol(q?.symbol);
    if (!symbol || !/\.(NS|BO)$/.test(symbol) || seen.has(symbol)) continue;
    const type = q.quoteType === 'EQUITY' ? 'stock' : q.quoteType === 'ETF' ? 'etf' : null;
    if (!type) continue;
    const name = String(q.shortname || q.longname || symbol).trim();
    const exchange = symbol.endsWith('.BO') ? 'BSE' : 'NSE';
    seen.add(symbol);
    out.push({ symbol, name, exchange, type });
    if (out.length >= limit) break;
  }
  return out;
}
