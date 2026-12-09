import { apiError } from "@/lib/supabase/public-server";
import { createSupabaseServiceClient } from "@/lib/supabase/service-server";

export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "no-store" };
const toArea = (row) => ({ postalCode: row.postal_code, city: row.city, district: row.district });

// GET /api/areas?code=35514  ->  { area: { postalCode, city, district } | null }
//   Band / anjaan code ki ginti area_lookups mein (admin dekhta hai agla area kahan kholna hai)
// GET /api/areas?q=merq      ->  { suggestions: [area, ...] }  (code ya city / district ke naam se)
// Sirf chalu (active) areas dikhte hain.
export async function GET(request) {
  const params = new URL(request.url).searchParams;
  const code = (params.get("code") ?? "").trim();
  const query = (params.get("q") ?? "").trim().slice(0, 40);

  try {
    const db = createSupabaseServiceClient();

    if (code) {
      if (!/^[0-9]{5}$/.test(code)) return Response.json({ area: null, invalid: true }, { headers: noStore });
      const { data, error } = await db
        .from("service_areas")
        .select("postal_code, city, district")
        .eq("postal_code", code)
        .eq("active", true)
        .maybeSingle();
      if (error) return apiError(error, "Could not check this area");
      if (!data) {
        const { error: countError } = await db.rpc("record_area_lookup", { p_postal_code: code });
        // Ginti sirf extra hai: na ho to bhi customer ko jawab
        if (countError) console.warn("Could not count area lookup:", countError.message);
      }
      return Response.json({ area: data ? toArea(data) : null }, { headers: noStore });
    }

    if (query.length >= 2) {
      // % aur _ ko seedha text maano (LIKE ke special characters)
      const like = `%${query.replace(/[\\%_,()]/g, " ")}%`;
      let request = db.from("service_areas").select("postal_code, city, district").eq("active", true);
      request = /^[0-9]+$/.test(query)
        ? request.like("postal_code", `${query}%`)
        : request.or(`city.ilike.${like},district.ilike.${like}`);
      const { data, error } = await request.order("city").order("district").limit(8);
      if (error) return apiError(error, "Could not search areas");
      return Response.json({ suggestions: (data ?? []).map(toArea) }, { headers: noStore });
    }

    return Response.json({ suggestions: [] }, { headers: noStore });
  } catch (error) {
    return apiError(error, "Could not check this area");
  }
}
