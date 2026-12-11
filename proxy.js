import createMiddleware from "next-intl/middleware";
import { NextResponse } from "next/server";
import { safeNext, sessionCookie, verifySession } from "@/lib/auth/jwt";
import { routing, splitLocale } from "@/i18n/routing";

// Page khulne se pehle (Next 16 mein middleware ka naam "proxy" hai):
// 1. Language: /ar/... Arabic, baaki English (next-intl)
// 2. JWT check:
//    - /book, /account: bina login ke /login par bhejo (wapas aane ka rasta ?next= mein, bina language prefix ke)
//    - /login, /signup: pehle se login ho to seedha aage
// Asli suraksha API mein hai (/api/bookings bhi JWT check karta hai); ye sirf sahi page dikhata hai.

const handleI18n = createMiddleware(routing);

const protectedPaths = ["/book", "/account"];
const guestPaths = ["/login", "/signup"];

export async function proxy(request) {
  const { pathname, search } = request.nextUrl;
  const { prefix, path } = splitLocale(pathname);
  const isProtected = protectedPaths.some((p) => path === p || path.startsWith(`${p}/`));
  const isGuest = guestPaths.includes(path);

  if (isProtected || isGuest) {
    const session = await verifySession(request.cookies.get(sessionCookie)?.value);

    if (isProtected && !session) {
      const url = new URL(`${prefix}/login`, request.url);
      url.searchParams.set("next", `${path}${search}`);
      const response = NextResponse.redirect(url);
      // Purana / kharab token ho to hata do
      if (request.cookies.has(sessionCookie)) response.cookies.delete(sessionCookie);
      return response;
    }

    if (isGuest && session) {
      const next = safeNext(request.nextUrl.searchParams.get("next"));
      return NextResponse.redirect(new URL(`${prefix}${next}`, request.url));
    }
  }

  return handleI18n(request);
}

export const config = {
  // API, admin panel, Next ki files aur public files (jinke naam mein ".") language routing se bahar
  matcher: ["/((?!api|admin|_next|_vercel|.*\\..*).*)"],
};
