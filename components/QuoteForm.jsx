"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  addDays,
  bookableDates,
  bookingErrorCode,
  bookingErrorMessage,
  defaultBookingSettings,
  formatDate,
  riyadhNow,
  slotHasPassed,
  slotLabel,
  slotPeriod,
  slotsFor,
} from "@/lib/booking";
import { hiringPlans, isMaintenance, services as defaultServices, site, staffTypes } from "@/lib/site";
import { bookingApi } from "@/lib/bookingApi";
import Dropdown from "./Dropdown";
import Icon from "./Icon";
import useCmsServices from "./useCmsServices";
import useCustomer, { loadCustomer, setCustomer } from "./useCustomer";
import { goldButton } from "./ui";

// Booking form: pehle "Request a Quote" tha, ab date + time slot ke saath booking banata hai.
// Database ka create_booking() function saare rules check karta hai (slot full, chhutti, etc.)
// Browser seedha Supabase ko nahi, hamare /api/bookings ko call karta hai (app/api/bookings/route.js).
// Sirf signed-in customer booking kar sakta hai (JWT cookie); naam, phone, address account se pehle se bhare hote hain.

const empty = {
  name: "",
  phone: "",
  service: "",
  staffType: "",
  date: "",
  slot: "",
  address: "",
  city: "",
  message: "",
};
// Account ki saved details -> form ke fields
const profileFields = (customer) =>
  customer ? { name: customer.name ?? "", phone: customer.phone ?? "", address: customer.address ?? "", city: customer.city ?? "" } : {};

const defaultServiceNames = defaultServices.map((s) => s.title);
const planNames = hiringPlans.map((p) => p.title);

// Sirf list wali values hi accept hoti hain (URL / event se)
function allowed({ service, staffType, plan }, serviceNames = defaultServiceNames) {
  return {
    // Hiring option "Requirement Details" mein likha aata hai
    ...(planNames.includes(plan) && { message: `Hiring option: ${plan}` }),
    ...(serviceNames.includes(service) && { service, date: "", slot: "" }),
    ...(staffTypes.includes(staffType) && { staffType }),
  };
}

