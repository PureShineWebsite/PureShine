import { hashPassword } from "@/lib/auth/password";
import {
  authError,
  cleanEmail,
  cleanProfile,
  customerColumns,
  emailPattern,
  noStore,
  profileError,
  publicCustomer,
  sameOrigin,
  startSession,
} from "@/lib/auth/session";
import { apiError } from "@/lib/supabase/public-server";
import { createSupabaseServiceClient } from "@/lib/supabase/service-server";

export const dynamic = "force-dynamic";

// POST /api/auth/signup  { name, email, phone, password }  ->  { customer }  (+ JWT cookie)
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
    const { data, error } = await createSupabaseServiceClient()
      .from("customers")
      .insert({
        email,
        full_name: profile.full_name,
        phone_number: profile.phone_number,
        password_hash: await hashPassword(password),
      })
      .select(customerColumns)
      .single();
    // 23505 = unique email pehle se hai
    if (error?.code === "23505") return authError("EMAIL_TAKEN", 409);
    if (error) return apiError(error, "Could not create account");

    await startSession(data);
    return Response.json({ customer: publicCustomer(data) }, { status: 201, headers: noStore });
  } catch (error) {
    return apiError(error, "Could not create account");
  }
}
