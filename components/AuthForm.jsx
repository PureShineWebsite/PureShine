"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { bookingApi } from "@/lib/bookingApi";
import Icon from "./Icon";
import { Field, control } from "./QuoteForm";
import { goldButton } from "./ui";
import { setCustomer } from "./useCustomer";

// Customer sign in / sign up. Server password check karke JWT httpOnly cookie set karta hai.

// Error code -> customer ki language mein message (messages ke "auth.errors"). t = useTranslations("auth")
export const authErrorMessage = (t, error) =>
  error?.code && t.has(`errors.${error.code}`) ? t(`errors.${error.code}`) : t("errors.default");

// Sirf apni site ka path (open redirect se bachav), server ke safeNext() jaisa.
// next bina language prefix ke hota hai (/book); router apne aap /ar/book bana deta hai.
function nextPath(value) {
  return value && value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/\\") ? value : "/account";
}

export default function AuthForm({ mode = "login" }) {
  const signup = mode === "signup";
  const t = useTranslations("auth");
  const tf = useTranslations("fields");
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
      setError(authErrorMessage(t, err));
      setBusy(false);
    }
  };

  const otherHref = `${signup ? "/login" : "/signup"}${params.get("next") ? `?next=${encodeURIComponent(next)}` : ""}`;

  return (
    <form onSubmit={submit} className="grid gap-14 text-ink desk:gap-12">
      {next.startsWith("/book") && (
        <p className="copy-sm flex items-start gap-8 rounded-[.8rem] bg-gold/12 p-10 text-navy">
          <Icon name="calendar" className="mt-2 size-14 shrink-0 text-[#b47f18]" />
          {signup ? t("bookSignup") : t("bookLogin")} {t("filledNextTime")}
        </p>
      )}

      {signup && (
        <Field label={tf("fullName")} icon="user" required>
          <input
            type="text"
            name="name"
            autoComplete="name"
            placeholder={tf("enterName")}
            required
            maxLength={80}
            pattern=".*\S.*"
            value={form.name}
            onChange={set("name")}
            className={input}
          />
        </Field>
      )}
      <Field label={tf("email")} icon="mail" required>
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
        <Field label={tf("phone")} icon="phone" required>
          <input
            type="tel"
            name="phone"
            autoComplete="tel"
            placeholder="+966 5X XXX XXXX"
            title={tf("phoneTitle")}
            required
            pattern="\+?[0-9 \-]{7,20}"
            maxLength={20}
            value={form.phone}
            onChange={set("phone")}
            className={input}
          />
        </Field>
      )}
      <Field label={tf("password")} icon="shield" hint={signup ? t("passwordHint") : undefined} required>
        <input
          type={showPassword ? "text" : "password"}
          name="password"
          autoComplete={signup ? "new-password" : "current-password"}
          placeholder={signup ? t("createPassword") : t("yourPassword")}
          required
          minLength={signup ? 8 : 1}
          maxLength={128}
          value={form.password}
          onChange={set("password")}
          className={`${input} pe-36`}
        />
        <button
          type="button"
          onClick={() => setShowPassword((v) => !v)}
          aria-label={showPassword ? t("hidePassword") : t("showPassword")}
          aria-pressed={showPassword}
          className={`absolute end-8 flex size-24 cursor-pointer items-center justify-center rounded-full transition hover:text-[#b47f18] ${showPassword ? "text-[#b47f18]" : "text-navy/50"}`}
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
        {busy ? (signup ? t("creating") : t("signingIn")) : signup ? t("createAccount") : t("signIn")}
      </button>

      <p className="copy-sm text-center text-muted">
        {signup ? t("haveAccount") : t("newHere")}
        <Link
          href={otherHref}
          className="font-semibold text-navy underline decoration-gold decoration-2 underline-offset-3 transition hover:text-[#b47f18]"
        >
          {signup ? t("signInLink") : t("createLink")}
        </Link>
      </p>
    </form>
  );
}
