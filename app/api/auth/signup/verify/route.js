import { checkCode } from "@/lib/auth/codes";
import {
  authError,
  cleanEmail,
  customerColumns,
  noStore,
  publicCustomer,
  recordFailedAttempt,
  sameOrigin,
  startSession,
  tooManyAttempts,
} from "@/lib/auth/session";
import { apiError } from "@/lib/supabase/public-server";
import { createSupabaseServiceClient } from "@/lib/supabase/service-server";

export const dynamic = "force-dynamic";

// POST /api/auth/signup/verify  { email, code }  ->  { customer }  (+ JWT cookie)
// Sahi code par hi account banta hai (signup ke waqt ruki hui details se).
export async function POST(request) {
  if (!sameOrigin(request)) return authError("NOT_ALLOWED", 403);
  const body = await request.json().catch(() => null);
  if (!body) return authError("BAD_REQUEST");
  const email = cleanEmail(body.email);
  if (!email) return authError("CODE_EXPIRED");

  try {
    // Ek IP se bahut saare galat code (alag-alag emails par bhi) nahi
    if (tooManyAttempts(request, "code-check")) return authError("TOO_MANY_ATTEMPTS", 429);
    const result = await checkCode("signup", email, body.code);
    if (result.error) recordFailedAttempt(request, "code-check");
    if (result.error) return authError(result.error, result.error === "CODE_LOCKED" ? 429 : 400, { attemptsLeft: result.attemptsLeft });

    const { full_name, phone_number, password_hash } = result.payload ?? {};
    if (!full_name || !phone_number || !password_hash) return authError("CODE_EXPIRED");

    const { data, error } = await createSupabaseServiceClient()
      .from("customers")
      .insert({ email, full_name, phone_number, password_hash })
      .select(customerColumns)
      .single();
    // 23505 = beech mein kisi ne isi email se account bana liya
    if (error?.code === "23505") return authError("EMAIL_TAKEN", 409);
    if (error) return apiError(error, "Could not create account");

    await startSession(data);
    return Response.json({ customer: publicCustomer(data) }, { status: 201, headers: noStore });
  } catch (error) {
    return apiError(error, "Could not create account");
  }
}
