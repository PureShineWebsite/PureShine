"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { bookingApi } from "@/lib/bookingApi";
import { CodeField, ResendButton, useCountdown } from "./AuthCode";
import Icon from "./Icon";
import { Field, control } from "./QuoteForm";
import { goldButton } from "./ui";
import { setCustomer } from "./useCustomer";

// Customer sign in / sign up. Server password check karke JWT httpOnly cookie set karta hai.
// Sign up do step mein: form -> email par 6-digit code -> code sahi ho tabhi account banta hai.

export const authErrorMessages = {
  INVALID_LOGIN: "Email or password is incorrect.",
  TOO_MANY_ATTEMPTS: "Too many attempts. Please wait 15 minutes and try again.",
  EMAIL_TAKEN: "An account with this email already exists. Please sign in instead.",
  EMAIL_INVALID: "Please enter a valid email address.",
  PASSWORD_TOO_SHORT: "Password must be at least 8 characters.",
  NAME_REQUIRED: "Please enter your name.",
  PHONE_INVALID: "Please enter a valid phone number.",
  POSTAL_CODE_INVALID: "Please enter a valid 5-digit postal code, or leave it empty.",
  AUTH_REQUIRED: "Your session has ended. Please sign in again.",
  CODE_INVALID: "That code is not correct. Please check the email and try again.",
  CODE_EXPIRED: "This code has expired. Please ask for a new code.",
  CODE_LOCKED: "Too many wrong codes. Please ask for a new code.",
  RESEND_TOO_SOON: "Please wait a moment before asking for another code.",
  TOO_MANY_CODES: "Too many codes sent. Please try again in an hour.",
  EMAIL_SEND_FAILED: "We couldn't send the email right now. Please try again in a minute.",
  NETWORK_OFFLINE: "We couldn't reach our server. Please check your internet connection and try again.",
  SERVER_UNAVAILABLE: "Our server is not responding right now. Please try again in a minute.",
};
export const authErrorMessage = (error) => {
  if (error?.code === "CODE_INVALID" && error.attemptsLeft) {
    return `That code is not correct. ${error.attemptsLeft} ${error.attemptsLeft === 1 ? "try" : "tries"} left.`;
  }
  return authErrorMessages[error?.code] ?? "Something went wrong. Please try again in a minute.";
};

// Sirf apni site ka path (open redirect se bachav), server ke safeNext() jaisa
function nextPath(value) {
  return value && value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/\\") ? value : "/account";
}

