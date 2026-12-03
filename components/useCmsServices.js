"use client";

import { useEffect, useId, useState } from "react";
import { services as defaultServices } from "@/lib/site";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

export default function useCmsServices(enabled = true) {
  const channelId = useId().replace(/:/g, "");
  const [services, setServices] = useState(defaultServices);

  useEffect(() => {
    if (!enabled || !process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return undefined;

    let active = true;
    let client;
    try {
      client = createSupabaseBrowserClient();
    } catch (clientError) {
      console.error("Could not load public services:", clientError);
      return undefined;
    }

    const loadServices = async () => {
      const { data, error } = await client
        .from("services")
        .select("slug, title, text, icon, sort_order")
        .order("sort_order");
      if (error) {
        console.error("Could not load public services:", error);
        return;
      }
      if (active) setServices(data || []);
    };

    void loadServices();
    const channel = client
      .channel(`public-service-navigation-${channelId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "services" }, () => {
        void loadServices();
      })
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR") console.error("Could not subscribe to service updates.");
      });

    return () => {
      active = false;
      void client.removeChannel(channel);
    };
  }, [channelId, enabled]);

  return services;
}
