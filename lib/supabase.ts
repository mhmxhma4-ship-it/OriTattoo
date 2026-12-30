import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let browserClient: SupabaseClient | null = null;

function getConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    throw new Error("Supabase is not configured. Add the project URL and publishable key.");
  }

  return { url, key };
}

export function createBrowserSupabase() {
  if (!browserClient) {
    const { url, key } = getConfig();
    browserClient = createClient(url, key);
  }
  return browserClient;
}

export function createPublicSupabase() {
  const { url, key } = getConfig();
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  });
}
