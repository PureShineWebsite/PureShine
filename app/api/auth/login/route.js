import { burnPasswordCheck, verifyPassword } from "@/lib/auth/password";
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

// POST /api/auth/login  { email, password }  ->  { customer }  (+ JWT cookie)
export async function POST(request) {
  if (!sameOrigin(request)) return authError("NOT_ALLOWED", 403);
  const body = await request.json().catch(() => null);
  if (!body) return authError("BAD_REQUEST");

  const email = cleanEmail(body.email);
  const password = typeof body.password === "string" ? body.password.slice(0, 128) : "";
  if (!email || !password) return authError("INVALID_LOGIN", 401);
  if (tooManyAttempts(request, email)) return authError("TOO_MANY_ATTEMPTS", 429);

  try {
    const { data, error } = await createSupabaseServiceClient()
      .from("customers")
      .select(`${customerColumns}, password_hash`)
      // Signup par email lowercase mein save hota hai
      .eq("email", email)
      .maybeSingle();
    if (error) return apiError(error, "Could not sign in");

    const ok = data ? await verifyPassword(password, data.password_hash) : await burnPasswordCheck(password);
    if (!ok) {
      recordFailedAttempt(request, email);
      return authError("INVALID_LOGIN", 401);
    }

    clearAttempts(request, email);
    await startSession(data);
    return Response.json({ customer: publicCustomer(data) }, { headers: noStore });
  } catch (error) {
    return apiError(error, "Could not sign in");
  }
}
