"use client";

import { createBrowserClient } from "@supabase/ssr";

let browserClient;

export function createSupabaseBrowserClient() {
  if (browserClient) return browserClient;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    throw new Error("Supabase is not configured. Add its public URL and anon key to .env.local.");
  }

  browserClient = createBrowserClient(url, key);
  return browserClient;
}

// Har subscription ka naam alag: dev mein React effect do baar chalata hai, aur same naam
// dene par Supabase wahi purana (band hota hua) channel lauta deta hai, jo CHANNEL_ERROR deta hai.
export function uniqueChannel(client, name) {
  return client.channel(`${name}-${Math.random().toString(36).slice(2, 10)}`);
}
