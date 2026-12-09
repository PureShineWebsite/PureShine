import { authError, phonePattern, recordFailedAttempt, sameOrigin, tooManyAttempts } from "@/lib/auth/session";
import { apiError } from "@/lib/supabase/public-server";
import { createSupabaseServiceClient } from "@/lib/supabase/service-server";

export const dynamic = "force-dynamic";

const text = (value, max) => (typeof value === "string" ? value.trim().slice(0, max) : "");

// POST /api/areas/notify  { postalCode, name, phone }  ->  { ok: true }
// Band area ka customer: "jab service shuru ho, mujhe batana". Admin panel → Service Areas mein dikhta hai.
export async function POST(request) {
  if (!sameOrigin(request)) return authError("NOT_ALLOWED", 403);
  const body = await request.json().catch(() => null);
  if (!body) return authError("BAD_REQUEST");

  const postalCode = text(body.postalCode, 5);
  const name = text(body.name, 80);
  const phone = text(body.phone, 20);
  if (!/^[0-9]{5}$/.test(postalCode)) return authError("POSTAL_CODE_INVALID");
  if (!phonePattern.test(phone) || phone.replace(/\D/g, "").length < 7) return authError("PHONE_INVALID");

  // Spam se bachav: ek IP se 15 minute mein 10 requests
  if (tooManyAttempts(request, "area-notify")) return authError("TOO_MANY_ATTEMPTS", 429);
  recordFailedAttempt(request, "area-notify");

  try {
    const { error } = await createSupabaseServiceClient()
      .from("area_requests")
      .insert({ postal_code: postalCode, full_name: name, phone_number: phone });
    if (error) return apiError(error, "Could not save your request");
    return Response.json({ ok: true }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return apiError(error, "Could not save your request");
  }
}
