"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { hiringPlans, services as defaultServices, staffTypes } from "@/lib/site";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import Icon from "./Icon";
import useCmsServices from "./useCmsServices";
import { goldButton } from "./ui";

const empty = { name: "", phone: "", service: "", staffType: "", city: "", message: "" };
const defaultServiceNames = defaultServices.map((s) => s.title);
const planNames = hiringPlans.map((p) => p.title);

// Sirf list wali values hi accept hoti hain (URL / event se)
function allowed({ service, staffType, plan }, serviceNames = defaultServiceNames) {
  return {
    // Hiring option "Requirement Details" mein likha aata hai
    ...(planNames.includes(plan) && { message: `Hiring option: ${plan}` }),
    ...(serviceNames.includes(service) && { service }),
    ...(staffTypes.includes(staffType) && { staffType }),
  };
}

// Upar label, neeche icon ke saath input
function Field({ label, icon, required = false, select = false, textarea = false, className = "", children }) {
  return (
    <label className={`group flex min-w-0 flex-col gap-5 ${className}`}>
      <span className="copy-sm font-semibold text-navy">
        {label}
        {required && <span className="text-brand-red"> *</span>}
      </span>
      <span
        className={`relative flex rounded-[.8rem] border border-navy/12 bg-[#f5f7fd] transition focus-within:border-gold focus-within:bg-white focus-within:ring-3 focus-within:ring-gold/25 hover:border-gold/70 ${textarea ? "items-start" : "items-center"}`}
      >
        <Icon
          name={icon}
          className={`pointer-events-none absolute left-11 size-13 text-navy/50 transition group-focus-within:text-[#b47f18] ${textarea ? "top-11 desk:top-9" : ""}`}
        />
        {children}
        {select && <Icon name="chevron" className="pointer-events-none absolute right-10 size-10 text-navy/70" />}
      </span>
    </label>
  );
}

const control =
  "w-full rounded-[.8rem] bg-transparent pr-10 pl-32 text-[length:max(.94rem,var(--min-text))] text-ink outline-none placeholder:text-muted/70 desk:text-[length:max(.72rem,var(--min-text))]";

function Form({ extended = false, initial = empty, services = defaultServices }) {
  const [form, setForm] = useState(initial);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submitSuccess, setSubmitSuccess] = useState("");
  const serviceNames = services.map((service) => service.title);
  const input = `${control} h-38 desk:h-29`;
  // themed-select ka design globals.css mein hai
  const select = `${input} themed-select cursor-pointer appearance-none truncate pr-24`;

  useEffect(() => {
    const prefill = (event) => setForm((f) => ({ ...f, ...allowed(event.detail ?? {}) }));
    window.addEventListener("quote:prefill", prefill);
    return () => window.removeEventListener("quote:prefill", prefill);
  }, [serviceNames.join("\n")]);

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setSubmitError("");
    setSubmitSuccess("");
  };

  const submit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    setSubmitError("");
    setSubmitSuccess("");
    try {
      const client = createSupabaseBrowserClient();
      const { error } = await client.from("contact_inquiries").insert({
        full_name: form.name.trim(),
        phone_number: form.phone.trim(),
        service_required: form.service,
        staff_type: form.staffType,
        city_area: form.city.trim(),
        requirement_details: form.message.trim(),
      });
      if (error) throw new Error(`Could not save your request: ${error.message}`);

      setForm(empty);
      setSubmitSuccess("Your request has been submitted. Our team will follow up with you.");
    } catch (error) {
      console.error("Could not submit quote request:", error);
      setSubmitError("We couldn't submit your request. Please try again or use one of the contact options below.");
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
            <h3 className="title-card font-bold text-navy">Fill in Your Details</h3>
            <p className="copy-sm mt-2 text-muted">
              Submit your request for our team to review and follow up.
            </p>
          </div>
        </>
      )}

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
          value={form.phone}
          onChange={set("phone")}
          className={input}
        />
      </Field>
      <Field label="Service Required" icon="briefcase" required select>
        <select
          name="service"
          required
          value={form.service}
          onChange={set("service")}
          className={`${select} ${form.service ? "" : "text-muted"}`}
        >
          <option value="" disabled>
            Select a service
          </option>
          {serviceNames.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </Field>
      <Field label="Staff Type" icon="users" required select>
        <select
          name="staffType"
          required
          value={form.staffType}
          onChange={set("staffType")}
          className={`${select} ${form.staffType ? "" : "text-muted"}`}
        >
          <option value="" disabled>
            Select staff type
          </option>
          {staffTypes.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </Field>
      {extended && (
        <>
          <Field label="City / Area" icon="pin" className="sm:col-span-2">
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
          <Field label="Requirement Details" icon="document" textarea className="sm:col-span-2">
            <textarea
              name="message"
              placeholder="Tell us about your requirement"
              rows={6}
              maxLength={500}
              value={form.message}
              onChange={set("message")}
              className={`${control} resize-y py-9 desk:py-7`}
            />
          </Field>
        </>
      )}

      {submitError && (
        <p className="sm:col-span-2 text-sm leading-relaxed text-brand-red" role="alert">
          {submitError}
        </p>
      )}
      {submitSuccess && (
        <p className="sm:col-span-2 text-sm leading-relaxed text-navy" role="status">
          {submitSuccess}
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
          {submitting ? "Submitting…" : "Request a Quote"}
        </button>
      </div>
    </form>
  );
}

// /contact?service=...&staff=... se aane par fields pehle se bhare hote hain
function FormFromUrl({ services = defaultServices, ...props }) {
  const params = useSearchParams();
  const serviceNames = services.map((service) => service.title);
  const initial = {
    ...empty,
    ...allowed({
      service: params.get("service"),
      staffType: params.get("staff"),
      plan: params.get("plan"),
    }, serviceNames),
  };
  return <Form key={`${params.toString()}-${serviceNames.join("|")}`} {...props} services={services} initial={initial} />;
}

export default function QuoteForm(props) {
  const services = useCmsServices();
  return (
    <Suspense fallback={<Form {...props} services={services} />}>
      <FormFromUrl {...props} services={services} />
    </Suspense>
  );
}
