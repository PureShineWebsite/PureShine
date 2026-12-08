"use client";

import { useState } from "react";
import { bookingApi } from "@/lib/bookingApi";
import { inquiryTopics, site } from "@/lib/site";
import Dropdown from "./Dropdown";
import Icon from "./Icon";
import { Field, control } from "./QuoteForm";
import { goldButton } from "./ui";

// Contact page ka form: sirf sawal / inquiry. Booking ke liye /book page hai.
// Browser hamare /api/inquiries ko call karta hai (app/api/inquiries/route.js).

const empty = { name: "", phone: "", email: "", topic: "", message: "", website: "" };

const errorMessages = {
  NAME_REQUIRED: "Please enter your name.",
  PHONE_INVALID: "Please enter a valid phone number.",
  EMAIL_INVALID: "Please enter a valid email address, or leave it empty.",
  MESSAGE_TOO_SHORT: "Please write a little more about your question (at least 10 characters).",
  TOO_MANY_INQUIRIES: "We have already received several messages from this number today. Please contact us on WhatsApp.",
  NETWORK_OFFLINE: "We couldn't reach our server. Please check your internet connection and try again.",
  SERVER_UNAVAILABLE: "Our server is not responding right now. Please try again in a minute or contact us on WhatsApp.",
};
const errorMessage = (error) =>
  errorMessages[error?.code] ??
  errorMessages[Object.keys(errorMessages).find((key) => error?.message?.includes(key))] ??
  "We couldn't send your message. Please try again or contact us on WhatsApp.";

function Sent({ name, onReset }) {
  return (
    <div className="flex flex-col items-center gap-10 py-16 text-center sm:col-span-2" role="status">
      <span className="flex size-54 items-center justify-center rounded-full bg-gold-grad text-navy-deep shadow-lg">
        <Icon name="tick" className="size-26" />
      </span>
      <h3 className="title-card font-bold text-navy">Message sent!</h3>
      <p className="copy-sm max-w-320 text-muted">
        Thank you{name ? `, ${name}` : ""}. Our team will get back to you soon by phone, WhatsApp or email.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-10">
        <a
          href={`https://wa.me/${site.whatsapp}`}
          target="_blank"
          rel="noopener noreferrer"
          className="copy-sm inline-flex items-center gap-8 rounded-full bg-[#1da851] px-18 py-8 font-semibold text-white transition hover:bg-[#178a42]"
        >
          <Icon name="whatsapp" className="size-15" />
          Chat on WhatsApp
        </a>
        <button
          type="button"
          onClick={onReset}
          className="copy-sm cursor-pointer rounded-full border border-navy/20 px-18 py-8 font-semibold text-navy transition hover:border-gold"
        >
          Send another message
        </button>
      </div>
    </div>
  );
}

export default function InquiryForm() {
  const [form, setForm] = useState(empty);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [sentName, setSentName] = useState(null);
  const input = `${control} h-38 desk:h-29`;

  const set = (key) => (e) => {
    const value = e.target.value;
    setForm((f) => ({ ...f, [key]: value }));
    setSubmitError("");
  };

  const submit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setSubmitError("");
    try {
      await bookingApi("/api/inquiries", {
        method: "POST",
        body: {
          name: form.name.trim(),
          phone: form.phone.trim(),
          email: form.email.trim(),
          topic: form.topic,
          message: form.message.trim(),
          website: form.website,
        },
      });
      setSentName(form.name.trim().split(/\s+/)[0] ?? "");
      setForm(empty);
    } catch (error) {
      console.warn("Inquiry not sent:", error?.code ?? error?.message);
      setSubmitError(errorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit} className="grid gap-x-12 gap-y-14 text-ink sm:grid-cols-2 desk:gap-y-12">
      {sentName !== null ? (
        <Sent name={sentName} onReset={() => setSentName(null)} />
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
          <Field label="Email" icon="mail" hint="Optional">
            <input
              type="email"
              name="email"
              autoComplete="email"
              placeholder="you@example.com"
              maxLength={120}
              value={form.email}
              onChange={set("email")}
              className={input}
            />
          </Field>
          <Field label="Topic" icon="chat">
            <Dropdown
              name="topic"
              placeholder="General question"
              value={form.topic}
              onChange={set("topic")}
              options={inquiryTopics.map((t) => ({ value: t, label: t }))}
              className={`${input} pr-12`}
            />
          </Field>
          <Field label="Your Message" icon="document" textarea required className="sm:col-span-2">
            <textarea
              name="message"
              placeholder="How can we help you?"
              rows={5}
              required
              minLength={10}
              maxLength={1000}
              value={form.message}
              onChange={set("message")}
              className={`${control} resize-y py-9 desk:py-7`}
            />
          </Field>

          {/* Honeypot: insaan ko nahi dikhta, bot bhar dete hain */}
          <label className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden="true">
            Website
            <input type="text" name="ps_hp_field" tabIndex={-1} autoComplete="new-password" value={form.website} onChange={set("website")} />
          </label>

          {submitError && (
            <p className="text-sm leading-relaxed text-brand-red sm:col-span-2" role="alert">
              {submitError}
            </p>
          )}

          <div className="mt-4 flex justify-center sm:col-span-2">
            <button
              type="submit"
              disabled={submitting}
              aria-busy={submitting}
              className={`${goldButton} h-38 cursor-pointer gap-8! rounded-full! px-36 text-[length:max(.99rem,var(--min-text))] shadow-[0_0.6rem_1.6rem_rgb(217_164_59/0.45)]! disabled:cursor-not-allowed disabled:opacity-60 desk:h-30 desk:text-[length:max(.77rem,var(--min-text))]`}
            >
              <Icon name="mail" className="size-14 desk:size-12" />
              {submitting ? "Sending…" : "Send Message"}
            </button>
          </div>

          <p className="-mt-4 text-center text-(length:--min-text) text-muted sm:col-span-2">
            Want to book a service with a date and time?{" "}
            <a
              href="/book"
              className="font-semibold text-navy underline decoration-gold decoration-2 underline-offset-3 transition hover:text-[#b47f18]"
            >
              Go to the booking page
            </a>
          </p>
        </>
      )}
    </form>
  );
}
