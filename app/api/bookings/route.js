import { addDays, defaultBookingSettings, riyadhNow } from "@/lib/booking";
import { apiError, createSupabasePublicClient } from "@/lib/supabase/public-server";

export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "no-store" };
const text = (value, max) => (typeof value === "string" ? value.slice(0, max) : "");

// GET /api/bookings?service=<slug>  ->  { settings, availability }
// Booking settings (chhutti, slots) aur service ho to uske slots kitne bhare hain
export async function GET(request) {
  try {
    const supabase = createSupabasePublicClient();
    const { data: row, error } = await supabase.from("booking_settings").select("*").eq("id", 1).maybeSingle();
    if (error) return apiError(error, "Could not load booking settings");
    const settings = { ...defaultBookingSettings, ...row };

    const service = new URL(request.url).searchParams.get("service");
    let availability = [];
    if (service) {
      const { date: today } = riyadhNow();
      const { data, error: rpcError } = await supabase.rpc("booking_availability", {
        p_service_slug: service.slice(0, 100),
        p_from: today,
        p_to: addDays(today, settings.booking_window_days),
      });
      if (rpcError) return apiError(rpcError, "Could not load slot availability");
      availability = data ?? [];
    }
    return Response.json({ settings, availability }, { headers: noStore });
  } catch (error) {
    return apiError(error, "Could not load booking data");
  }
}

// POST /api/bookings  ->  { reference }   (saare rules database ka create_booking() check karta hai)
export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: { code: "BAD_REQUEST", message: "BAD_REQUEST" } }, { status: 400, headers: noStore });
  }
  try {
    const { data: reference, error } = await createSupabasePublicClient().rpc("create_booking", {
      p_full_name: text(body?.name, 80),
      p_phone_number: text(body?.phone, 20),
      p_service_slug: text(body?.service, 100),
      p_staff_type: text(body?.staffType, 40),
      p_booking_date: text(body?.date, 10) || null,
      p_time_slot: text(body?.slot, 11),
      p_address: text(body?.address, 200),
      p_map_url: text(body?.mapUrl, 500),
      p_city_area: text(body?.city, 80),
      p_requirement_details: text(body?.message, 500),
    });
    if (error) return apiError(error, "Could not create booking");
    return Response.json({ reference }, { status: 201, headers: noStore });
  } catch (error) {
    return apiError(error, "Could not create booking");
  }
}
