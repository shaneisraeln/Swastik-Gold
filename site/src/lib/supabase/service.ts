import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { supabaseConfigured, supabaseUrl } from "./config";

// Full-access client for writing orders. Bypasses row level security, so it is only ever used on the
// server, after the server itself has priced the bag or verified a Razorpay signature.
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY ?? "";

export const serviceConfigured = supabaseConfigured && Boolean(serviceKey);

let client: SupabaseClient | null = null;

export function serviceClient(): SupabaseClient {
  client ??= createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}
