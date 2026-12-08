import { apiError, createSupabasePublicClient } from "@/lib/supabase/public-server";

export const dynamic = "force-dynamic";

// POST /api/bookings/track  { reference, phone }  ->  { booking }  (na mile to null)
export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: { code: "BAD_REQUEST", message: "BAD_REQUEST" } }, { status: 400 });
  }
  try {
    const { data, error } = await createSupabasePublicClient().rpc("track_booking", {
      p_reference: String(body?.reference ?? "").trim().slice(0, 20),
      p_phone_number: String(body?.phone ?? "").trim().slice(0, 20),
    });
    if (error) return apiError(error, "Could not track booking");
    return Response.json({ booking: data?.[0] ?? null }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return apiError(error, "Could not track booking");
  }
}
