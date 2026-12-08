"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { bookingErrorMessage, formatDate, slotLabel, statusMeaning } from "@/lib/booking";
import { bookingApi } from "@/lib/bookingApi";
import { site } from "@/lib/site";
import Icon from "./Icon";
import { goldButton } from "./ui";

// Customer booking number (PS-1001) aur phone se apni booking ka status dekhta hai.
// Database ka track_booking() dono sahi hon tabhi booking lautata hai.

const steps = ["New", "Confirmed", "Completed"];

const input =
  "h-42 w-full rounded-[.8rem] border border-navy/12 bg-[#f5f7fd] px-14 text-[length:max(.94rem,var(--min-text))] text-ink outline-none transition placeholder:text-muted/70 focus:border-gold focus:bg-white focus:ring-3 focus:ring-gold/25";

function Result({ booking }) {
  const cancelled = booking.status === "Cancelled";
  const current = steps.indexOf(booking.status);

  return (
    <div className="mt-20 rounded-[1.2rem] border border-navy/8 bg-white p-18 shadow-[0_0.8rem_2rem_rgb(20_36_80/0.08)]" role="status">
      <div className="flex flex-wrap items-center justify-between gap-10">
        <div>
          <p className="text-(length:--min-text) font-semibold tracking-[0.15em] text-[#9a6c14] uppercase">Booking</p>
          <p className="title-card font-bold text-navy">{booking.reference}</p>
        </div>
        <span
          className={`copy-sm rounded-full px-12 py-4 font-bold ${
            cancelled ? "bg-brand-red/10 text-brand-red" : "bg-gold/20 text-[#7a5414]"
          }`}
        >
          {booking.status}
        </span>
      </div>

      {!cancelled && (
        <ol className="mt-18 grid grid-cols-3 gap-6" aria-label="Booking progress">
          {steps.map((step, i) => (
            <li key={step} className="flex flex-col items-center gap-6 text-center">
              <span
                className={`flex size-32 items-center justify-center rounded-full text-[.9rem] font-bold ${
                  i <= current ? "bg-gold-grad text-navy-deep shadow-md" : "bg-[#eef1f8] text-muted"
                }`}
              >
                {i < current || booking.status === "Completed" ? <Icon name="tick" className="size-16" /> : i + 1}
              </span>
              <span className={`text-(length:--min-text) font-semibold ${i <= current ? "text-navy" : "text-muted"}`}>
                {step}
              </span>
            </li>
          ))}
        </ol>
      )}

      <p className="copy-sm mt-16 text-muted">{statusMeaning[booking.status]}</p>

      <dl className="copy-sm mt-14 grid gap-8 rounded-[1rem] bg-[#f5f7fd] p-14">
        {[
          ["Service", booking.service],
          ["Date", booking.booking_date ? formatDate(booking.booking_date, { weekday: "long", day: "numeric", month: "long", year: "numeric" }) : "—"],
          ["Time", booking.time_slot ? slotLabel(booking.time_slot) : "—"],
          ["Staff", booking.worker_name ? `${booking.worker_name} (${booking.staff_type})` : booking.staff_type],
        ].map(([label, value]) => (
          <div key={label} className="flex justify-between gap-12">
            <dt className="text-muted">{label}</dt>
            <dd className="text-right font-semibold text-navy">{value}</dd>
          </div>
        ))}
      </dl>

      <p className="copy-sm mt-14 text-muted">
        Need to change or cancel? Message us on{" "}
        <a
          href={`https://wa.me/${site.whatsapp}?text=${encodeURIComponent(`Hello, about my booking ${booking.reference}:`)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-[#178a42] underline underline-offset-3"
        >
          WhatsApp
        </a>{" "}
        or call <a href={`tel:${site.phone.replace(/\s/g, "")}`} className="font-semibold text-navy underline underline-offset-3">{site.phone}</a>.
      </p>
    </div>
  );
}

function TrackForm() {
  const params = useSearchParams();
  const [reference, setReference] = useState(params.get("ref") ?? "");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [booking, setBooking] = useState(null);

  const submit = async (event) => {
    event.preventDefault();
    if (loading) return;
    setLoading(true);
    setError("");
    setBooking(null);
    try {
      const data = await bookingApi("/api/bookings/track", {
        method: "POST",
        body: { reference: reference.trim(), phone: phone.trim() },
      });
      if (!data?.booking) {
        setError("We couldn't find a booking with this number and phone. Please check both and try again.");
        return;
      }
      setBooking(data.booking);
    } catch (trackError) {
      console.warn("Could not track booking:", trackError.message);
      setError(
        trackError.code === "NETWORK_OFFLINE" || trackError.code === "SERVER_UNAVAILABLE"
          ? bookingErrorMessage(trackError)
          : "Something went wrong. Please try again or contact us on WhatsApp."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <form onSubmit={submit} className="grid gap-14 sm:grid-cols-2">
        <label className="flex flex-col gap-5">
          <span className="copy-sm font-semibold text-navy">Booking Number</span>
          <input
            type="text"
            required
            placeholder="PS-1001"
            autoComplete="off"
            maxLength={20}
            value={reference}
            onChange={(event) => setReference(event.target.value.toUpperCase())}
            className={input}
          />
        </label>
        <label className="flex flex-col gap-5">
          <span className="copy-sm font-semibold text-navy">Phone Number</span>
          <input
            type="tel"
            required
            placeholder="Phone used for booking"
            autoComplete="tel"
            pattern="\+?[0-9 \-]{7,20}"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            className={input}
          />
        </label>
        <div className="flex justify-center sm:col-span-2">
          <button
            type="submit"
            disabled={loading}
            className={`${goldButton} h-40 cursor-pointer rounded-full! px-36 disabled:cursor-not-allowed disabled:opacity-60`}
          >
            {loading ? "Checking…" : "Track Booking"}
          </button>
        </div>
      </form>

      {error && (
        <p className="copy-sm mt-16 rounded-[.8rem] bg-brand-red/8 p-12 text-brand-red" role="alert">
          {error}
        </p>
      )}
      {booking && <Result booking={booking} />}
    </>
  );
}

export default function TrackBooking() {
  return (
    <Suspense fallback={null}>
      <TrackForm />
    </Suspense>
  );
}
