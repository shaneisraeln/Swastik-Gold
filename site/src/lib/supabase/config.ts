// Public Supabase settings. Safe to expose: access is enforced by row level security.
export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

/** False until the Supabase env vars are set; the shop then serves the sample JSON catalogue. */
export const supabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const PHOTO_BUCKET = "catalog";
