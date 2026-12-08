import "server-only";
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

// Password ka hash scrypt se (Node mein built-in, koi extra package nahi).
// Format: scrypt$N$r$p$salt$hash  (salt aur hash base64 mein)
const N = 16384;
const r = 8;
const p = 1;
const keyLength = 64;

function derive(password, salt, params) {
  return new Promise((resolve, reject) =>
    scrypt(password, salt, keyLength, { ...params, maxmem: 64 * 1024 * 1024 }, (error, key) =>
      error ? reject(error) : resolve(key)
    )
  );
}

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const hash = await derive(password, salt, { N, r, p });
  return ["scrypt", N, r, p, salt.toString("base64"), hash.toString("base64")].join("$");
}

export async function verifyPassword(password, stored) {
  const [scheme, n, rr, pp, salt, hash] = String(stored ?? "").split("$");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  const expected = Buffer.from(hash, "base64");
  const actual = await derive(password, Buffer.from(salt, "base64"), { N: Number(n), r: Number(rr), p: Number(pp) });
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

// Email na mile tab bhi utna hi time lage, taaki koi time naap kar email ka pata na laga sake
let dummyHash;
export async function burnPasswordCheck(password) {
  dummyHash ??= await hashPassword("not-a-real-password");
  await verifyPassword(password, dummyHash);
  return false;
}
