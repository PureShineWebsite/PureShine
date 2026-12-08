"use client";

import { useCallback, useEffect, useState } from "react";
import { uniqueChannel } from "@/lib/supabase/browser";

// Workers ki list database se, live update ke saath (Bookings aur Workers dono sections use karte hain)
export default function useAdminWorkers(supabase) {
  const [workers, setWorkers] = useState([]);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    if (!supabase) return;
    const { data, error: loadError } = await supabase.from("workers").select("*").order("full_name");
    if (loadError) {
      setError(
        loadError.code === "42P01" || loadError.code === "PGRST205"
          ? "Apply supabase/migrations/007_booking_phase2.sql to enable workers, then refresh."
          : `Could not load workers: ${loadError.message}`
      );
      return;
    }
    setError("");
    setWorkers(data ?? []);
  }, [supabase]);

  useEffect(() => {
    if (!supabase) return undefined;
    void reload();
    const channel = uniqueChannel(supabase, "admin-workers")
      .on("postgres_changes", { event: "*", schema: "public", table: "workers" }, () => void reload())
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [supabase, reload]);

  return { workers, error, reload };
}
