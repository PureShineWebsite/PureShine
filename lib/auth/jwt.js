import { jwtVerify, SignJWT } from "jose";

// Customer session = JWT (HS256), httpOnly cookie mein. Server (API routes) aur proxy.js dono yahi use karte hain.
// Secret .env ke JWT_SECRET se aata hai (kam se kam 32 characters).

export const sessionCookie = "ps_customer";
export const sessionMaxAge = 60 * 60 * 24 * 7; // 7 din (seconds)

const issuer = "pureshine";
const audience = "pureshine:customer";

function secretKey() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("JWT_SECRET is missing or too short. Add a random value of 32+ characters to .env.");
  }
  return new TextEncoder().encode(secret);
}

// issuedAt (seconds): password reset ke baad naya login ek second aage, taaki usi second wale purane login band hon
export async function signSession(customer, issuedAt) {
  return new SignJWT({ name: customer.full_name, email: customer.email })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(customer.id)
    .setIssuer(issuer)
    .setAudience(audience)
    .setIssuedAt(issuedAt)
    .setExpirationTime(`${sessionMaxAge}s`)
    .sign(secretKey());
}

// Sahi token ho to { id, name, email }, warna null
export async function verifySession(token) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), { issuer, audience, algorithms: ["HS256"] });
    return payload.sub ? { id: payload.sub, name: payload.name, email: payload.email, issuedAt: payload.iat } : null;
  } catch {
    return null;
  }
}

export const sessionCookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: sessionMaxAge,
};

// Login ke baad wapas kahan jaana hai: sirf apni site ka path (open redirect se bachav)
export function safeNext(value, fallback = "/account") {
  return typeof value === "string" && value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/\\")
    ? value
    : fallback;
}
