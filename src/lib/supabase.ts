import { AuthClient } from '@supabase/auth-js';
import { PostgrestClient } from '@supabase/postgrest-js';

/*
 * Slim Supabase client (approved in PERF.md). The app only uses sign-in and table access, so this
 * builds just those two parts of supabase-js. Realtime, storage and functions are not included.
 * It matches supabase-js 2.121.0 for the options the app uses: the same storage key, the same
 * session handling and the same headers. Its token handling is the same as supabase-js's fetch wrapper.
 */

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!url || !key) {
  throw new Error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY. Set them in .env.local.');
}

const baseUrl = new URL(url);
// Same key as supabase-js uses, so sessions saved before this change still load.
const storageKey = `sb-${baseUrl.hostname.split('.')[0]}-auth-token`;

const auth = new AuthClient({
  url: new URL('auth/v1', baseUrl).href,
  headers: { Authorization: `Bearer ${key}`, apikey: key },
  storageKey,
  autoRefreshToken: true,
  persistSession: true,
  detectSessionInUrl: true,
  hasCustomAuthorizationHeader: false,
});

/** Sends the signed-in user's token with each table request, or the publishable key when signed out. */
async function fetchWithSession(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const { data } = await auth.getSession();
  const headers = new Headers(init?.headers);
  if (!headers.has('apikey')) headers.set('apikey', key);
  if (!headers.has('Authorization')) headers.set('Authorization', `Bearer ${data.session?.access_token ?? key}`);
  return fetch(input, { ...init, headers });
}

const rest = new PostgrestClient(new URL('rest/v1', baseUrl).href, {
  schema: 'public',
  fetch: fetchWithSession,
});

export const supabase = {
  auth,
  from: rest.from.bind(rest),
};
