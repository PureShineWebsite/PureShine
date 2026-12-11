"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import {
  addDays,
  bookableDates,
  bookingErrorCode,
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

const planNames = hiringPlans.map((p) => p.title);

// Booking error code -> customer ki language mein (messages ke "quote.errors")
const bookingErrorText = (t, error) => {
  const code = bookingErrorCode(error);
  return code && t.has(`errors.${code}`) ? t(`errors.${code}`) : t("errors.default");
};

// Sirf list wali values hi accept hoti hain (URL / event se).
// service: slug (naye links) ya title (purane links, English / Arabic) -> form mein hamesha slug.
// planText(plan): hiring option ka text customer ki language mein
function allowed({ service, staffType, plan, option }, services = defaultServices, planText = (p) => p) {
  const match = services.find((s) => s.slug === service || s.title === service || s.title_en === service);
  return {
    // Hiring option "Requirement Details" mein likha aata hai
    ...(planNames.includes(plan) && { message: planText(plan) }),
    ...(match && { service: match.slug, date: "", slot: "", option: "", quantity: 1 }),
    ...(staffTypes.includes(staffType) && { staffType }),
    // Package ka id (service page ke "Book" button se); service ke packages mein na ho to form use nahi karta
    ...(match && typeof option === "string" && /^[a-z0-9-]{1,40}$/.test(option) && { option }),
  };
}

// Hiring option (English title URL mein) -> "Hiring option: ..." customer ki language mein
function usePlanText() {
  const t = useTranslations();
  return useCallback(
    (plan) => {
      const index = planNames.indexOf(plan);
      return t("quote.hiringOption", { plan: t.raw("plans")[index]?.title ?? plan });
    },
    [t]
  );
}

// Chuna hua package aur uska total (VAT ke saath)
function PriceSummary({ service, option, quantity, vatPercent }) {
  const t = useTranslations("quote");
  const locale = useLocale();
  if (!service) return null;
  const box = "copy-sm grid gap-6 rounded-[1rem] border border-gold/40 bg-[#fffaf0] px-14 py-12 sm:col-span-2";
  if (!priceOptions(service).length) {
    return (
      <p className={`${box} text-muted`}>
        <span>{t.rich("priceOnQuote", { b: (chunks) => <strong className="text-navy">{chunks}</strong> })}</span>
      </p>
    );
  }
  if (!option) return <p className={`${box} text-muted`}>{t("choosePackage")}</p>;

  const total = quote(option, quantity, vatPercent);
  return (
    <div className={box} aria-live="polite">
      <div className="flex justify-between gap-10">
        <span className="text-muted">
          {option.name}
          {isPerUnit(option) && ` · ${total.quantity} × ${formatPrice(option.price, locale)} ${option.unit}`}
        </span>
        <span className="text-right">
          {total.mrpTotal && <s className="me-6 text-muted">{formatPrice(total.mrpTotal, locale)}</s>}
          <span className="font-semibold text-navy">{formatPrice(total.total, locale)}</span>
        </span>
      </div>
      {total.savings > 0 && (
        <p className="flex justify-between gap-10 text-[#1a7f3c]">
          <span>{t("youSave")}</span>
          <span className="font-semibold">{formatPrice(total.savings, locale)}</span>
        </p>
      )}
      <p className="flex justify-between gap-10 text-muted">
        <span>{t("includesVat", { vat: Number(vatPercent) })}</span>
        <span>{formatPrice(total.vat, locale)}</span>
      </p>
      <p className="flex items-baseline justify-between gap-10 border-t border-gold/30 pt-6">
        <span className="font-bold text-navy">{t("total")}</span>
        <span className="title-card font-bold text-navy">{formatPrice(total.total, locale)}</span>
      </p>
      <p className="text-(length:--min-text) text-muted">{t("payAfter")}</p>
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
          className={`pointer-events-none absolute start-11 size-13 text-navy/50 transition group-focus-within:text-[#b47f18] ${textarea ? "top-11 desk:top-9" : ""}`}
        />
        {children}
      </span>
    </label>
  );
}

