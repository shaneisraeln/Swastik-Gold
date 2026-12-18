import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { supabaseAnonKey, supabaseUrl } from "./config";

let client: SupabaseClient | null = null;

/**
 * Cookie-free client for public catalogue reads. Usable inside `'use cache'` scopes
 * because it never touches the request. Row level security limits it to published items.
 */
export function publicClient(): SupabaseClient {
  client ??= createClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}
