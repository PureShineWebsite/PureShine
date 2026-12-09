import { NextResponse } from "next/server";
import { safeNext, sessionCookie, verifySession } from "@/lib/auth/jwt";

// Page khulne se pehle JWT check (Next 16 mein middleware ka naam "proxy" hai).
// - /book, /account: bina login ke /login par bhejo (wapas aane ka rasta ?next= mein)
// - /login, /signup: pehle se login ho to seedha aage
// Asli suraksha API mein hai (/api/bookings bhi JWT check karta hai); ye sirf sahi page dikhata hai.

const protectedPaths = ["/book", "/account"];
const guestPaths = ["/login", "/signup", "/forgot-password"];

export async function proxy(request) {
  const { pathname, search } = request.nextUrl;
  const session = await verifySession(request.cookies.get(sessionCookie)?.value);

  if (protectedPaths.some((p) => pathname === p || pathname.startsWith(`${p}/`)) && !session) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", `${pathname}${search}`);
    const response = NextResponse.redirect(url);
    // Purana / kharab token ho to hata do
    if (request.cookies.has(sessionCookie)) response.cookies.delete(sessionCookie);
    return response;
  }

  if (guestPaths.includes(pathname) && session) {
    return NextResponse.redirect(new URL(safeNext(request.nextUrl.searchParams.get("next")), request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/book/:path*", "/account/:path*", "/login", "/signup", "/forgot-password"],
};
