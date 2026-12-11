"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { formatDate, intlLocale, slotLabel } from "@/lib/booking";
import { bookingApi } from "@/lib/bookingApi";
import { formatPrice } from "@/lib/pricing";
import { site } from "@/lib/site";
import { authErrorMessage } from "./AuthForm";
import Icon from "./Icon";
import { Field, control } from "./QuoteForm";
import { goldButton } from "./ui";
import { setCustomer, signOut } from "./useCustomer";

// /account: saved details (booking form inhi se bharta hai) + customer ki bookings

const statusStyle = {
  New: "bg-[#e6edfb] text-navy",
  Confirmed: "bg-gold/20 text-[#7a5414]",
  Completed: "bg-[#e3f5ea] text-[#17703a]",
  Cancelled: "bg-brand-red/10 text-brand-red",
};

const steps = ["New", "Confirmed", "Completed"];
const REFRESH_MS = 20000; // chalu booking ho to har 20 second status check

// Status bina refresh ke update: server se nayi list (router.refresh form ki typed values nahi mitata).
// Chalu (New / Confirmed) booking ho tab har 20s, aur tab par wapas aate hi turant.
function useLiveBookings(bookings) {
  const router = useRouter();
  const hasOpen = bookings.some((b) => b.status === "New" || b.status === "Confirmed");

  useEffect(() => {
    let last = 0;
    const refresh = () => {
      // Tab par lautne par focus + visibilitychange dono aate hain: 2 second mein ek hi baar
      if (document.visibilityState !== "visible" || Date.now() - last < 2000) return;
      last = Date.now();
      router.refresh();
    };
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("focus", refresh);
    const timer = hasOpen ? window.setInterval(refresh, REFRESH_MS) : null;
    return () => {
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("focus", refresh);
      if (timer) window.clearInterval(timer);
    };
  }, [hasOpen, router]);
}

// Booking kahan tak pahunchi: New -> Confirmed -> Completed
function Progress({ status }) {
  const t = useTranslations();
  const current = steps.indexOf(status);
  return (
    <ol className="mt-12 grid grid-cols-3 gap-6" aria-label={t("account.progress")}>
      {steps.map((step, i) => (
        <li key={step} className="flex flex-col items-center gap-4 text-center">
          <span
            aria-hidden="true"
            className={`flex size-26 items-center justify-center rounded-full text-[.8rem] font-bold ${
              i <= current ? "bg-gold-grad text-navy-deep shadow-sm" : "bg-[#eef1f8] text-muted"
            }`}
          >
            {i < current || status === "Completed" ? <Icon name="tick" className="size-13" /> : i + 1}
          </span>
          <span className={`text-(length:--min-text) font-semibold ${i <= current ? "text-navy" : "text-muted"}`}>
            {t(`status.${step}`)}
            {i === current && <span className="sr-only">{t("account.current")}</span>}
          </span>
        </li>
      ))}
    </ol>
  );
}

