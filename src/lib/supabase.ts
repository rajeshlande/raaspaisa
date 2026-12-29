import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Browser Supabase client. Configured only via Vite env vars
 * (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY). The anon key is public by
 * design; Row Level Security enforces per-user isolation. Never add the
 * service-role key here.
 */
const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(url && anonKey);

export const supabase: SupabaseClient = createClient(
  url || "https://not-configured.invalid",
  anonKey || "not-configured",
  {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  },
);
