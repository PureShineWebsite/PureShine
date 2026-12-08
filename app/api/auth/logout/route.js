import { NextResponse } from "next/server";
import { safeNext, sessionCookie, sessionCookieOptions } from "@/lib/auth/jwt";
import { authError, endSession, noStore, sameOrigin } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

// GET /api/auth/logout?next=/login  ->  cookie hata kar redirect
// (Server page cookie nahi hata sakta; account delete ho gaya ho to wo yahan bhejta hai)
export async function GET(request) {
  const next = safeNext(new URL(request.url).searchParams.get("next"), "/login");
  const response = NextResponse.redirect(new URL(next, request.url), 303);
  response.cookies.set(sessionCookie, "", { ...sessionCookieOptions, maxAge: 0 });
  return response;
}

// POST /api/auth/logout  ->  JWT cookie hata deta hai
export async function POST(request) {
  if (!sameOrigin(request)) return authError("NOT_ALLOWED", 403);
  await endSession();
  return Response.json({ ok: true }, { headers: noStore });
}
