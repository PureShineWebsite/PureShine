import "server-only";
import { cookies } from "next/headers";
import { createSupabaseServiceClient } from "@/lib/supabase/service-server";
import { sessionCookie, sessionCookieOptions, signSession, verifySession } from "./jwt";

// Customer ki details jo browser ko dikh sakti hain (password_hash kabhi nahi)
export const customerColumns = "id, full_name, email, phone_number, address, city_area, postal_code, created_at";

export const noStore = { "Cache-Control": "no-store" };

export function authError(code, status = 400, extra = {}) {
  return Response.json({ error: { ...extra, code, message: code } }, { status, headers: noStore });
}

// Cookie wala JWT check karke customer ka { id, name, email }, warna null
export async function readSession() {
  const store = await cookies();
  return verifySession(store.get(sessionCookie)?.value);
}

// JWT + database dono se: customer abhi bhi maujood hai? (account delete ho gaya ho to null)
// Password badalne se pehle bana token bhi null (forgot password ke baad purane saare login band)
export async function currentCustomer() {
  const session = await readSession();
  if (!session) return null;
  const { data, error } = await createSupabaseServiceClient()
    .from("customers")
    .select(`${customerColumns}, password_changed_at`)
    .eq("id", session.id)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const { password_changed_at: changedAt, ...customer } = data;
  if (changedAt && (session.issuedAt ?? 0) < Math.floor(Date.parse(changedAt) / 1000)) return null;
  return customer;
}

export async function startSession(customer, issuedAt) {
  const store = await cookies();
  store.set(sessionCookie, await signSession(customer, issuedAt), sessionCookieOptions);
}

export async function endSession() {
  const store = await cookies();
  store.set(sessionCookie, "", { ...sessionCookieOptions, maxAge: 0 });
}

// Browser ko bhejne layak customer object (form ke field names ke saath)
export function publicCustomer(row) {
  return {
    name: row.full_name,
    email: row.email,
    phone: row.phone_number,
    address: row.address,
    city: row.city_area,
    postalCode: row.postal_code ?? "",
    memberSince: row.created_at,
  };
}

// Doosri website se aayi POST request mana (CSRF se bachav; cookie SameSite=Lax bhi hai)
export function sameOrigin(request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === (request.headers.get("x-forwarded-host") ?? request.headers.get("host"));
  } catch {
    return false;
  }
}

// --- Input checks (database ke rules jaise hi) ---
const text = (value, max) => (typeof value === "string" ? value.trim().slice(0, max) : "");

export const emailPattern = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i;
export const phonePattern = /^\+?[0-9 -]{7,20}$/;

export function cleanProfile(body) {
  return {
    full_name: text(body?.name, 80),
    phone_number: text(body?.phone, 20),
    address: text(body?.address, 200),
    city_area: text(body?.city, 80),
    postal_code: text(body?.postalCode, 5),
  };
}

export function profileError(profile) {
  if (!profile.full_name) return "NAME_REQUIRED";
  if (!phonePattern.test(profile.phone_number) || profile.phone_number.replace(/\D/g, "").length < 7) {
    return "PHONE_INVALID";
  }
  if (profile.postal_code && !/^[0-9]{5}$/.test(profile.postal_code)) return "POSTAL_CODE_INVALID";
  return null;
}

export const cleanEmail = (value) => text(value, 120).toLowerCase();

// --- Login attempts ki seema: ek IP + email se 15 minute mein 10 galat koshish ---
// (Memory mein; ek server ke liye kaafi. Kai servers par chalana ho to Redis jaisa store lagana)
const attempts = new Map();
const windowMs = 15 * 60 * 1000;
const maxAttempts = 10;

function clientKey(request, email) {
  const ip = (request.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "local";
  return `${ip}|${email}`;
}

export function tooManyAttempts(request, email) {
  const entry = attempts.get(clientKey(request, email));
  return Boolean(entry && entry.until > Date.now() && entry.count >= maxAttempts);
}

export function recordFailedAttempt(request, email) {
  const key = clientKey(request, email);
  const now = Date.now();
  const entry = attempts.get(key);
  attempts.set(key, entry && entry.until > now ? { ...entry, count: entry.count + 1 } : { count: 1, until: now + windowMs });
  if (attempts.size > 5000) {
    for (const [k, v] of attempts) if (v.until <= now) attempts.delete(k);
  }
}

export function clearAttempts(request, email) {
  attempts.delete(clientKey(request, email));
}
