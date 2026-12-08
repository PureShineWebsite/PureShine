"use client";

import { useEffect, useState } from "react";
import { services as defaultServices } from "@/lib/site";
import { describeError } from "@/lib/booking";
import { createSupabaseBrowserClient, uniqueChannel } from "@/lib/supabase/browser";

export default function useCmsServices(enabled = true) {
  const [services, setServices] = useState(defaultServices);

  useEffect(() => {
    if (!enabled || !process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return undefined;

    let active = true;
    let client;
    try {
      client = createSupabaseBrowserClient();
    } catch (clientError) {
      console.warn("Using built-in services list:", clientError?.message ?? clientError);
      return undefined;
    }

    const loadServices = async () => {
      const { data, error } = await client
        .from("services")
        .select("*") // "*" taaki category column ho ya na ho, dono halat mein chale
        .order("sort_order");
      if (error) {
        // Default list (lib/site.js) dikhti rahti hai, isliye sirf warning
        console.warn("Using built-in services list:", describeError(error));
        return;
      }
      if (active) setServices(data || []);
    };

    void loadServices();
    const channel = uniqueChannel(client, "public-service-navigation")
      .on("postgres_changes", { event: "*", schema: "public", table: "services" }, () => {
        void loadServices();
      })
      .subscribe((status, err) => {
        // Live update sirf extra hai (services upar load ho chuki), isliye error nahi, warning
        if (active && (status === "CHANNEL_ERROR" || status === "TIMED_OUT"))
          console.warn("Live service updates are unavailable right now:", err?.message ?? status);
      });

    return () => {
      active = false;
      void client.removeChannel(channel);
    };
  }, [enabled]);

  return services;
}
