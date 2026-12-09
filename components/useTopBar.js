"use client";

import { useEffect, useState } from "react";
import { createSupabaseBrowserClient, uniqueChannel } from "@/lib/supabase/browser";

// Admin > Service areas se top bar on/off (booking_settings.show_top_bar).
// Pichhli value localStorage mein, taaki agli visit par bar jhapke nahi. Admin badle to live update.
const storageKey = "ps_top_bar";

export default function useTopBar(enabled = true) {
  const [show, setShow] = useState(true);

  useEffect(() => {
    if (!enabled) return undefined;
    try {
      if (window.localStorage.getItem(storageKey) === "off") setShow(false);
    } catch {
      // localStorage band ho to default (dikhao)
    }
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return undefined;

    let active = true;
    let client;
    try {
      client = createSupabaseBrowserClient();
    } catch {
      return undefined;
    }

    const apply = (value) => {
      if (!active || typeof value !== "boolean") return;
      setShow(value);
      try {
        window.localStorage.setItem(storageKey, value ? "on" : "off");
      } catch {
        // koi baat nahi
      }
    };

    const load = async () => {
      const { data, error } = await client.from("booking_settings").select("show_top_bar").eq("id", 1).maybeSingle();
      if (!error) apply(data?.show_top_bar);
    };

    void load();
    const channel = uniqueChannel(client, "public-top-bar")
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "booking_settings" }, (payload) =>
        apply(payload.new?.show_top_bar)
      )
      .subscribe();

    return () => {
      active = false;
      void client.removeChannel(channel);
    };
  }, [enabled]);

  return show;
}
