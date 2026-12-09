import {
  authError,
  cleanProfile,
  currentCustomer,
  customerColumns,
  endSession,
  noStore,
  profileError,
  publicCustomer,
  sameOrigin,
  startSession,
} from "@/lib/auth/session";
import { apiError } from "@/lib/supabase/public-server";
import { createSupabaseServiceClient } from "@/lib/supabase/service-server";

export const dynamic = "force-dynamic";

// GET /api/auth/me  ->  { customer }  ya 401 (booking form ki autofill isi se hoti hai)
export async function GET() {
  try {
    const customer = await currentCustomer();
    if (!customer) {
      await endSession();
      return authError("AUTH_REQUIRED", 401);
    }
    return Response.json({ customer: publicCustomer(customer) }, { headers: noStore });
  } catch (error) {
    return apiError(error, "Could not load account");
  }
}

// PATCH /api/auth/me  { name, phone, address, city }  ->  { customer }
export async function PATCH(request) {
  if (!sameOrigin(request)) return authError("NOT_ALLOWED", 403);
  let session;
  try {
    session = await currentCustomer();
  } catch (error) {
    return apiError(error, "Could not check your account");
  }
  if (!session) return authError("AUTH_REQUIRED", 401);
  const body = await request.json().catch(() => null);
  if (!body) return authError("BAD_REQUEST");

  const profile = cleanProfile(body);
  const invalid = profileError(profile);
  if (invalid) return authError(invalid);

  try {
    const { data, error } = await createSupabaseServiceClient()
      .from("customers")
      .update({ ...profile, updated_at: new Date().toISOString() })
      .eq("id", session.id)
      .select(customerColumns)
      .maybeSingle();
    if (error) return apiError(error, "Could not update account");
    if (!data) return authError("AUTH_REQUIRED", 401);
    // Naam token mein bhi hai, isliye naya token
    await startSession(data);
    return Response.json({ customer: publicCustomer(data) }, { headers: noStore });
  } catch (error) {
    return apiError(error, "Could not update account");
  }
}