function Profile({ customer }) {
  const t = useTranslations("account");
  const tf = useTranslations("fields");
  const ta = useTranslations("auth");
  const tc = useTranslations("common");
  const router = useRouter();
  const [form, setForm] = useState({
    name: customer.name,
    phone: customer.phone,
    address: customer.address,
    city: customer.city,
    postalCode: customer.postalCode ?? "",
  });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const input = `${control} h-38 desk:h-29`;
  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setMessage(null);
  };

  const save = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      const { customer: updated } = await bookingApi("/api/auth/me", { method: "PATCH", body: form });
      setCustomer(updated);
      setMessage({ ok: true, text: t("saved") });
      router.refresh();
    } catch (error) {
      if (error?.status === 401) router.replace("/login?next=/account");
      setMessage({ ok: false, text: authErrorMessage(ta, error) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save} className="grid gap-x-12 gap-y-14 sm:grid-cols-2 desk:gap-y-12">
      <div className="sm:col-span-2">
        <h2 className="title-card font-bold text-navy">{t("myDetails")}</h2>
        <p className="copy-sm mt-2 text-muted">{t("detailsHint")}</p>
      </div>
      <Field label={tf("fullName")} icon="user" required>
        <input type="text" autoComplete="name" required maxLength={80} pattern=".*\S.*" value={form.name} onChange={set("name")} className={input} />
      </Field>
      <Field label={tf("phone")} icon="phone" required>
        <input
          type="tel"
          autoComplete="tel"
          required
          pattern="\+?[0-9 \-]{7,20}"
          maxLength={20}
          value={form.phone}
          onChange={set("phone")}
          className={input}
        />
      </Field>
      <Field label={tf("address")} icon="pin">
        <input
          type="text"
          autoComplete="street-address"
          placeholder={tf("addressPlaceholder")}
          maxLength={200}
          value={form.address}
          onChange={set("address")}
          className={input}
        />
      </Field>
      <Field label={tf("city")} icon="building">
        <input
          type="text"
          autoComplete="address-level2"
          placeholder={tf("cityPlaceholder")}
          maxLength={80}
          value={form.city}
          onChange={set("city")}
          className={input}
        />
      </Field>
      <Field label={tf("postalCode")} icon="pin" hint={tf("postalHint")}>
        <input
          type="text"
          inputMode="numeric"
          autoComplete="postal-code"
          placeholder={tf("postalPlaceholder")}
          pattern="[0-9]{5}"
          title={tf("postalTitle")}
          maxLength={5}
          value={form.postalCode}
          onChange={(e) => {
            setForm((f) => ({ ...f, postalCode: e.target.value.replace(/\D/g, "").slice(0, 5) }));
            setMessage(null);
          }}
          className={input}
        />
      </Field>
      <Field label={tf("email")} icon="mail" hint={t("emailHint")}>
        <input type="email" readOnly tabIndex={-1} value={customer.email} className={`${input} cursor-default text-muted`} />
      </Field>

      {message && (
        <p className={`text-sm sm:col-span-2 ${message.ok ? "text-[#17703a]" : "text-brand-red"}`} role={message.ok ? "status" : "alert"}>
          {message.text}
        </p>
      )}
      <div className="sm:col-span-2">
        <button
          type="submit"
          disabled={busy}
          className={`${goldButton} h-36 cursor-pointer rounded-full! px-28 text-[length:max(.92rem,var(--min-text))] disabled:opacity-60 desk:h-29 desk:text-[length:max(.75rem,var(--min-text))]`}
        >
          {busy ? tc("saving") : t("saveDetails")}
        </button>
      </div>
    </form>
  );
}