export const control =
  "w-full rounded-[.8rem] bg-transparent ps-32 pe-10 text-[length:max(.94rem,var(--min-text))] text-ink outline-none placeholder:text-muted/70 desk:text-[length:max(.72rem,var(--min-text))]";

function Success({ booking, onReset }) {
  const t = useTranslations("quote");
  const locale = useLocale();
  const longDate = formatDate(booking.date, { weekday: "long", day: "numeric", month: "long" }, locale);
  const hasTotal = booking.total !== null && booking.total !== undefined;
  const text = [
    t("whatsappIntro", { brand: site.brand }),
    t("whatsappBooking", { ref: booking.reference }),
    t("whatsappService", { service: booking.service }),
    t("whatsappDate", { date: longDate }),
    t("whatsappTime", { time: slotLabel(booking.slot, locale) }),
    booking.option && t("whatsappPackage", { option: booking.option }),
    hasTotal && t("whatsappTotal", { total: formatPrice(booking.total, locale) }),
  ]
    .filter(Boolean)
    .join("\n");

  return (
    <div className="flex flex-col items-center gap-10 py-10 text-center sm:col-span-2" role="status">
      <span className="flex size-54 items-center justify-center rounded-full bg-gold-grad text-navy-deep shadow-lg">
        <Icon name="tick" className="size-26" />
      </span>
      <h3 className="title-card font-bold text-navy">{t("received")}</h3>
      <p className="copy-sm text-muted">
        {t.rich("receivedText", { ref: booking.reference, b: (chunks) => <strong className="text-navy">{chunks}</strong> })}
      </p>
      <dl className="copy-sm mt-4 grid w-full max-w-320 gap-6 rounded-[1rem] bg-[#f5f7fd] p-14 text-left">
        {[
          [t("service"), booking.service],
          [t("date"), longDate],
          [t("time"), slotLabel(booking.slot, locale)],
          ...(booking.option ? [[t("package"), booking.option]] : []),
          [t("total"), hasTotal ? t("inclVat", { price: formatPrice(booking.total, locale) }) : t("onQuote")],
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
          {t("sendWhatsapp")}
        </a>
        <Link
          href={`/account#${encodeURIComponent(booking.reference)}`}
          className="copy-sm inline-flex items-center rounded-full border border-gold px-18 py-8 font-semibold text-navy transition hover:bg-gold-grad"
        >
          {t("viewInBookings")}
        </Link>
        <button
          type="button"
          onClick={onReset}
          className="copy-sm cursor-pointer rounded-full border border-navy/20 px-18 py-8 font-semibold text-navy transition hover:border-gold"
        >
          {t("bookAnother")}
        </button>
      </div>
    </div>
  );
}

function Form({ extended = false, initial = empty, services = defaultServices, customer = null }) {
  const t = useTranslations("quote");
  const tf = useTranslations("fields");
  const tAll = useTranslations();
  const locale = useLocale();
  const planText = usePlanText();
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
  // form.service = service ka slug (dropdown mein naam customer ki language mein)
  const serviceSlugs = services.map((service) => service.slug);
  const selectedService = services.find((service) => service.slug === form.service);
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
    const prefill = (event) => setForm((f) => ({ ...f, ...allowed(event.detail ?? {}, services, planText) }));
    window.addEventListener("quote:prefill", prefill);
    return () => window.removeEventListener("quote:prefill", prefill);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serviceSlugs.join("\n"), planText]);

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
    if (slotHasPassed(date, slot)) return { disabled: true, note: t("closed") };
    const row = availability[`${date}|${slot}`];
    const capacity = row?.capacity ?? selectedService?.slot_capacity ?? settings.default_capacity;
    const left = capacity - (row?.booked ?? 0);
    if (left <= 0) return { disabled: true, note: t("full") };
    if (left === 1) return { disabled: false, note: t("oneLeft") };
    return { disabled: false, note: "" };
  };

  const { date: today } = riyadhNow();
  const tomorrow = addDays(today, 1);
  const dateOptions = dates.map((date) => {
    const full = slots.length > 0 && slots.every((slot) => slotState(date, slot).disabled);
    return {
      value: date,
      label: formatDate(date, { weekday: "long", day: "numeric", month: "long" }, locale),
      short: formatDate(date, { weekday: "short", day: "numeric", month: "short" }, locale),
      disabled: full,
      badge: full
        ? date === today
          ? t("closed")
          : t("fullyBooked")
        : date === today
          ? t("today")
          : date === tomorrow
            ? t("tomorrow")
            : "",
    };
  });

  const slotOptions = form.date
    ? slots.map((slot) => {
        const state = slotState(form.date, slot);
        return {
          value: slot,
          label: slotLabel(slot, locale),
          disabled: state.disabled,
          badge: state.note || (needsStaffType ? tAll(`period.${slotPeriod(slot)}`) : ""),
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
      setSubmitError(t("errChoosePackage"));
      return;
    }
    if (!form.date || !form.slot) {
      setSubmitError(t("errChooseDate"));
      return;
    }
    if (areaCheck && postal?.status === "checking") {
      setSubmitError(t("errChecking"));
      return;
    }
    if (areaCheck && postal?.status === "unserved") {
      setSubmitError(bookingErrorText(t, { message: "AREA_NOT_SERVED" }));
      return;
    }
    // "error" = check nahi ho paya: database booking ke waqt khud check karta hai
    if (areaCheck && postal?.status !== "served" && postal?.status !== "error") {
      setSubmitError(t("errPostal"));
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
        service: selectedService?.title ?? "",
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
      setSubmitError(bookingErrorText(t, error));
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
            <h3 className="title-card font-bold text-navy">{t("bookService")}</h3>
            <p className="copy-sm mt-2 text-muted">{t("bookServiceText")}</p>
          </div>
        </>
      )}

      {booking ? (
        <Success booking={booking} onReset={() => setBooking(null)} />
      ) : (
        <>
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
          <Field label={t("serviceRequired")} icon="briefcase" required>
            <Dropdown
              name="service"
              required
              placeholder={t("selectService")}
              value={form.service}
              onChange={set("service")}
              options={services.map((s) => ({ value: s.slug, label: s.title }))}
              className={dropdown}
            />
          </Field>
          {needsStaffType ? (
            <Field label={t("staffType")} icon="users" required>
              <Dropdown
                name="staffType"
                required
                placeholder={t("selectStaff")}
                value={form.staffType}
                onChange={set("staffType")}
                options={staffTypes.map((s) => ({ value: s, label: tAll(`staff.${s}`) }))}
                className={dropdown}
              />
            </Field>
          ) : (
            <Field label={t("staffType")} icon="users">
              <input
                type="text"
                readOnly
                tabIndex={-1}
                value={tAll("staff.Skilled Technician")}
                className={`${input} cursor-default text-navy`}
              />
            </Field>
          )}

          {options.length > 0 && (
            <Field label={t("packageLabel")} icon="sparkles" required className={perUnit ? "" : "sm:col-span-2"}>
              <Dropdown
                name="option"
                required
                placeholder={t("selectPackage")}
                value={selectedOption?.id ?? ""}
                onChange={set("option")}
                options={options.map((o) => ({
                  value: o.id,
                  label: `${o.name} · ${formatPrice(o.price, locale)}${isPerUnit(o) ? ` ${o.unit}` : ""}`,
                  badge: discountPercent(o) ? tAll("price.off", { off: discountPercent(o) }) : o.duration || "",
                }))}
                className={dropdown}
              />
            </Field>
          )}
          {perUnit && (
            <Field label={t("quantity", { unit: selectedOption.unit })} icon="clipboard" required>
              <Dropdown
                name="quantity"
                required
                value={String(form.quantity)}
                onChange={set("quantity")}
                options={Array.from({ length: maxQty(selectedOption) }, (_, i) => ({
                  value: String(i + 1),
                  label: `${i + 1} × ${formatPrice(selectedOption.price, locale)}`,
                  badge: formatPrice(Number(selectedOption.price) * (i + 1), locale),
                }))}
                className={dropdown}
              />
            </Field>
          )}
          {selectedOption?.note && (
            <p className="-mt-6 text-(length:--min-text) text-muted sm:col-span-2">{selectedOption.note}</p>
          )}

          {/* Date: dropdown, chhutti wale din nahi dikhte; poora bhara din band */}
          <Field label={t("preferredDate")} icon="calendar" hint={t("saudiTime")} required>
            <Dropdown
              name="date"
              required
              disabled={!selectedService}
              placeholder={selectedService ? t("selectDate") : t("chooseServiceFirst")}
              value={form.date}
              onChange={set("date")}
              options={dateOptions}
              className={dropdown}
            />
          </Field>

          <Field label={t("timeSlot")} icon="clock" required>
            <Dropdown
              name="slot"
              required
              disabled={!form.date}
              placeholder={form.date ? t("selectTime") : t("selectDateFirst")}
              value={form.slot}
              onChange={set("slot")}
              options={slotOptions}
              className={dropdown}
            />
          </Field>

          <Field label={tf("address")} icon="pin" required>
            <input
              type="text"
              name="address"
              autoComplete="street-address"
              placeholder={tf("addressPlaceholder")}
              required
              minLength={5}
              maxLength={200}
              value={form.address}
              onChange={set("address")}
              className={input}
            />
          </Field>
          <Field label={tf("city")} icon="building">
            <input
              type="text"
              name="city"
              autoComplete="address-level2"
              placeholder={tf("cityPlaceholder")}
              maxLength={80}
              value={form.city}
              onChange={set("city")}
              className={input}
            />
          </Field>

          {areaCheck && (
            <>
              <Field label={tf("postalCode")} icon="pin" hint={tf("postalHint")} required>
                <input
                  type="text"
                  name="postalCode"
                  inputMode="numeric"
                  autoComplete="postal-code"
                  placeholder={tf("postalPlaceholder")}
                  required
                  pattern="[0-9]{5}"
                  title={tf("postalTitle")}
                  maxLength={5}
                  value={form.postalCode}
                  onChange={set("postalCode")}
                  className={input}
                />
              </Field>
              <div className="copy-sm flex min-h-0 items-end pb-4" aria-live="polite">
                {postal?.status === "checking" && <span className="text-muted">{t("checkingArea")}</span>}
                {postal?.status === "served" && (
                  <span className="flex items-center gap-6 font-semibold text-[#17703a]">
                    <Icon name="tick" className="size-13 shrink-0" />
                    {t("weServe", { label: postal.label })}
                  </span>
                )}
                {postal?.status === "unserved" && (
                  <span className="text-brand-red">
                    {t("notServed", { code: postal.code })}{" "}
                    <button
                      type="button"
                      onClick={() => openAreaPicker({ code: postal.code })}
                      className="cursor-pointer font-semibold text-navy underline decoration-gold decoration-2 underline-offset-3"
                    >
                      {t("notifyMe")}
                    </button>
                  </span>
                )}
                {postal?.status === "error" && <span className="text-muted">{t("checkError")}</span>}
                {!postal && (
                  <button
                    type="button"
                    onClick={() => openAreaPicker()}
                    className="cursor-pointer text-muted underline decoration-gold decoration-2 underline-offset-3 hover:text-navy"
                  >
                    {t("searchDistrict")}
                  </button>
                )}
              </div>
            </>
          )}

          {extended && (
            <Field label={t("requirementDetails")} icon="document" textarea className="sm:col-span-2">
              <textarea
                name="message"
                placeholder={t("tellJob")}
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
            {areaCheck ? t("saveMinePostal") : t("saveMine")}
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
              {submitting ? t("booking") : t("bookNow")}
            </button>
          </div>

          {/* Database ka rule (TOO_MANY_BOOKINGS): pehle se bata dete hain */}
          <p className="-mt-4 flex items-center justify-center gap-6 text-center text-(length:--min-text) text-muted sm:col-span-2">
            <Icon name="shield" className="size-10 shrink-0 text-[#b47f18]" />
            {t("limit")}
          </p>
          <p className="-mt-8 text-center text-(length:--min-text) text-muted sm:col-span-2">
            {tAll("common.alreadyBooked")}{" "}
            <Link
              href="/account"
              className="font-semibold text-navy underline decoration-gold decoration-2 underline-offset-3 transition hover:text-[#b47f18]"
            >
              {tAll("common.seeYourBookings")}
            </Link>
          </p>
        </>
      )}
    </form>
  );
}

// /book?service=...&staff=... se aane par fields pehle se bhare hote hain
function FormFromUrl({ services = defaultServices, customer, ...props }) {
  const params = useSearchParams();
  const planText = usePlanText();
  const serviceSlugs = services.map((service) => service.slug);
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
      services,
      planText
    ),
  };
  return (
    <Form
      key={`${params.toString()}-${serviceSlugs.join("|")}`}
      {...props}
      customer={customer}
      services={services}
      initial={initial}
    />
  );
}

