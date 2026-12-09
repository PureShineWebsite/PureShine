"use client";

import { useEffect, useState } from "react";
import { Field, control } from "./QuoteForm";

// Email par aaye 6-digit code ka box, aur "Resend code" ka timer.
// Signup (AuthForm) aur forgot password (ForgotPasswordForm) dono yahi use karte hain.

export function CodeField({ value, onChange, autoFocus = true }) {
  return (
    <Field label="6-digit code" icon="shield" hint="Check your inbox and spam folder" required>
      <input
        type="text"
        name="code"
        inputMode="numeric"
        autoComplete="one-time-code"
        placeholder="••••••"
        required
        pattern="[0-9]{6}"
        title="Enter the 6-digit code from the email"
        maxLength={6}
        autoFocus={autoFocus}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 6))}
        className={`${control} h-38 text-center font-bold tracking-[0.5em] desk:h-29`}
      />
    </Field>
  );
}

// Kitne second baad dobara bhej sakte hain
export function useCountdown(initial = 0) {
  const [left, setLeft] = useState(initial);
  useEffect(() => {
    if (left <= 0) return undefined;
    const timer = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [left]);
  return [left, setLeft];
}

export function ResendButton({ secondsLeft, busy, onResend }) {
  return (
    <button
      type="button"
      onClick={onResend}
      disabled={secondsLeft > 0 || busy}
      className="cursor-pointer font-semibold text-navy underline decoration-gold decoration-2 underline-offset-3 transition hover:text-[#b47f18] disabled:cursor-not-allowed disabled:text-muted disabled:no-underline"
    >
      {secondsLeft > 0 ? `Resend code in ${secondsLeft}s` : "Resend code"}
    </button>
  );
}
