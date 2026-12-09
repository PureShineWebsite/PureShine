import { issueCode } from "@/lib/auth/codes";
import {
  authError,
  cleanEmail,
  emailPattern,
  noStore,
  recordFailedAttempt,
  sameOrigin,
  tooManyAttempts,
} from "@/lib/auth/session";
import { apiError } from "@/lib/supabase/public-server";
import { createSupabaseServiceClient } from "@/lib/supabase/service-server";

export const dynamic = "force-dynamic";

// POST /api/auth/password/forgot  { email }  ->  { ok: true }
// Jawab hamesha ek jaisa (account ho ya na ho), taaki koi pata na laga sake kaunsa email registered hai.
// Account ho to email par 6-digit code jaata hai.
export async function POST(request) {
  if (!sameOrigin(request)) return authError("NOT_ALLOWED", 403);
  const body = await request.json().catch(() => null);
  if (!body) return authError("BAD_REQUEST");
  const email = cleanEmail(body.email);
  if (!emailPattern.test(email)) return authError("EMAIL_INVALID");

  // Ek IP + email se bahut zyada requests nahi (login wali seema)
  const limitKey = `forgot:${email}`;
  if (tooManyAttempts(request, limitKey)) return authError("TOO_MANY_ATTEMPTS", 429);
  recordFailedAttempt(request, limitKey);

  try {
    const { data: customer, error } = await createSupabaseServiceClient()
      .from("customers")
      .select("id, full_name")
      .eq("email", email)
      .maybeSingle();
    if (error) return apiError(error, "Could not send reset code");

    if (customer) {
      const result = await issueCode("reset", email, { name: customer.full_name.split(" ")[0] });
      // Mail fail hua to batana zaroori (warna customer intezaar karta rahe); ye account ka pata nahi deta
      if (result.error === "EMAIL_SEND_FAILED") return authError(result.error, 502);
      // RESEND_TOO_SOON / TOO_MANY_CODES: chup-chaap ok (account hone ka pata na chale)
    }
    return Response.json({ ok: true, email, retryAfter: 60 }, { headers: noStore });
  } catch (error) {
    return apiError(error, "Could not send reset code");
  }
}
