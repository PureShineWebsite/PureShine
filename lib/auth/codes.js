import "server-only";
import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { codeEmail, sendEmail } from "@/lib/email/brevo";
import { createSupabaseServiceClient } from "@/lib/supabase/service-server";

// 6-digit email codes: signup (account banane se pehle) aur reset (forgot password).
// Table: public.email_codes (supabase/migrations/011_email_verification.sql)
// - Code sirf HMAC hash ke roop mein save hota hai
// - 10 minute mein expire, 5 galat koshish ke baad band
// - Dobara bhejna: 60 second baad, ek ghante mein 5 baar tak

export const codeMinutes = 10;
const maxAttempts = 5;
const resendSeconds = 60;
const maxSendsPerHour = 5;

const emails = {
  signup: {
    subject: "Your Pure Shine verification code",
    heading: "Verify your email",
    intro: "Use this code to finish creating your Pure Shine account.",
  },
  reset: {
    subject: "Your Pure Shine password reset code",
    heading: "Reset your password",
    intro: "Use this code to set a new password for your Pure Shine account.",
  },
};

function hashCode(purpose, email, code) {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET is missing.");
  return createHmac("sha256", secret).update(`${purpose}|${email}|${code}`).digest("hex");
}

const sameHash = (a, b) => {
  const x = Buffer.from(String(a), "hex");
  const y = Buffer.from(String(b), "hex");
  return x.length === y.length && x.length > 0 && timingSafeEqual(x, y);
};

// Naya code banao, save karo aur email bhejo.
// Return: { ok: true } ya { error: "RESEND_TOO_SOON", retryAfter } / { error: "TOO_MANY_CODES" } / { error: "EMAIL_SEND_FAILED" }
export async function issueCode(purpose, email, { name = "", payload = {} } = {}) {
  const db = createSupabaseServiceClient();
  const { data: existing, error: readError } = await db
    .from("email_codes")
    .select("sends, last_sent_at")
    .eq("purpose", purpose)
    .eq("email", email)
    .maybeSingle();
  if (readError) throw readError;

  const now = Date.now();
  let sends = 1;
  if (existing) {
    const since = now - Date.parse(existing.last_sent_at);
    if (since < resendSeconds * 1000) {
      // Naya mail abhi nahi, par details (signup: naam/phone/password) badli hon to wahi save ho,
      // warna purane code se purani details wala account ban jaata
      if (Object.keys(payload).length) {
        const { error: payloadError } = await db
          .from("email_codes")
          .update({ payload })
          .eq("purpose", purpose)
          .eq("email", email);
        if (payloadError) throw payloadError;
      }
      return { error: "RESEND_TOO_SOON", retryAfter: Math.ceil((resendSeconds * 1000 - since) / 1000) };
    }
    // Ghante ke andar dobara: ginti badhao, warna nayi shuruaat
    sends = since < 60 * 60 * 1000 ? existing.sends + 1 : 1;
    if (sends > maxSendsPerHour) return { error: "TOO_MANY_CODES" };
  }

  const code = String(randomInt(0, 1000000)).padStart(6, "0");
  const { error: saveError } = await db.from("email_codes").upsert(
    {
      purpose,
      email,
      code_hash: hashCode(purpose, email, code),
      payload,
      attempts: 0,
      sends,
      expires_at: new Date(now + codeMinutes * 60 * 1000).toISOString(),
      last_sent_at: new Date(now).toISOString(),
    },
    { onConflict: "purpose,email" }
  );
  if (saveError) throw saveError;

  const content = emails[purpose];
  try {
    await sendEmail({
      to: email,
      toName: name,
      subject: content.subject,
      ...codeEmail({ name, heading: content.heading, intro: content.intro, code, minutes: codeMinutes }),
    });
  } catch (error) {
    console.error("Could not send code email:", error.message);
    // Mail nahi gaya: turant dobara koshish ho sake (60s wait khatam), par ghante ki ginti wali window wahi rahe
    await db
      .from("email_codes")
      .update({ last_sent_at: new Date(now - resendSeconds * 1000).toISOString(), sends: Math.max(0, sends - 1) })
      .eq("purpose", purpose)
      .eq("email", email);
    return { error: "EMAIL_SEND_FAILED" };
  }
  return { ok: true, retryAfter: resendSeconds };
}

// Code check karo. Sahi ho to { ok: true, payload } aur code mita diya jaata hai (ek hi baar chalta hai).
// Galat: { error: "CODE_INVALID", attemptsLeft } / "CODE_EXPIRED" / "CODE_LOCKED"
export async function checkCode(purpose, email, code) {
  const db = createSupabaseServiceClient();
  // Koshish compare se PEHLE database mein atomic gini jaati hai (014_code_attempts.sql),
  // taaki ek saath bheji bahut saari requests bhi 5 se zyada code na aazma sakein
  const { data, error } = await db.rpc("claim_email_code", { p_purpose: purpose, p_email: email });
  if (error) throw error;
  const row = Array.isArray(data) ? data[0] : data;
  if (!row || row.status === "expired") return { error: "CODE_EXPIRED" };
  if (row.status === "locked") return { error: "CODE_LOCKED" };

  const clean = String(code ?? "").replace(/\D/g, "");
  if (clean.length !== 6 || !sameHash(hashCode(purpose, email, clean), row.code_hash)) {
    return row.attempts >= maxAttempts ? { error: "CODE_LOCKED" } : { error: "CODE_INVALID", attemptsLeft: maxAttempts - row.attempts };
  }

  // Ek code ek hi baar: pehle mitao (do request ek saath aayein to doosri fail)
  const { data: deleted, error: deleteError } = await db.from("email_codes").delete().eq("id", row.id).select("id");
  if (deleteError) throw deleteError;
  if (!deleted?.length) return { error: "CODE_EXPIRED" };
  return { ok: true, payload: row.payload };
}
