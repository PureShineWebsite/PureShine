import { createClient } from "@supabase/supabase-js";

// Server par public (anon) Supabase client: bina login/cookies ke.
// Customer ka browser seedha supabase.co se baat nahi karta, hamara server karta hai
// (kuch networks / extensions supabase.co ko block karte hain, tab bhi booking chale).
let client;

export function createSupabasePublicClient() {
  if (client) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("Supabase is not configured. Add its public URL and anon key to .env.local.");
  client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return client;
}

// Supabase error ko API response mein badalna.
// P0001 = database ka rule (SLOT_FULL...), 400. Network / baaki sab = server ki dikkat, 503/502.
export function apiError(error, label) {
  const message = error?.message ?? "";
  if (error?.code === "P0001") {
    return Response.json({ error: { code: message, message } }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }
  console.error(`${label}:`, [error?.code, message, error?.details, error?.hint].filter(Boolean).join(" | "));
  const unreachable = !error?.code || /fetch failed|Failed to fetch|ECONN|ETIMEDOUT|ENOTFOUND/i.test(message + (error?.details ?? ""));
  const code = unreachable ? "SERVER_UNAVAILABLE" : "SERVER_ERROR";
  return Response.json({ error: { code, message: code } }, { status: unreachable ? 503 : 502, headers: { "Cache-Control": "no-store" } });
}
