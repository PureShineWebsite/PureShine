import "server-only";
import { createClient } from "@supabase/supabase-js";

// Server-only Supabase client (service role key): RLS ko bypass karta hai.
// Sirf API routes / server components mein, aur sirf JWT check karne ke baad use karo. Browser tak kabhi na jaaye.
let client;

export function createSupabaseServiceClient() {
  if (client) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Supabase service role is not configured. Add SUPABASE_SERVICE_ROLE_KEY to .env.");
  client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return client;
}
