"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { bookingApi } from "@/lib/bookingApi";
import Icon from "./Icon";
import { Field, control } from "./QuoteForm";
import { goldButton } from "./ui";
import { setCustomer } from "./useCustomer";

// Customer sign in / sign up. Server password check karke JWT httpOnly cookie set karta hai.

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
  NETWORK_OFFLINE: "We couldn't reach our server. Please check your internet connection and try again.",
  SERVER_UNAVAILABLE: "Our server is not responding right now. Please try again in a minute.",
};
export const authErrorMessage = (error) =>
  authErrorMessages[error?.code] ?? "Something went wrong. Please try again in a minute.";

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
    try {
      const { customer } = await bookingApi(signup ? "/api/auth/signup" : "/api/auth/login", {
        method: "POST",
        body: signup
          ? { name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim(), password: form.password }
          : { email: form.email.trim(), password: form.password },
      });
      setCustomer(customer);
      router.replace(next);
      router.refresh();
    } catch (err) {
      setError(authErrorMessage(err));
      setBusy(false);
    }
  };

  const otherHref = `${signup ? "/login" : "/signup"}${params.get("next") ? `?next=${encodeURIComponent(next)}` : ""}`;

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
        {busy ? (signup ? "Creating account…" : "Signing in…") : signup ? "Create Account" : "Sign In"}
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
