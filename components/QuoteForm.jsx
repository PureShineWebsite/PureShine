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
import { discountPercent, formatPrice, isPerUnit, maxQty, priceOptions, quote } from "@/lib/pricing";
import Dropdown from "./Dropdown";
import Icon from "./Icon";
import useArea, { areaLabel, checkedThisPage, checkPostalCode, openAreaPicker, setArea } from "./useArea";
import useTopBar from "./useTopBar";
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
  postalCode: "",
  message: "",
  option: "", // package ka id (service ke packages hon to)
  quantity: 1,
};
// Account ki saved details -> form ke fields
const profileFields = (customer) =>
  customer
    ? {
        name: customer.name ?? "",
        phone: customer.phone ?? "",
        address: customer.address ?? "",
        city: customer.city ?? "",
        postalCode: customer.postalCode ?? "",
      }
    : {};

// Postal code ka live check: { code, status: "checking" | "served" | "unserved" | "error", label }
function usePostalCheck(code) {
  const area = useArea();
  const [check, setCheck] = useState(null);
  useEffect(() => {
    if (!/^[0-9]{5}$/.test(code)) {
      setCheck(null);
      return undefined;
    }
    // Header mein yahi code isi page load mein server se check ho chuka (localStorage wala purana ho sakta hai)
    if (area?.postalCode === code && checkedThisPage(code)) {
      setCheck({ code, status: area.served ? "served" : "unserved", label: areaLabel(area) });
      return undefined;
    }
    let active = true;
    setCheck({ code, status: "checking" });
    checkPostalCode(code)
      .then((result) => {
        if (!active) return;
        setCheck({ code, status: result.served ? "served" : "unserved", label: areaLabel(result) });
        // Header ka chip bhi isi area par
        setArea(result);
      })
      .catch(() => active && setCheck({ code, status: "error" }));
    return () => {
      active = false;
    };
    // area ke badalne par dobara fetch nahi chahiye, sirf code par
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);
  return [check, setCheck];
}

const defaultServiceNames = defaultServices.map((s) => s.title);
const planNames = hiringPlans.map((p) => p.title);

// Sirf list wali values hi accept hoti hain (URL / event se)
function allowed({ service, staffType, plan, option }, serviceNames = defaultServiceNames) {
  return {
    // Hiring option "Requirement Details" mein likha aata hai
    ...(planNames.includes(plan) && { message: `Hiring option: ${plan}` }),
    ...(serviceNames.includes(service) && { service, date: "", slot: "", option: "", quantity: 1 }),
    ...(staffTypes.includes(staffType) && { staffType }),
    // Package ka id (service page ke "Book" button se); service ke packages mein na ho to form use nahi karta
    ...(serviceNames.includes(service) && typeof option === "string" && /^[a-z0-9-]{1,40}$/.test(option) && { option }),
  };
}

// Chuna hua package aur uska total (VAT ke saath)
function PriceSummary({ service, option, quantity, vatPercent }) {
  if (!service) return null;
  const box = "copy-sm grid gap-6 rounded-[1rem] border border-gold/40 bg-[#fffaf0] px-14 py-12 sm:col-span-2";
  if (!priceOptions(service).length) {
    return (
      <p className={`${box} text-muted`}>
        <span>
          <strong className="text-navy">Price on quote.</strong> Our team will confirm the price with you before the visit.
        </span>
      </p>
    );
  }
  if (!option) return <p className={`${box} text-muted`}>Choose a package to see the total price.</p>;

  const total = quote(option, quantity, vatPercent);
  return (
    <div className={box} aria-live="polite">
      <div className="flex justify-between gap-10">
        <span className="text-muted">
          {option.name}
          {isPerUnit(option) && ` · ${total.quantity} × ${formatPrice(option.price)} ${option.unit}`}
        </span>
        <span className="text-right">
          {total.mrpTotal && <s className="mr-6 text-muted">{formatPrice(total.mrpTotal)}</s>}
          <span className="font-semibold text-navy">{formatPrice(total.total)}</span>
        </span>
      </div>
      {total.savings > 0 && (
        <p className="flex justify-between gap-10 text-[#1a7f3c]">
          <span>You save</span>
          <span className="font-semibold">{formatPrice(total.savings)}</span>
        </p>
      )}
      <p className="flex justify-between gap-10 text-muted">
        <span>Includes VAT ({Number(vatPercent)}%)</span>
        <span>{formatPrice(total.vat)}</span>
      </p>
      <p className="flex items-baseline justify-between gap-10 border-t border-gold/30 pt-6">
        <span className="font-bold text-navy">Total</span>
        <span className="title-card font-bold text-navy">{formatPrice(total.total)}</span>
      </p>
      <p className="text-(length:--min-text) text-muted">Pay after the service. Extra work found on site is agreed with you first.</p>
    </div>
  );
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
    booking.option && `Package: ${booking.option}`,
    booking.total !== null && booking.total !== undefined && `Total: ${formatPrice(booking.total)} (incl. VAT)`,
  ]
    .filter(Boolean)
    .join("\n");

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
          ...(booking.option ? [["Package", booking.option]] : []),
          ["Total", booking.total !== null && booking.total !== undefined ? `${formatPrice(booking.total)} incl. VAT` : "On quote"],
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
          href={`/account#${encodeURIComponent(booking.reference)}`}
          className="copy-sm inline-flex items-center rounded-full border border-gold px-18 py-8 font-semibold text-navy transition hover:bg-gold-grad"
        >
          View in my bookings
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
  const area = useArea();
  // Admin ne top bar band ki = area check band: postal code na poocho (Admin > Service areas)
  const areaCheck = useTopBar();
  const [postal, setPostal] = usePostalCheck(areaCheck ? form.postalCode : "");
  // Header / popup mein area chuna to form mein bhi wahi code
  useEffect(() => {
    if (area?.postalCode) setForm((f) => (f.postalCode === area.postalCode ? f : { ...f, postalCode: area.postalCode }));
  }, [area?.postalCode]);
  const serviceNames = services.map((service) => service.title);
  const selectedService = services.find((service) => service.title === form.service);
  // Maintenance service (electrician, plumber...) mein staff type nahi poocha jata
  const needsStaffType = !isMaintenance(selectedService);
  // Packages: ek hi ho to apne aap chuna hua
  const options = priceOptions(selectedService);
  const selectedOption = options.find((o) => o.id === form.option) ?? (options.length === 1 ? options[0] : undefined);
  const perUnit = isPerUnit(selectedOption);
  const vatPercent = settings.vat_percent ?? defaultBookingSettings.vat_percent;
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
      ...(key === "service" && { date: "", slot: "", option: "", quantity: 1 }),
      ...(key === "option" && { quantity: 1 }),
      ...(key === "quantity" && { quantity: Number(value) || 1 }),
      ...(key === "postalCode" && { postalCode: value.replace(/\D/g, "").slice(0, 5) }),
      ...(key === "date" && { slot: "" }),
    }));
    setSubmitError("");
  };

  const submit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    if (options.length && !selectedOption) {
      setSubmitError("Please choose a package.");
      return;
    }
    if (!form.date || !form.slot) {
      setSubmitError("Please choose a date and time slot.");
      return;
    }
    if (areaCheck && postal?.status === "checking") {
      setSubmitError("We are still checking your postal code. Please try again in a moment.");
      return;
    }
    if (areaCheck && postal?.status === "unserved") {
      setSubmitError(bookingErrorMessage({ message: "AREA_NOT_SERVED" }));
      return;
    }
    // "error" = check nahi ho paya: database booking ke waqt khud check karta hai
    if (areaCheck && postal?.status !== "served" && postal?.status !== "error") {
      setSubmitError("Please enter your 5-digit postal code so we can check your area.");
      return;
    }
    const total = quote(selectedOption, form.quantity, vatPercent);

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
          option: selectedOption?.id ?? "",
          quantity: total?.quantity ?? 1,
          // Check band ho to bhi saved (poora 5 digit) code bhej do, admin ke kaam aata hai
          postalCode: areaCheck || /^[0-9]{5}$/.test(form.postalCode) ? form.postalCode : "",
          saveDetails,
        },
      });

      setBooking({
        reference,
        service: form.service,
        date: form.date,
        slot: form.slot,
        option: selectedOption ? `${selectedOption.name}${perUnit ? ` × ${total.quantity}` : ""}` : "",
        total: total?.total ?? null,
      });
      // Agli booking ke liye details wapas bhari hui (save ki hon to nayi wali)
      const saved = saveDetails
        ? {
            name: form.name.trim(),
            phone: form.phone.trim(),
            address: form.address.trim(),
            city: form.city.trim(),
            postalCode: form.postalCode,
          }
        : profileFields(customer);
      setForm({ ...empty, ...saved });
      if (saveDetails && customer) setCustomer({ ...customer, ...saved });
    } catch (error) {
      const code = bookingErrorCode(error);
      // Customer ko form ke neeche saaf message dikhta hai. Server ki asli details terminal mein log hoti hain
      // (app/api/bookings/route.js), isliye browser mein sirf warning.
      console.warn("Booking not completed:", code ?? error?.message);
      setSubmitError(bookingErrorMessage(error));
      if (code === "AREA_NOT_SERVED") {
        // Admin ne area band kar diya: dobara check
        setPostal({ code: form.postalCode, status: "unserved", label: form.postalCode });
      } else if (code === "PRICE_OPTION_INVALID" || code === "QUANTITY_INVALID") {
        // Admin ne packages badle: service list live update ho chuki, dobara chunna padega
        setForm((f) => ({ ...f, option: "", quantity: 1 }));
      } else if (code === "AUTH_REQUIRED") {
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

          {options.length > 0 && (
            <Field label="Package" icon="sparkles" required className={perUnit ? "" : "sm:col-span-2"}>
              <Dropdown
                name="option"
                required
                placeholder="Select a package"
                value={selectedOption?.id ?? ""}
                onChange={set("option")}
                options={options.map((o) => ({
                  value: o.id,
                  label: `${o.name} · ${formatPrice(o.price)}${isPerUnit(o) ? ` ${o.unit}` : ""}`,
                  badge: discountPercent(o) ? `${discountPercent(o)}% OFF` : o.duration || "",
                }))}
                className={dropdown}
              />
            </Field>
          )}
          {perUnit && (
            <Field label={`Quantity (${selectedOption.unit})`} icon="clipboard" required>
              <Dropdown
                name="quantity"
                required
                value={String(form.quantity)}
                onChange={set("quantity")}
                options={Array.from({ length: maxQty(selectedOption) }, (_, i) => ({
                  value: String(i + 1),
                  label: `${i + 1} × ${formatPrice(selectedOption.price)}`,
                  badge: formatPrice(Number(selectedOption.price) * (i + 1)),
                }))}
                className={dropdown}
              />
            </Field>
          )}
          {selectedOption?.note && (
            <p className="-mt-6 text-(length:--min-text) text-muted sm:col-span-2">{selectedOption.note}</p>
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

          {areaCheck && (
            <>
              <Field label="Postal Code" icon="pin" hint="5 digits" required>
                <input
                  type="text"
                  name="postalCode"
                  inputMode="numeric"
                  autoComplete="postal-code"
                  placeholder="e.g. 35514"
                  required
                  pattern="[0-9]{5}"
                  title="Enter your 5-digit postal code"
                  maxLength={5}
                  value={form.postalCode}
                  onChange={set("postalCode")}
                  className={input}
                />
              </Field>
              <div className="copy-sm flex min-h-0 items-end pb-4" aria-live="polite">
                {postal?.status === "checking" && <span className="text-muted">Checking your area…</span>}
                {postal?.status === "served" && (
                  <span className="flex items-center gap-6 font-semibold text-[#17703a]">
                    <Icon name="tick" className="size-13 shrink-0" />
                    We serve {postal.label}
                  </span>
                )}
                {postal?.status === "unserved" && (
                  <span className="text-brand-red">
                    We don&apos;t serve {postal.code} yet.{" "}
                    <button
                      type="button"
                      onClick={() => openAreaPicker({ code: postal.code })}
                      className="cursor-pointer font-semibold text-navy underline decoration-gold decoration-2 underline-offset-3"
                    >
                      Notify me
                    </button>
                  </span>
                )}
                {postal?.status === "error" && <span className="text-muted">We couldn&apos;t check this code. We will check it when you book.</span>}
                {!postal && (
                  <button
                    type="button"
                    onClick={() => openAreaPicker()}
                    className="cursor-pointer text-muted underline decoration-gold decoration-2 underline-offset-3 hover:text-navy"
                  >
                    Don&apos;t know your postal code? Search by district
                  </button>
                )}
              </div>
            </>
          )}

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

          <PriceSummary service={selectedService} option={selectedOption} quantity={form.quantity} vatPercent={vatPercent} />

          <label className="copy-sm flex cursor-pointer items-center gap-8 text-navy sm:col-span-2">
            <input
              type="checkbox"
              checked={saveDetails}
              onChange={(e) => setSaveDetails(e.target.checked)}
              className="size-15 cursor-pointer accent-[#b47f18]"
            />
            Save my name, phone, address{areaCheck ? " and postal code" : ""} for next time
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
              href="/account"
              className="font-semibold text-navy underline decoration-gold decoration-2 underline-offset-3 transition hover:text-[#b47f18]"
            >
              See your bookings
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
        option: params.get("option"),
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