// Booking settings (chhutti, slots) database se, na mile to defaults
// Admin slots/chhutti badle to: customer tab par wapas aaye ya booking mana ho, tab dobara load
function useBookingSettings() {
  const [settings, setSettings] = useState(defaultBookingSettings);
  const reload = useCallback(async () => {
    try {
      const data = await bookingApi("/api/bookings");
      if (data?.settings) setSettings({ ...defaultBookingSettings, ...data.settings });
    } catch (error) {
      // Na mile to defaults se kaam chalta hai; booking ke waqt database phir bhi check karta hai
      console.warn("Using default booking settings:", error.message);
    }
  }, []);

  useEffect(() => {
    void reload();
    const onVisible = () => document.visibilityState === "visible" && void reload();
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [reload]);

  return [settings, reload];
}

// Upar label, neeche icon ke saath input
export function Field({ label, icon, hint, required = false, textarea = false, className = "", children }) {
  return (
    <label className={`group flex min-w-0 flex-col gap-5 ${className}`}>
      <span className="copy-sm flex flex-wrap items-baseline justify-between gap-x-8 font-semibold text-navy">
        <span>
          {label}
          {required && <span className="text-brand-red"> *</span>}
        </span>
        {hint && <span className="text-(length:--min-text) font-medium text-muted">{hint}</span>}
      </span>
      <span
        className={`relative flex rounded-[.8rem] border border-navy/12 bg-[#f5f7fd] transition focus-within:border-gold focus-within:bg-white focus-within:ring-3 focus-within:ring-gold/25 hover:border-gold/70 ${textarea ? "items-start" : "items-center"}`}
      >
        <Icon
          name={icon}
          className={`pointer-events-none absolute left-11 size-13 text-navy/50 transition group-focus-within:text-[#b47f18] ${textarea ? "top-11 desk:top-9" : ""}`}
        />
        {children}
      </span>
    </label>
  );
}

export const control =
  "w-full rounded-[.8rem] bg-transparent pr-10 pl-32 text-[length:max(.94rem,var(--min-text))] text-ink outline-none placeholder:text-muted/70 desk:text-[length:max(.72rem,var(--min-text))]";

function Success({ booking, onReset }) {
  const text = [
    `Hello ${site.brand}, I just booked a service.`,
    `Booking: ${booking.reference}`,
    `Service: ${booking.service}`,
    `Date: ${formatDate(booking.date, { weekday: "long", day: "numeric", month: "long" })}`,
    `Time: ${slotLabel(booking.slot)}`,
  ].join("\n");

  return (
    <div className="flex flex-col items-center gap-10 py-10 text-center sm:col-span-2" role="status">
      <span className="flex size-54 items-center justify-center rounded-full bg-gold-grad text-navy-deep shadow-lg">
        <Icon name="tick" className="size-26" />
      </span>
      <h3 className="title-card font-bold text-navy">Booking received!</h3>
      <p className="copy-sm text-muted">
        Your booking number is <strong className="text-navy">{booking.reference}</strong>. Save it to track your
        booking. Our team will confirm it on WhatsApp or by phone.
      </p>
      <dl className="copy-sm mt-4 grid w-full max-w-320 gap-6 rounded-[1rem] bg-[#f5f7fd] p-14 text-left">
        {[
          ["Service", booking.service],
          ["Date", formatDate(booking.date, { weekday: "long", day: "numeric", month: "long" })],
          ["Time", slotLabel(booking.slot)],
        ].map(([label, value]) => (
          <div key={label} className="flex justify-between gap-10">
            <dt className="text-muted">{label}</dt>
            <dd className="text-right font-semibold text-navy">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-6 flex flex-wrap justify-center gap-10">
        <a
          href={`https://wa.me/${site.whatsapp}?text=${encodeURIComponent(text)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="copy-sm inline-flex items-center gap-8 rounded-full bg-[#1da851] px-18 py-8 font-semibold text-white transition hover:bg-[#178a42]"
        >
          <Icon name="whatsapp" className="size-15" />
          Send on WhatsApp
        </a>
        <a
          href={`/track?ref=${encodeURIComponent(booking.reference)}`}
          className="copy-sm inline-flex items-center rounded-full border border-gold px-18 py-8 font-semibold text-navy transition hover:bg-gold-grad"
        >
          Track booking
        </a>
        <button
          type="button"
          onClick={onReset}
          className="copy-sm cursor-pointer rounded-full border border-navy/20 px-18 py-8 font-semibold text-navy transition hover:border-gold"
        >
          Book another service
        </button>
      </div>
    </div>
  );
}

function Form({ extended = false, initial = empty, services = defaultServices, customer = null }) {
  const [form, setForm] = useState(initial);
  const [saveDetails, setSaveDetails] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [booking, setBooking] = useState(null);
  const [availability, setAvailability] = useState({});
  const [settings, reloadSettings] = useBookingSettings();
  const serviceNames = services.map((service) => service.title);
  const selectedService = services.find((service) => service.title === form.service);
  // Maintenance service (electrician, plumber...) mein staff type nahi poocha jata
  const needsStaffType = !isMaintenance(selectedService);
  const slots = selectedService ? slotsFor(isMaintenance(selectedService) ? "maintenance" : "cleaning", settings) : [];
  const dates = useMemo(() => bookableDates(settings, extended ? 14 : 7), [settings, extended]);
  const input = `${control} h-38 desk:h-29`;
  const dropdown = `${input} pr-12`;

  useEffect(() => {
    const prefill = (event) => setForm((f) => ({ ...f, ...allowed(event.detail ?? {}, serviceNames) }));
    window.addEventListener("quote:prefill", prefill);
    return () => window.removeEventListener("quote:prefill", prefill);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serviceNames.join("\n")]);

  // Settings badalne par chuni hui date/slot list mein na rahe to khaali
  const slotsKey = slots.join(",");
  const datesKey = dates.join(",");
  useEffect(() => {
    setForm((f) => {
      if (f.date && !datesKey.split(",").includes(f.date)) return { ...f, date: "", slot: "" };
      if (f.slot && !slotsKey.split(",").includes(f.slot)) return { ...f, slot: "" };
      return f;
    });
  }, [slotsKey, datesKey]);

  // Chuni hui service ke slots kitne bhare hain
  const slug = selectedService?.slug;
  const loadAvailability = useCallback(async () => {
    if (!slug) return;
    try {
      const data = await bookingApi(`/api/bookings?service=${encodeURIComponent(slug)}`);
      setAvailability(
        Object.fromEntries((data?.availability ?? []).map((row) => [`${row.booking_date}|${row.time_slot}`, row]))
      );
    } catch (error) {
      // Ginti na mile to sab slot khule dikhte hain; full slot ko database phir bhi mana karega
      console.warn("Could not load slot availability:", error.message);
    }
  }, [slug]);

  useEffect(() => {
    setAvailability({});
    void loadAvailability();
  }, [loadAvailability]);

  const slotState = (date, slot) => {
    if (slotHasPassed(date, slot)) return { disabled: true, note: "Closed" };
    const row = availability[`${date}|${slot}`];
    const capacity = row?.capacity ?? selectedService?.slot_capacity ?? settings.default_capacity;
    const left = capacity - (row?.booked ?? 0);
    if (left <= 0) return { disabled: true, note: "Full" };
    if (left === 1) return { disabled: false, note: "1 left" };
    return { disabled: false, note: "" };
  };

  const { date: today } = riyadhNow();
  const tomorrow = addDays(today, 1);
  const dateOptions = dates.map((date) => {
    const full = slots.length > 0 && slots.every((slot) => slotState(date, slot).disabled);
    return {
      value: date,
      label: formatDate(date, { weekday: "long", day: "numeric", month: "long" }),
      short: formatDate(date, { weekday: "short", day: "numeric", month: "short" }),
      disabled: full,
      badge: full
        ? date === today
          ? "Closed"
          : "Fully booked"
        : date === today
          ? "Today"
          : date === tomorrow
            ? "Tomorrow"
            : "",
    };
  });

  const slotOptions = form.date
    ? slots.map((slot) => {
        const state = slotState(form.date, slot);
        return {
          value: slot,
          label: slotLabel(slot),
          disabled: state.disabled,
          badge: state.note || (needsStaffType ? slotPeriod(slot) : ""),
        };
      })
    : [];

  const set = (key) => (e) => {
    const value = e.target.value;
    setForm((f) => ({
      ...f,
      [key]: value,
      // Service ya date badle to slot dobara chunna padega
      ...(key === "service" && { date: "", slot: "" }),
      ...(key === "date" && { slot: "" }),
    }));
    setSubmitError("");
  };

  const submit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    if (!form.date || !form.slot) {
      setSubmitError("Please choose a date and time slot.");
      return;
    }

    setSubmitting(true);
    setSubmitError("");
    try {
      const { reference } = await bookingApi("/api/bookings", {
        method: "POST",
        body: {
          name: form.name.trim(),
          phone: form.phone.trim(),
          service: selectedService?.slug ?? "",
          staffType: needsStaffType ? form.staffType : "",
          date: form.date,
          slot: form.slot,
          address: form.address.trim(),
          city: form.city.trim(),
          message: form.message.trim(),
          saveDetails,
        },
      });

      setBooking({ reference, service: form.service, date: form.date, slot: form.slot });
      // Agli booking ke liye details wapas bhari hui (save ki hon to nayi wali)
      const saved = saveDetails
        ? { name: form.name.trim(), phone: form.phone.trim(), address: form.address.trim(), city: form.city.trim() }
        : profileFields(customer);
      setForm({ ...empty, ...saved });
      if (saveDetails && customer) setCustomer({ ...customer, ...saved });
    } catch (error) {
      const code = bookingErrorCode(error);
      // Customer ko form ke neeche saaf message dikhta hai. Server ki asli details terminal mein log hoti hain
      // (app/api/bookings/route.js), isliye browser mein sirf warning.
      console.warn("Booking not completed:", code ?? error?.message);
      setSubmitError(bookingErrorMessage(error));
      if (code === "AUTH_REQUIRED") {
        // Session khatm: header / gate dobara check karein
        void loadCustomer({ force: true });
      } else if (code === "SLOT_FULL" || code === "SLOT_PASSED" || code === "SLOT_INVALID") {
        setForm((f) => ({ ...f, slot: "" }));
        void loadAvailability();
        // Admin ne slots badle hon to naye slots dikhen
        if (code === "SLOT_INVALID") void reloadSettings();
      } else if (code === "DAY_CLOSED" || code === "DATE_OUT_OF_RANGE") {
        setForm((f) => ({ ...f, date: "", slot: "" }));
        void reloadSettings();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      id="quote"
      onSubmit={submit}
      className={`grid scroll-mt-60 gap-x-12 gap-y-14 text-ink sm:grid-cols-2 desk:gap-y-12 ${
        extended
          ? ""
          : "relative overflow-hidden rounded-[1.6rem] bg-white px-18 pt-24 pb-22 shadow-[0_1.4rem_3.6rem_rgb(0_6_26/0.45)] ring-1 ring-gold/40 desk:px-24 desk:pt-22 desk:pb-20"
      }`}
    >
      {!extended && (
        <>
          {/* Upar ki gold patti */}
          <span className="absolute inset-x-0 top-0 h-5 bg-gold-grad" />
          <div className="sm:col-span-2">
            <h3 className="title-card font-bold text-navy">Book a Service</h3>
            <p className="copy-sm mt-2 text-muted">Choose a service, date and time. We will confirm your booking.</p>
          </div>
        </>
      )}

      {booking ? (
        <Success booking={booking} onReset={() => setBooking(null)} />
      ) : (
        <>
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
          <Field label="Service Required" icon="briefcase" required>
            <Dropdown
              name="service"
              required
              placeholder="Select a service"
              value={form.service}
              onChange={set("service")}
              options={serviceNames.map((s) => ({ value: s, label: s }))}
              className={dropdown}
            />
          </Field>
          {needsStaffType ? (
            <Field label="Staff Type" icon="users" required>
              <Dropdown
                name="staffType"
                required
                placeholder="Select staff type"
                value={form.staffType}
                onChange={set("staffType")}
                options={staffTypes.map((s) => ({ value: s, label: s }))}
                className={dropdown}
              />
            </Field>
          ) : (
            <Field label="Staff Type" icon="users">
              <input
                type="text"
                readOnly
                tabIndex={-1}
                value="Skilled Technician"
                className={`${input} cursor-default text-navy`}
              />
            </Field>
          )}

          {/* Date: dropdown, chhutti wale din nahi dikhte; poora bhara din band */}
          <Field label="Preferred Date" icon="calendar" hint="Saudi time" required>
            <Dropdown
              name="date"
              required
              disabled={!selectedService}
              placeholder={selectedService ? "Select a date" : "Choose a service first"}
              value={form.date}
              onChange={set("date")}
              options={dateOptions}
              className={dropdown}
            />
          </Field>

          <Field label="Time Slot" icon="clock" required>
            <Dropdown
              name="slot"
              required
              disabled={!form.date}
              placeholder={form.date ? "Select a time" : "Select a date first"}
              value={form.slot}
              onChange={set("slot")}
              options={slotOptions}
              className={dropdown}
            />
          </Field>

          <Field label="Address" icon="pin" required>
            <input
              type="text"
              name="address"
              autoComplete="street-address"
              placeholder="Building, street and district"
              required
              minLength={5}
              maxLength={200}
              value={form.address}
              onChange={set("address")}
              className={input}
            />
          </Field>
          <Field label="City / Area" icon="building">
            <input
              type="text"
              name="city"
              autoComplete="address-level2"
              placeholder="e.g. Al Jubail"
              maxLength={80}
              value={form.city}
              onChange={set("city")}
              className={input}
            />
          </Field>

          {extended && (
            <Field label="Requirement Details" icon="document" textarea className="sm:col-span-2">
              <textarea
                name="message"
                placeholder="Tell us about the job"
                rows={5}
                maxLength={500}
                value={form.message}
                onChange={set("message")}
                className={`${control} resize-y py-9 desk:py-7`}
              />
            </Field>
          )}

          <label className="copy-sm flex cursor-pointer items-center gap-8 text-navy sm:col-span-2">
            <input
              type="checkbox"
              checked={saveDetails}
              onChange={(e) => setSaveDetails(e.target.checked)}
              className="size-15 cursor-pointer accent-[#b47f18]"
            />
            Save my name, phone and address for next time
          </label>

          {submitError && (
            <p className="text-sm leading-relaxed text-brand-red sm:col-span-2" role="alert">
              {submitError}
            </p>
          )}

          {/* Chhota button, beech mein */}
          <div className="mt-4 flex justify-center sm:col-span-2">
            <button
              type="submit"
              disabled={submitting}
              aria-busy={submitting}
              className={`${goldButton} h-38 cursor-pointer rounded-full! px-36 text-[length:max(.99rem,var(--min-text))] shadow-[0_0.6rem_1.6rem_rgb(217_164_59/0.45)]! disabled:cursor-not-allowed disabled:opacity-60 desk:h-30 desk:text-[length:max(.77rem,var(--min-text))]`}
            >
              {submitting ? "Booking…" : "Book Now"}
            </button>
          </div>

          {/* Database ka rule (TOO_MANY_BOOKINGS): pehle se bata dete hain */}
          <p className="-mt-4 flex items-center justify-center gap-6 text-center text-(length:--min-text) text-muted sm:col-span-2">
            <Icon name="shield" className="size-10 shrink-0 text-[#b47f18]" />
            One phone number can book up to 3 services per day.
          </p>
          <p className="-mt-8 text-center text-(length:--min-text) text-muted sm:col-span-2">
            Already booked?{" "}
            <a
              href="/track"
              className="font-semibold text-navy underline decoration-gold decoration-2 underline-offset-3 transition hover:text-[#b47f18]"
            >
              Track your booking
            </a>
          </p>
        </>
      )}
    </form>
  );
}

// /book?service=...&staff=... se aane par fields pehle se bhare hote hain
function FormFromUrl({ services = defaultServices, customer, ...props }) {
  const params = useSearchParams();
  const serviceNames = services.map((service) => service.title);
  const initial = {
    ...empty,
    ...profileFields(customer),
    ...allowed(
      {
        service: params.get("service"),
        staffType: params.get("staff"),
        plan: params.get("plan"),
      },
      serviceNames
    ),
  };
  return (
    <Form
      key={`${params.toString()}-${serviceNames.join("|")}`}
      {...props}
      customer={customer}
      services={services}
      initial={initial}
    />
  );
}

// Bina login ke: form ki jagah sign in / sign up
function SignInGate() {
  const pathname = usePathname();
  const params = useSearchParams();
  const query = params.toString();
  const next = encodeURIComponent(`${pathname}${query ? `?${query}` : ""}`);
  return (
    <div className="flex flex-col items-center gap-10 py-16 text-center" role="status">
      <span className="flex size-54 items-center justify-center rounded-full bg-gold-grad text-navy-deep shadow-lg">
        <Icon name="user" className="size-24" />
      </span>
      <h3 className="title-card font-bold text-navy">Sign in to book</h3>
      <p className="copy-sm max-w-320 text-muted">
        Bookings are for signed-in customers. Your name, phone and address will be filled in for you.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-10">
        <Link href={`/login?next=${next}`} className={`${goldButton} copy-sm rounded-full! px-22 py-8`}>
          Sign in
        </Link>
        <Link
          href={`/signup?next=${next}`}
          className="copy-sm inline-flex items-center rounded-full border border-gold px-18 py-8 font-semibold text-navy transition hover:bg-gold-grad"
        >
          Create account
        </Link>
      </div>
    </div>
  );
}

function AccountBar({ customer }) {
  return (
    <p className="copy-sm mb-14 flex flex-wrap items-center gap-x-8 gap-y-4 rounded-[.8rem] bg-[#f5f7fd] px-12 py-8 text-muted">
      <Icon name="user" className="size-14 text-[#b47f18]" />
      <span>
        Booking as <strong className="text-navy">{customer.name}</strong> ({customer.email})
      </span>
      <Link
        href="/account"
        className="ml-auto font-semibold text-navy underline decoration-gold decoration-2 underline-offset-3 hover:text-[#b47f18]"
      >
        My account
      </Link>
    </p>
  );
}

export default function QuoteForm(props) {
  const services = useCmsServices();
  const { status, customer } = useCustomer();

  if (status === "loading") {
    return (
      <p className="copy-sm flex items-center justify-center gap-8 py-30 text-muted" role="status">
        <Icon name="clock" className="size-14" />
        Loading your details…
      </p>
    );
  }
  if (status !== "customer") {
    return (
      <Suspense>
        <SignInGate />
      </Suspense>
    );
  }

  return (
    <>
      {props.extended && <AccountBar customer={customer} />}
      <Suspense
        fallback={<Form {...props} customer={customer} services={services} initial={{ ...empty, ...profileFields(customer) }} />}
      >
        <FormFromUrl {...props} customer={customer} services={services} />
      </Suspense>
    </>
  );
}
