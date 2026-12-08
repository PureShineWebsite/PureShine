"use client";

import { useEffect, useState } from "react";
import { uniqueChannel } from "@/lib/supabase/browser";

// Sidebar badge: kitni rows abhi "New" hain (bookings: contact_inquiries, sawal: inquiries). Live update ke saath.
export default function useNewBookingCount(supabase, enabled, table = "contact_inquiries") {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!supabase || !enabled) return undefined;
    let active = true;

    const load = async () => {
      const { count: total, error } = await supabase
        .from(table)
        .select("id", { count: "exact", head: true })
        .eq("status", "New");
      if (error) {
        console.warn(`Could not count new rows in ${table}:`, error.message);
        return;
      }
      if (active) setCount(total ?? 0);
    };

    void load();
    const channel = uniqueChannel(supabase, `admin-new-${table}`)
      .on("postgres_changes", { event: "*", schema: "public", table }, () => void load())
      .subscribe();

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [supabase, enabled, table]);

  return count;
}
