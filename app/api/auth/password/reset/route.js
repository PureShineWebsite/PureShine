import { checkCode } from "@/lib/auth/codes";
import { hashPassword } from "@/lib/auth/password";
import {
  authError,
  clearAttempts,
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

// POST /api/auth/password/reset  { email, code, password }  ->  { customer }  (+ JWT cookie)
// Sahi code par naya password; password_changed_at se baaki saare purane login band ho jaate hain.
export async function POST(request) {
  if (!sameOrigin(request)) return authError("NOT_ALLOWED", 403);
  const body = await request.json().catch(() => null);
  if (!body) return authError("BAD_REQUEST");
  const email = cleanEmail(body.email);
  const password = typeof body.password === "string" ? body.password : "";
  if (!email) return authError("CODE_EXPIRED");
  // Code check se pehle, taaki chhote password par code barbaad na ho
  if (password.length < 8 || password.length > 128) return authError("PASSWORD_TOO_SHORT");

  try {
    // Ek IP se bahut saare galat code (alag-alag emails par bhi) nahi
    if (tooManyAttempts(request, "code-check")) return authError("TOO_MANY_ATTEMPTS", 429);
    const result = await checkCode("reset", email, body.code);
    if (result.error) recordFailedAttempt(request, "code-check");
    if (result.error) return authError(result.error, result.error === "CODE_LOCKED" ? 429 : 400, { attemptsLeft: result.attemptsLeft });

    // Server ki ghadi se, agle poore second par: JWT iat seconds mein hota hai, to isi second mein
    // bane purane login bhi band hon; naya login (neeche) theek isi second ka banta hai
    const changedSeconds = Math.floor(Date.now() / 1000) + 1;
    const changedAt = new Date(changedSeconds * 1000).toISOString();
    const { data, error } = await createSupabaseServiceClient()
      .from("customers")
      .update({ password_hash: await hashPassword(password), password_changed_at: changedAt, updated_at: changedAt })
      .eq("email", email)
      .select(customerColumns)
      .maybeSingle();
    if (error) return apiError(error, "Could not reset password");
    if (!data) return authError("CODE_EXPIRED");

    // Login ki galat koshishon ki ginti saaf
    clearAttempts(request, email);
    await startSession(data, changedSeconds);
    return Response.json({ customer: publicCustomer(data) }, { headers: noStore });
  } catch (error) {
    return apiError(error, "Could not reset password");
  }
}
