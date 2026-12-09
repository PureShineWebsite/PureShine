"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { bookingApi } from "@/lib/bookingApi";
import { CodeField, ResendButton, useCountdown } from "./AuthCode";
import { authErrorMessage } from "./AuthForm";
import Icon from "./Icon";
import { Field, control } from "./QuoteForm";
import { goldButton } from "./ui";
import { setCustomer } from "./useCustomer";

// Forgot password: email -> email par 6-digit code -> code + naya password -> login
// Server account ho ya na ho, ek jaisa jawab deta hai (app/api/auth/password/forgot/route.js).

function nextPath(value) {
  return value && value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/\\") ? value : "/account";
}

const submitClass = `${goldButton} mt-2 h-38 cursor-pointer rounded-full! text-[length:max(.99rem,var(--min-text))] disabled:cursor-not-allowed disabled:opacity-60 desk:h-30 desk:text-[length:max(.77rem,var(--min-text))]`;
const linkClass =
  "cursor-pointer font-semibold text-navy underline decoration-gold decoration-2 underline-offset-3 transition hover:text-[#b47f18]";

export default function ForgotPasswordForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = nextPath(params.get("next"));
  const [step, setStep] = useState("email"); // "email" | "code"
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [resendIn, setResendIn] = useCountdown(0);
  const input = `${control} h-38 desk:h-29`;
  const loginHref = `/login${params.get("next") ? `?next=${encodeURIComponent(next)}` : ""}`;

  const sendCode = async () => {
    const data = await bookingApi("/api/auth/password/forgot", { method: "POST", body: { email: email.trim() } });
    setResendIn(data?.retryAfter ?? 60);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (step === "email") {
        await sendCode();
        setStep("code");
        setCode("");
      } else {
        const { customer } = await bookingApi("/api/auth/password/reset", {
          method: "POST",
          body: { email: email.trim(), code, password },
        });
        setCustomer(customer);
        router.replace(next);
        router.refresh();
        return;
      }
    } catch (err) {
      setError(authErrorMessage(err));
      if (err?.code === "CODE_LOCKED" || err?.code === "CODE_EXPIRED") setCode("");
    }
    setBusy(false);
  };

  const resend = async () => {
    if (busy || resendIn > 0) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await sendCode();
      setCode("");
      setNotice("If an account exists, we sent a new code. Only the newest code works.");
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const messages = (
    <>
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
    </>
  );

  if (step === "email") {
    return (
      <form onSubmit={submit} className="grid gap-14 text-ink desk:gap-12">
        <p className="copy-sm text-muted">
          Enter the email you signed up with. We will send you a 6-digit code to set a new password.
        </p>
        <Field label="Email" icon="mail" required>
          <input
            type="email"
            name="email"
            autoComplete="email"
            placeholder="you@example.com"
            required
            maxLength={120}
            autoFocus
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setError("");
            }}
            className={input}
          />
        </Field>
        {messages}
        <button type="submit" disabled={busy} aria-busy={busy} className={submitClass}>
          {busy ? "Sending code…" : "Send Code"}
        </button>
        <p className="copy-sm text-center text-muted">
          Remembered it?{" "}
          <Link href={loginHref} className={linkClass}>
            Sign in
          </Link>
        </p>
      </form>
    );
  }

  return (
    <form onSubmit={submit} className="grid gap-14 text-ink desk:gap-12">
      <div className="flex flex-col items-center gap-8 text-center">
        <span className="flex size-48 items-center justify-center rounded-full bg-gold-grad text-navy-deep shadow-lg">
          <Icon name="mail" className="size-22" />
        </span>
        <h2 className="title-card font-bold text-navy">Check your email</h2>
        <p className="copy-sm text-muted">
          If an account exists for <strong className="break-all text-navy">{email.trim()}</strong>, we sent a 6-digit
          code. It expires in 10 minutes.
        </p>
      </div>

      <CodeField
        value={code}
        onChange={(value) => {
          setCode(value);
          setError("");
        }}
      />
      <Field label="New Password" icon="shield" hint="At least 8 characters" required>
        <input
          type={showPassword ? "text" : "password"}
          name="password"
          autoComplete="new-password"
          placeholder="Create a new password"
          required
          minLength={8}
          maxLength={128}
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            setError("");
          }}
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
      {messages}
      <button type="submit" disabled={busy || code.length !== 6 || password.length < 8} aria-busy={busy} className={submitClass}>
        {busy ? "Saving…" : "Set New Password"}
      </button>
      <p className="copy-sm flex flex-wrap items-center justify-center gap-x-14 gap-y-6 text-center text-muted">
        <ResendButton secondsLeft={resendIn} busy={busy} onResend={resend} />
        <button
          type="button"
          className={linkClass}
          onClick={() => {
            setStep("email");
            setError("");
            setNotice("");
          }}
        >
          Change email
        </button>
      </p>
      <p className="text-center text-(length:--min-text) text-muted">
        After you set a new password, you will be signed out on all other devices.
      </p>
    </form>
  );
}
