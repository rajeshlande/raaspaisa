// Live prices for investments. Deploy with: supabase functions deploy quotes
// Keep JWT verification on (the default), so only signed-in users can call it.
// Sources: mfapi.in for mutual fund NAVs (AMFI data), Yahoo Finance v8 chart API for stocks and ETFs.
// No API keys are needed, and none are stored in the app.

import { cleanCode, cleanSymbol, parseMfLatest, parseSearch, parseYahooChart, parseYahooSearch, type Quote } from './parse.ts';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const MAX_ITEMS = 50;
const TIMEOUT_MS = 8000;
const UA = 'Mozilla/5.0 (compatible; RaasPaisa/1.0)';

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
}

async function getJson(url: string, headers: Record<string, string> = {}): Promise<unknown> {
  const res = await fetch(url, { headers: { Accept: 'application/json', ...headers }, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

function todayIST(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
}

async function quoteOne(item: { kind: string; code?: unknown; symbol?: unknown }): Promise<{ key: string } & Quote> {
  if (item.kind === 'mf') {
    const code = cleanCode(item.code);
    if (!code) return { key: `mf:${String(item.code)}`, ok: false, error: 'Invalid scheme code' };
    try {
      return { key: `mf:${code}`, ...parseMfLatest(await getJson(`https://api.mfapi.in/mf/${code}/latest`)) };
    } catch {
      return { key: `mf:${code}`, ok: false, error: 'Could not reach the NAV source' };
    }
  }
  if (item.kind === 'stock') {
    const symbol = cleanSymbol(item.symbol);
    if (!symbol) return { key: `stock:${String(item.symbol)}`, ok: false, error: 'Invalid symbol' };
    try {
      const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=1d&interval=1d`;
      return { key: `stock:${symbol}`, ...parseYahooChart(await getJson(url, { 'User-Agent': UA }), todayIST()) };
    } catch {
      return { key: `stock:${symbol}`, ok: false, error: 'Could not reach the price source' };
    }
  }
  return { key: `unknown:${item.kind}`, ok: false, error: 'Unknown kind' };
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
  if (req.method !== 'POST') return json({ error: 'Use POST' }, 405);

  let body: { action?: unknown; items?: unknown; q?: unknown };
  try {
    body = await req.json();
  } catch {
    return json({ error: 'Invalid JSON' }, 400);
  }

  if (body.action === 'search') {
    const q = typeof body.q === 'string' ? body.q.trim() : '';
    if (q.length < 2 || q.length > 100) return json({ error: 'Search for 2 to 100 characters' }, 400);
    try {
      const hits = parseSearch(await getJson(`https://api.mfapi.in/mf/search?q=${encodeURIComponent(q)}`));
      return json({ results: hits });
    } catch {
      return json({ error: 'Could not reach the scheme search' }, 502);
    }
  }

  if (body.action === 'search_listed') {
    const q = typeof body.q === 'string' ? body.q.trim() : '';
    if (q.length < 2 || q.length > 100) return json({ error: 'Search for 2 to 100 characters' }, 400);
    // Yahoo returns global results first, so Indian listings can fall outside a short list.
    // Ask for India and more results, and try a second host if the first one fails.
    const hosts = ['query1.finance.yahoo.com', 'query2.finance.yahoo.com'];
    const errors: string[] = [];
    for (const host of hosts) {
      const url = `https://${host}/v1/finance/search?q=${encodeURIComponent(q)}&quotesCount=30&newsCount=0&lang=en-IN&region=IN`;
      try {
        const results = parseYahooSearch(await getJson(url, { 'User-Agent': UA }));
        return json({ results });
      } catch (e) {
        errors.push(`${host}: ${e instanceof Error ? e.message : 'failed'}`);
      }
    }
    return json({ error: `Stock search could not reach Yahoo Finance (${errors.join('; ')})` }, 502);
  }

  if (body.action === 'quote') {
    if (!Array.isArray(body.items)) return json({ error: 'items must be a list' }, 400);
    if (body.items.length > MAX_ITEMS) return json({ error: `At most ${MAX_ITEMS} prices per request` }, 400);
    const results = await Promise.all(body.items.map((it) => quoteOne(it as { kind: string })));
    return json({ results, fetchedAt: new Date().toISOString() });
  }

  return json({ error: 'Unknown action' }, 400);
});
