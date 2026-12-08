"use client";

import { useEffect, useState } from "react";
import { uniqueChannel } from "@/lib/supabase/browser";

// Sidebar badge: kitni bookings abhi "New" hain (kisi ne confirm nahi ki). Live update ke saath.
export default function useNewBookingCount(supabase, enabled) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!supabase || !enabled) return undefined;
    let active = true;

    const load = async () => {
      const { count: total, error } = await supabase
        .from("contact_inquiries")
        .select("id", { count: "exact", head: true })
        .eq("status", "New");
      if (error) {
        console.warn("Could not count new bookings:", error.message);
        return;
      }
      if (active) setCount(total ?? 0);
    };

    void load();
    const channel = uniqueChannel(supabase, "admin-new-bookings")
      .on("postgres_changes", { event: "*", schema: "public", table: "contact_inquiries" }, () => void load())
      .subscribe();

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [supabase, enabled]);

  return count;
}
