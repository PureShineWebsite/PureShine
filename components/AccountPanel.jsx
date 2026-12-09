"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatDate, slotLabel } from "@/lib/booking";
import { bookingApi } from "@/lib/bookingApi";
import { formatPrice } from "@/lib/pricing";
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

function Profile({ customer }) {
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
      setMessage({ ok: true, text: "Your details are saved." });
      router.refresh();
    } catch (error) {
      if (error?.status === 401) router.replace("/login?next=/account");
      setMessage({ ok: false, text: authErrorMessage(error) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save} className="grid gap-x-12 gap-y-14 sm:grid-cols-2 desk:gap-y-12">
      <div className="sm:col-span-2">
        <h2 className="title-card font-bold text-navy">My details</h2>
        <p className="copy-sm mt-2 text-muted">These are filled in automatically when you book.</p>
      </div>
      <Field label="Full Name" icon="user" required>
        <input type="text" autoComplete="name" required maxLength={80} pattern=".*\S.*" value={form.name} onChange={set("name")} className={input} />
      </Field>
      <Field label="Phone Number" icon="phone" required>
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
      <Field label="Address" icon="pin">
        <input
          type="text"
          autoComplete="street-address"
          placeholder="Building, street and district"
          maxLength={200}
          value={form.address}
          onChange={set("address")}
          className={input}
        />
      </Field>
      <Field label="City / Area" icon="building">
        <input
          type="text"
          autoComplete="address-level2"
          placeholder="e.g. Al Jubail"
          maxLength={80}
          value={form.city}
          onChange={set("city")}
          className={input}
        />
      </Field>
      <Field label="Postal Code" icon="pin" hint="5 digits">
        <input
          type="text"
          inputMode="numeric"
          autoComplete="postal-code"
          placeholder="e.g. 35514"
          pattern="[0-9]{5}"
          title="Enter your 5-digit postal code"
          maxLength={5}
          value={form.postalCode}
          onChange={(e) => {
            setForm((f) => ({ ...f, postalCode: e.target.value.replace(/\D/g, "").slice(0, 5) }));
            setMessage(null);
          }}
          className={input}
        />
      </Field>
      <Field label="Email" icon="mail" hint="Used to sign in">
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
          {busy ? "Saving…" : "Save details"}
        </button>
      </div>
    </form>
  );
}

function Bookings({ bookings, failed }) {
  if (failed) return <p className="copy-sm text-brand-red">We couldn&apos;t load your bookings. Please refresh the page.</p>;
  if (!bookings.length) {
    return (
      <div className="flex flex-col items-center gap-10 rounded-[1rem] bg-[#f5f7fd] p-20 text-center">
        <Icon name="calendar" className="size-26 text-[#b47f18]" />
        <p className="copy-sm text-muted">You haven&apos;t booked a service yet.</p>
        <Link href="/book" className={`${goldButton} copy-sm rounded-full! px-18 py-7`}>
          Book a service
        </Link>
      </div>
    );
  }
  return (
    <ul className="grid gap-10">
      {bookings.map((b) => (
        <li key={b.reference} className="rounded-[1rem] border border-navy/8 p-14">
          <div className="flex flex-wrap items-start justify-between gap-8">
            <div className="min-w-0">
              <p className="copy font-bold text-navy">{b.service}</p>
              <p className="text-(length:--min-text) font-semibold tracking-[0.12em] text-[#9a6c14] uppercase">{b.reference}</p>
            </div>
            <span className={`copy-sm rounded-full px-10 py-2 font-bold ${statusStyle[b.status] ?? statusStyle.New}`}>{b.status}</span>
          </div>
          <dl className="copy-sm mt-10 grid gap-4 text-muted sm:grid-cols-2">
            <div className="flex items-center gap-6">
              <Icon name="calendar" className="size-13 shrink-0 text-navy/50" />
              <dt className="sr-only">Date</dt>
              <dd>{formatDate(b.date, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</dd>
            </div>
            <div className="flex items-center gap-6">
              <Icon name="clock" className="size-13 shrink-0 text-navy/50" />
              <dt className="sr-only">Time</dt>
              <dd>{slotLabel(b.slot)}</dd>
            </div>
            <div className="flex items-center gap-6">
              <Icon name="users" className="size-13 shrink-0 text-navy/50" />
              <dt className="sr-only">Staff</dt>
              <dd>
                {b.staffType}
                {b.worker && ` · ${b.worker}`}
              </dd>
            </div>
            <div className="flex min-w-0 items-center gap-6">
              <Icon name="pin" className="size-13 shrink-0 text-navy/50" />
              <dt className="sr-only">Address</dt>
              <dd className="truncate">{b.address}</dd>
            </div>
          </dl>
          <p className="copy-sm mt-10 flex flex-wrap items-baseline justify-between gap-6 border-t border-navy/8 pt-8">
            <span className="text-muted">
              {b.option ? `${b.option}${b.quantity > 1 ? ` × ${b.quantity}` : ""}` : "Price"}
            </span>
            <strong className="text-navy">
              {b.total !== null && b.total !== undefined ? formatPrice(b.total) : "On quote"}
            </strong>
          </p>
        </li>
      ))}
    </ul>
  );
}

export default function AccountPanel({ customer, bookings, bookingsFailed }) {
  const router = useRouter();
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
            Member since {new Date(customer.memberSince).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" })}
          </p>
          <button
            type="button"
            onClick={logout}
            disabled={leaving}
            className="copy-sm cursor-pointer rounded-full border border-navy/20 px-16 py-6 font-semibold text-navy transition hover:border-brand-red hover:text-brand-red disabled:opacity-60"
          >
            {leaving ? "Signing out…" : "Sign out"}
          </button>
        </div>
      </div>

      <div className="card-shadow rounded-[1.6rem] border border-navy/5 bg-white p-20 desk:p-28">
        <div className="mb-14 flex flex-wrap items-center justify-between gap-10">
          <h2 className="title-card font-bold text-navy">My bookings</h2>
          <Link href="/book" className={`${goldButton} copy-sm rounded-full! px-16 py-6`}>
            <Icon name="plus" className="size-12" />
            New booking
          </Link>
        </div>
        <Bookings bookings={bookings} failed={bookingsFailed} />
      </div>
    </div>
  );
}
