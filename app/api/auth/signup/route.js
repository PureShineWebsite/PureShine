import { issueCode } from "@/lib/auth/codes";
import { hashPassword } from "@/lib/auth/password";
import { authError, cleanEmail, cleanProfile, emailPattern, noStore, profileError, sameOrigin } from "@/lib/auth/session";
import { apiError } from "@/lib/supabase/public-server";
import { createSupabaseServiceClient } from "@/lib/supabase/service-server";

export const dynamic = "force-dynamic";

// POST /api/auth/signup  { name, email, phone, password }  ->  { pending: true, email, retryAfter }
// Account abhi NAHI banta: details email_codes mein rukti hain aur email par 6-digit code jaata hai.
// Account /api/auth/signup/verify par sahi code ke baad banta hai.
// "Resend code" bhi yahi route dobara call karta hai (60 second baad).
export async function POST(request) {
  if (!sameOrigin(request)) return authError("NOT_ALLOWED", 403);
  const body = await request.json().catch(() => null);
  if (!body) return authError("BAD_REQUEST");

  const email = cleanEmail(body.email);
  const password = typeof body.password === "string" ? body.password : "";
  const profile = cleanProfile(body);

  const invalid = profileError(profile);
  if (invalid) return authError(invalid);
  if (!emailPattern.test(email)) return authError("EMAIL_INVALID");
  if (password.length < 8 || password.length > 128) return authError("PASSWORD_TOO_SHORT");

  try {
    const { data: existing, error } = await createSupabaseServiceClient()
      .from("customers")
      .select("id")
      .eq("email", email)
      .maybeSingle();
    if (error) return apiError(error, "Could not create account");
    if (existing) return authError("EMAIL_TAKEN", 409);

    const result = await issueCode("signup", email, {
      name: profile.full_name,
      payload: {
        full_name: profile.full_name,
        phone_number: profile.phone_number,
        password_hash: await hashPassword(password),
      },
    });
    if (result.error === "RESEND_TOO_SOON") return authError(result.error, 429, { retryAfter: result.retryAfter });
    if (result.error === "TOO_MANY_CODES") return authError(result.error, 429);
    if (result.error) return authError(result.error, 502);

    return Response.json({ pending: true, email, retryAfter: result.retryAfter }, { status: 202, headers: noStore });
  } catch (error) {
    return apiError(error, "Could not create account");
  }
}