function Bookings({ bookings, failed }) {
  const t = useTranslations();
  const locale = useLocale();
  // /account#PS-1001 (booking ke baad ya WhatsApp link se) -> wahi booking highlight
  const [highlight, setHighlight] = useState("");
  useEffect(() => {
    const ref = decodeURIComponent(window.location.hash.slice(1));
    if (!ref) return;
    setHighlight(ref);
    document.getElementById(`booking-${ref}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, []);

  if (failed) return <p className="copy-sm text-brand-red">{t("account.loadFailed")}</p>;
  if (!bookings.length) {
    return (
      <div className="flex flex-col items-center gap-10 rounded-[1rem] bg-[#f5f7fd] p-20 text-center">
        <Icon name="calendar" className="size-26 text-[#b47f18]" />
        <p className="copy-sm text-muted">{t("account.noBookings")}</p>
        <Link href="/book" className={`${goldButton} copy-sm rounded-full! px-18 py-7`}>
          {t("account.bookService")}
        </Link>
      </div>
    );
  }
  return (
    <ul className="grid gap-10">
      {bookings.map((b) => (
        <li
          key={b.reference}
          id={`booking-${b.reference}`}
          className={`scroll-mt-120 rounded-[1rem] border p-14 transition ${
            highlight === b.reference ? "border-gold ring-3 ring-gold/25" : "border-navy/8"
          }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-8">
            <div className="min-w-0">
              <p className="copy font-bold text-navy">{b.service}</p>
              <p className="text-(length:--min-text) font-semibold tracking-[0.12em] text-[#9a6c14] uppercase">{b.reference}</p>
            </div>
            <span className={`copy-sm rounded-full px-10 py-2 font-bold ${statusStyle[b.status] ?? statusStyle.New}`}>
              {t.has(`status.${b.status}`) ? t(`status.${b.status}`) : b.status}
            </span>
          </div>
          {b.status !== "Cancelled" && <Progress status={b.status} />}
          <p className="copy-sm mt-10 text-muted">{t(`statusMeaning.${t.has(`statusMeaning.${b.status}`) ? b.status : "New"}`)}</p>
          <dl className="copy-sm mt-10 grid gap-4 text-muted sm:grid-cols-2">
            <div className="flex items-center gap-6">
              <Icon name="calendar" className="size-13 shrink-0 text-navy/50" />
              <dt className="sr-only">{t("account.date")}</dt>
              <dd>{formatDate(b.date, { weekday: "short", day: "numeric", month: "short", year: "numeric" }, locale)}</dd>
            </div>
            <div className="flex items-center gap-6">
              <Icon name="clock" className="size-13 shrink-0 text-navy/50" />
              <dt className="sr-only">{t("account.time")}</dt>
              <dd>{slotLabel(b.slot, locale)}</dd>
            </div>
            <div className="flex items-center gap-6">
              <Icon name="users" className="size-13 shrink-0 text-navy/50" />
              <dt className="sr-only">{t("account.staff")}</dt>
              <dd>
                {t.has(`staff.${b.staffType}`) ? t(`staff.${b.staffType}`) : b.staffType}
                {b.worker && ` · ${b.worker}`}
              </dd>
            </div>
            <div className="flex min-w-0 items-center gap-6">
              <Icon name="pin" className="size-13 shrink-0 text-navy/50" />
              <dt className="sr-only">{t("account.address")}</dt>
              <dd className="truncate">{b.address}</dd>
            </div>
          </dl>
          <p className="copy-sm mt-10 flex flex-wrap items-baseline justify-between gap-6 border-t border-navy/8 pt-8">
            <span className="text-muted">
              {b.option ? `${b.option}${b.quantity > 1 ? ` × ${b.quantity}` : ""}` : t("account.price")}
            </span>
            <strong className="text-navy">
              {b.total !== null && b.total !== undefined ? formatPrice(b.total, locale) : t("account.onQuote")}
            </strong>
          </p>
          {(b.status === "New" || b.status === "Confirmed") && (
            <p className="mt-8 text-(length:--min-text) text-muted">
              {t("account.needChange")}{" "}
              <a
                href={`https://wa.me/${site.whatsapp}?text=${encodeURIComponent(t("account.whatsappText", { ref: b.reference }))}`}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#178a42] underline underline-offset-3"
              >
                {t("account.messageWhatsapp")}
              </a>
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}

export default function AccountPanel({ customer, bookings, bookingsFailed }) {
  const t = useTranslations("account");
  const locale = useLocale();
  const router = useRouter();
  useLiveBookings(bookings);
  const [leaving, setLeaving] = useState(false);

  const logout = async () => {
    setLeaving(true);
    await signOut().catch(() => {});
    router.replace("/");
    router.refresh();
  };

  return (
    <div className="grid gap-16 desk:grid-cols-[1fr_1.15fr] desk:items-start">
      <div className="card-shadow rounded-[1.6rem] border border-navy/5 bg-white p-20 desk:p-28">
        <Profile customer={customer} />
        <div className="mt-20 flex flex-wrap items-center justify-between gap-10 border-t border-navy/8 pt-16">
          <p className="copy-sm text-muted">
            {t("memberSince", {
              date: new Date(customer.memberSince).toLocaleDateString(intlLocale(locale), { month: "long", year: "numeric", timeZone: "UTC" }),
            })}
          </p>
          <button
            type="button"
            onClick={logout}
            disabled={leaving}
            className="copy-sm cursor-pointer rounded-full border border-navy/20 px-16 py-6 font-semibold text-navy transition hover:border-brand-red hover:text-brand-red disabled:opacity-60"
          >
            {leaving ? t("signingOut") : t("signOut")}
          </button>
        </div>
      </div>

      <div className="card-shadow rounded-[1.6rem] border border-navy/5 bg-white p-20 desk:p-28">
        <div className="mb-14 flex flex-wrap items-center justify-between gap-10">
          <h2 className="title-card font-bold text-navy">{t("myBookings")}</h2>
          <Link href="/book" className={`${goldButton} copy-sm rounded-full! px-16 py-6`}>
            <Icon name="plus" className="size-12" />
            {t("newBooking")}
          </Link>
        </div>
        <Bookings bookings={bookings} failed={bookingsFailed} />
      </div>
    </div>
  );
}
