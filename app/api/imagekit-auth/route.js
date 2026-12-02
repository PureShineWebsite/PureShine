import ImageKit from "@imagekit/nodejs";
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const publicKey = process.env.NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY;
  const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;

  if (!publicKey || !privateKey) {
    return NextResponse.json(
      { error: "ImageKit is not configured on the server." },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { error: "Sign in with an authorized admin account to upload images." },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  const { data: admin, error: adminError } = await supabase
    .from("admin_users")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (adminError) {
    return NextResponse.json(
      { error: "Could not verify admin access." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }

  if (!admin) {
    return NextResponse.json(
      { error: "This account is not authorized to upload images." },
      { status: 403, headers: { "Cache-Control": "no-store" } }
    );
  }

  const imageKit = new ImageKit({ privateKey });

  return NextResponse.json(
    { ...imageKit.helper.getAuthenticationParameters(), publicKey },
    { headers: { "Cache-Control": "no-store" } }
  );
}