// Bina login ke: form ki jagah sign in / sign up
function SignInGate() {
  const t = useTranslations("quote");
  // Bina language prefix ka path (/book); login ke baad router usi language mein wapas laata hai
  const pathname = usePathname();
  const params = useSearchParams();
  const query = params.toString();
  const next = encodeURIComponent(`${pathname}${query ? `?${query}` : ""}`);
  return (
    <div className="flex flex-col items-center gap-10 py-16 text-center" role="status">
      <span className="flex size-54 items-center justify-center rounded-full bg-gold-grad text-navy-deep shadow-lg">
        <Icon name="user" className="size-24" />
      </span>
      <h3 className="title-card font-bold text-navy">{t("signInToBook")}</h3>
      <p className="copy-sm max-w-320 text-muted">{t("signInText")}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-10">
        <Link href={`/login?next=${next}`} className={`${goldButton} copy-sm rounded-full! px-22 py-8`}>
          {t("signIn")}
        </Link>
        <Link
          href={`/signup?next=${next}`}
          className="copy-sm inline-flex items-center rounded-full border border-gold px-18 py-8 font-semibold text-navy transition hover:bg-gold-grad"
        >
          {t("createAccount")}
        </Link>
      </div>
    </div>
  );
}

function AccountBar({ customer }) {
  const t = useTranslations("quote");
  return (
    <p className="copy-sm mb-14 flex flex-wrap items-center gap-x-8 gap-y-4 rounded-[.8rem] bg-[#f5f7fd] px-12 py-8 text-muted">
      <Icon name="user" className="size-14 text-[#b47f18]" />
      <span>
        {t.rich("bookingAs", {
          name: customer.name,
          email: customer.email,
          b: (chunks) => <strong className="text-navy">{chunks}</strong>,
        })}
      </span>
      <Link
        href="/account"
        className="ms-auto font-semibold text-navy underline decoration-gold decoration-2 underline-offset-3 hover:text-[#b47f18]"
      >
        {t("myAccount")}
      </Link>
    </p>
  );
}

export default function QuoteForm(props) {
  const t = useTranslations("quote");
  const services = useCmsServices();
  const { status, customer } = useCustomer();

  if (status === "loading") {
    return (
      <p className="copy-sm flex items-center justify-center gap-8 py-30 text-muted" role="status">
        <Icon name="clock" className="size-14" />
        {t("loading")}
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
