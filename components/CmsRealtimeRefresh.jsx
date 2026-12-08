"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { createSupabaseBrowserClient, uniqueChannel } from "@/lib/supabase/browser";

const tables = [
  "home_banner",
  "about_content",
  "site_stats",
  "services",
  "team_page_content",
  "team_profiles",
];

export default function CmsRealtimeRefresh() {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key || pathname.startsWith("/admin")) return;

    const client = createSupabaseBrowserClient();
    const channel = uniqueChannel(client, "public-cms-content");

    tables.forEach((table) => {
      channel.on(
        "postgres_changes",
        { event: "*", schema: "public", table },
        () => router.refresh()
      );
    });

    channel.subscribe();

    return () => {
      client.removeChannel(channel);
    };
  }, [pathname, router]);

  return null;
}
