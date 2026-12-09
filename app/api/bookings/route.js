import { addDays, defaultBookingSettings, riyadhNow } from "@/lib/booking";
import { authError, cleanProfile, currentCustomer, profileError, sameOrigin } from "@/lib/auth/session";
import { apiError, createSupabasePublicClient } from "@/lib/supabase/public-server";
import { createSupabaseServiceClient } from "@/lib/supabase/service-server";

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
// Sirf signed-in customer: JWT cookie check hoti hai, booking us customer ke account se judti hai.
export async function POST(request) {
  if (!sameOrigin(request)) return authError("NOT_ALLOWED", 403);
  // JWT + database: password badalne se pehle wala purana login nahi chalega
  let session;
  try {
    session = await currentCustomer();
  } catch (error) {
    return apiError(error, "Could not check your account");
  }
  if (!session) return authError("AUTH_REQUIRED", 401);

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: { code: "BAD_REQUEST", message: "BAD_REQUEST" } }, { status: 400, headers: noStore });
  }
  try {
    const supabase = createSupabaseServiceClient();
    const { data: reference, error } = await supabase.rpc("create_booking", {
      p_customer_id: session.id,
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
      // Sirf package ka id aur quantity; price database khud calculate karta hai
      p_price_option: text(body?.option, 40),
      p_quantity: Number.isInteger(body?.quantity) ? body.quantity : 1,
      // Sirf registered areas mein booking (database check karta hai)
      p_postal_code: text(body?.postalCode, 5),
    });
    if (error) return apiError(error, "Could not create booking");

    // "Save my details" chuna ho to agli baar ke autofill ke liye account mein bhi save
    if (body?.saveDetails === true) {
      const profile = cleanProfile(body);
      if (!profileError(profile)) {
        const { error: saveError } = await supabase
          .from("customers")
          .update({ ...profile, updated_at: new Date().toISOString() })
          .eq("id", session.id);
        // Booking ho chuki hai; details save na hon to sirf log
        if (saveError) console.warn("Could not save customer details:", saveError.message);
      }
    }
    return Response.json({ reference }, { status: 201, headers: noStore });
  } catch (error) {
    return apiError(error, "Could not create booking");
  }
}