export default function AuthForm({ mode = "login" }) {
  const signup = mode === "signup";
  const router = useRouter();
  const params = useSearchParams();
  const next = nextPath(params.get("next"));
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // Signup: "form" ya "code" (email par code bhej diya)
  const [step, setStep] = useState("form");
  const [code, setCode] = useState("");
  const [notice, setNotice] = useState("");
  const [resendIn, setResendIn] = useCountdown(0);
  const signupBody = () => ({ name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim(), password: form.password });

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setError("");
  };
  const input = `${control} h-38 desk:h-29`;

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (signup && step === "form") {
        // Step 1: account nahi, sirf email par code
        const data = await bookingApi("/api/auth/signup", { method: "POST", body: signupBody() });
        setStep("code");
        setCode("");
        setResendIn(data?.retryAfter ?? 60);
        setBusy(false);
        return;
      }
      const { customer } = await bookingApi(
        signup ? "/api/auth/signup/verify" : "/api/auth/login",
        {
          method: "POST",
          body: signup ? { email: form.email.trim(), code } : { email: form.email.trim(), password: form.password },
        }
      );
      setCustomer(customer);
      router.replace(next);
      router.refresh();
    } catch (err) {
      if (err?.code === "RESEND_TOO_SOON" && signup && step === "form") {
        // Code pehle hi bheja ja chuka: seedha code wale step par
        setStep("code");
        setResendIn(err.retryAfter ?? 60);
      } else {
        setError(authErrorMessage(err));
      }
      if (err?.code === "CODE_LOCKED" || err?.code === "CODE_EXPIRED") setCode("");
      setBusy(false);
    }
  };

  const resend = async () => {
    if (busy || resendIn > 0) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const data = await bookingApi("/api/auth/signup", { method: "POST", body: signupBody() });
      setResendIn(data?.retryAfter ?? 60);
      setCode("");
      setNotice("We sent a new code. Only the newest code works.");
    } catch (err) {
      if (err?.retryAfter) setResendIn(err.retryAfter);
      setError(authErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const otherHref = `${signup ? "/login" : "/signup"}${params.get("next") ? `?next=${encodeURIComponent(next)}` : ""}`;
  const forgotHref = `/forgot-password${params.get("next") ? `?next=${encodeURIComponent(next)}` : ""}`;

  // Signup step 2: email par aaya code
  if (signup && step === "code") {
    return (
      <form onSubmit={submit} className="grid gap-14 text-ink desk:gap-12">
        <div className="flex flex-col items-center gap-8 text-center">
          <span className="flex size-48 items-center justify-center rounded-full bg-gold-grad text-navy-deep shadow-lg">
            <Icon name="mail" className="size-22" />
          </span>
          <h2 className="title-card font-bold text-navy">Check your email</h2>
          <p className="copy-sm text-muted">
            We sent a 6-digit code to <strong className="break-all text-navy">{form.email.trim()}</strong>. Enter it below
            to create your account. The code expires in 10 minutes.
          </p>
        </div>

        <CodeField value={code} onChange={(value) => { setCode(value); setError(""); }} />

        {error && (
          <p className="text-sm leading-relaxed text-brand-red" role="alert">
            {error}
          </p>
        )}
        {notice && !error && (
          <p className="text-sm leading-relaxed text-[#1a7f3c]" role="status">
            {notice}
          </p>
        )}

        <button
          type="submit"
          disabled={busy || code.length !== 6}
          aria-busy={busy}
          className={`${goldButton} mt-2 h-38 cursor-pointer rounded-full! text-[length:max(.99rem,var(--min-text))] disabled:cursor-not-allowed disabled:opacity-60 desk:h-30 desk:text-[length:max(.77rem,var(--min-text))]`}
        >
          {busy ? "Checking…" : "Verify & Create Account"}
        </button>

        <p className="copy-sm flex flex-wrap items-center justify-center gap-x-14 gap-y-6 text-center text-muted">
          <ResendButton secondsLeft={resendIn} busy={busy} onResend={resend} />
          <button
            type="button"
            onClick={() => {
              setStep("form");
              setError("");
              setNotice("");
            }}
            className="cursor-pointer font-semibold text-navy underline decoration-gold decoration-2 underline-offset-3 transition hover:text-[#b47f18]"
          >
            Change email
          </button>
        </p>
      </form>
    );
  }

  return (
    <form onSubmit={submit} className="grid gap-14 text-ink desk:gap-12">
      {next.startsWith("/book") && (
        <p className="copy-sm flex items-start gap-8 rounded-[.8rem] bg-gold/12 p-10 text-navy">
          <Icon name="calendar" className="mt-2 size-14 shrink-0 text-[#b47f18]" />
          {signup ? "Create a free account to book a service." : "Please sign in to book a service."} Your details
          will be filled in for you next time.
        </p>
      )}

      {signup && (
        <Field label="Full Name" icon="user" required>
          <input
            type="text"
            name="name"
            autoComplete="name"
            placeholder="Enter your name"
            required
            maxLength={80}
            pattern=".*\S.*"
            value={form.name}
            onChange={set("name")}
            className={input}
          />
        </Field>
      )}
      <Field label="Email" icon="mail" required>
        <input
          type="email"
          name="email"
          autoComplete="email"
          placeholder="you@example.com"
          required
          maxLength={120}
          value={form.email}
          onChange={set("email")}
          className={input}
        />
      </Field>
      {signup && (
        <Field label="Phone Number" icon="phone" required>
          <input
            type="tel"
            name="phone"
            autoComplete="tel"
            placeholder="+966 5X XXX XXXX"
            title="Enter a valid phone number (7-20 digits)"
            required
            pattern="\+?[0-9 \-]{7,20}"
            maxLength={20}
            value={form.phone}
            onChange={set("phone")}
            className={input}
          />
        </Field>
      )}
      <Field label="Password" icon="shield" hint={signup ? "At least 8 characters" : undefined} required>
        <input
          type={showPassword ? "text" : "password"}
          name="password"
          autoComplete={signup ? "new-password" : "current-password"}
          placeholder={signup ? "Create a password" : "Your password"}
          required
          minLength={signup ? 8 : 1}
          maxLength={128}
          value={form.password}
          onChange={set("password")}
          className={`${input} pr-36`}
        />
        <button
          type="button"
          onClick={() => setShowPassword((v) => !v)}
          aria-label={showPassword ? "Hide password" : "Show password"}
          aria-pressed={showPassword}
          className={`absolute right-8 flex size-24 cursor-pointer items-center justify-center rounded-full transition hover:text-[#b47f18] ${showPassword ? "text-[#b47f18]" : "text-navy/50"}`}
        >
          <Icon name="eye" className="size-14" />
        </button>
      </Field>
      {!signup && (
        <p className="-mt-6 text-right">
          <Link
            href={forgotHref}
            className="copy-sm font-semibold text-navy underline decoration-gold decoration-2 underline-offset-3 transition hover:text-[#b47f18]"
          >
            Forgot password?
          </Link>
        </p>
      )}

      {error && (
        <p className="text-sm leading-relaxed text-brand-red" role="alert">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={busy}
        aria-busy={busy}
        className={`${goldButton} mt-2 h-38 cursor-pointer rounded-full! text-[length:max(.99rem,var(--min-text))] disabled:cursor-not-allowed disabled:opacity-60 desk:h-30 desk:text-[length:max(.77rem,var(--min-text))]`}
      >
        {busy ? (signup ? "Sending code…" : "Signing in…") : signup ? "Create Account" : "Sign In"}
      </button>

      <p className="copy-sm text-center text-muted">
        {signup ? "Already have an account? " : "New here? "}
        <Link
          href={otherHref}
          className="font-semibold text-navy underline decoration-gold decoration-2 underline-offset-3 transition hover:text-[#b47f18]"
        >
          {signup ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </form>
  );
}
