"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  addDays,
  bookingErrorCode,
  bookingErrorMessage,
  describeError,
  bookingStatuses,
  defaultBookingSettings,
  formatDate,
  riyadhNow,
  slotLabel,
  slotsFor,
  slotsOverlap,
  weekday,
  weekdayNames,
  whatsappNumber,
} from "@/lib/booking";
import { isMaintenance, site, staffTypes } from "@/lib/site";
import { formatPrice, isPerUnit, maxQty, priceOptions, quote } from "@/lib/pricing";
import { uniqueChannel } from "@/lib/supabase/browser";
import AdminBookingSettings from "./AdminBookingSettings";
import useAdminWorkers from "./useAdminWorkers";

// Admin ka Bookings section: website aur phone se aayi bookings, time ke saath.
// Views: Today, Tomorrow (reminders), Upcoming, Overdue (date nikal gayi, kaam band nahi hua), Week (calendar), All, Reports.
// Har booking par worker assign, time badalna, WhatsApp buttons.

const views = [
  { id: "today", label: "Today" },
  { id: "tomorrow", label: "Tomorrow" },
  { id: "upcoming", label: "Upcoming" },
  { id: "overdue", label: "Overdue" },
  { id: "week", label: "Week" },
  { id: "all", label: "All" },
  { id: "reports", label: "Reports" },
];

const byTime = (a, b) =>
  (a.booking_date ?? "9999").localeCompare(b.booking_date ?? "9999") ||
  (a.time_slot ?? "").localeCompare(b.time_slot ?? "") ||
  (a.created_at ?? "").localeCompare(b.created_at ?? "");

const longDate = (date) => formatDate(date, { weekday: "long", day: "numeric", month: "long" });

function migrationError(error, label) {
  if (error?.code === "42703" || error?.code === "PGRST204" || error?.code === "42P01" || error?.code === "PGRST205") {
    return new Error("Apply the booking migrations (006 and 007) in supabase/migrations, then refresh.");
  }
  return new Error(`${label}: ${error?.message ?? "Unknown error"}`);
}

const whenText = (b) => (b.booking_date ? `${longDate(b.booking_date)}, ${slotLabel(b.time_slot)}` : "");
const lines = (items) => items.filter(Boolean).join("\n");
// Customer apne account mein booking dekhta hai (login ke baad wahi booking highlight hoti hai)
const trackLink = (b) => `https://${site.website}/account${b.reference ? `#${encodeURIComponent(b.reference)}` : ""}`;

// WhatsApp ke pehle se likhe messages
const messages = {
  confirm: (b) =>
    lines([
      `Hello ${b.full_name},`,
      `Your ${site.brand} booking ${b.reference ?? ""} is confirmed.`,
      `Service: ${b.service_required}`,
      b.booking_date && `Time: ${whenText(b)}`,
      b.address && `Address: ${b.address}`,
      b.total_amount != null && `Total: ${formatPrice(b.total_amount)} (incl. VAT), pay after the service`,
      `See your booking: ${trackLink(b)}`,
      `Questions? Call us on ${site.phone}.`,
    ]),
  reminder: (b) =>
    lines([
      `Hello ${b.full_name},`,
      `Reminder from ${site.brand}: your ${b.service_required} booking (${b.reference ?? ""}) is on ${whenText(b)}.`,
      b.address && `Address: ${b.address}`,
      `See your booking: ${trackLink(b)}`,
      `Need to change the time? Reply to this message or call ${site.phone}.`,
    ]),
  worker: (b, worker) =>
    lines([
      `Hello ${worker.full_name.split(" ")[0]},`,
      `New job from ${site.brand}: ${b.reference ?? ""}`,
      `Service: ${b.service_required}`,
      `Time: ${whenText(b)}`,
      `Customer: ${b.full_name}, ${b.phone_number}`,
      b.address && `Address: ${b.address}`,
      b.city_area && `Area: ${b.city_area}`,
      b.postal_code && `Postal code: ${b.postal_code}`,
      b.map_url && `Map: ${b.map_url}`,
      b.requirement_details && `Details: ${b.requirement_details}`,
    ]),
};

const waLink = (phone, text) => `https://wa.me/${whatsappNumber(phone)}?text=${encodeURIComponent(text)}`;

function StatusBadge({ status }) {
  return <span className={`admin-booking-badge is-${String(status).toLowerCase()}`}>{status}</span>;
}

// Is booking ke liye kaun se workers sahi hain, aur kaun us time busy hai
function workerOptions(booking, workers, bookings) {
  const wantGender =
    booking.staff_type === "Woman Cleaner" ? "Woman" : booking.staff_type === "Man Cleaner" ? "Man" : null;
  return workers
    .filter(
      (w) =>
        w.id === booking.worker_id ||
        (w.active &&
          (!booking.service_slug || w.service_slugs.includes(booking.service_slug)) &&
          (!wantGender || w.gender === wantGender))
    )
    .map((w) => ({
      ...w,
      busy:
        w.id !== booking.worker_id &&
        bookings.some(
          (other) =>
            other.id !== booking.id &&
            other.worker_id === w.id &&
            other.status !== "Cancelled" &&
            other.booking_date === booking.booking_date &&
            slotsOverlap(other.time_slot, booking.time_slot)
        ),
    }));
}

function RescheduleForm({ booking, service, settings, saving, onSave, onCancel }) {
  const [date, setDate] = useState(booking.booking_date ?? riyadhNow().date);
  const slots = slotsFor(isMaintenance(service) ? "maintenance" : "cleaning", settings);
  const [slot, setSlot] = useState(slots.includes(booking.time_slot) ? booking.time_slot : slots[0]);
  return (
    <form
      className="admin-booking-reschedule"
      onSubmit={(event) => {
        event.preventDefault();
        onSave(date, slot);
      }}
    >
      <label className="admin-field">
        <span>New date</span>
        <input type="date" required value={date} onChange={(event) => setDate(event.target.value)} />
      </label>
      <label className="admin-field">
        <span>New time</span>
        <select value={slot} onChange={(event) => setSlot(event.target.value)}>
          {slots.map((item) => (
            <option key={item} value={item}>{slotLabel(item)}</option>
          ))}
        </select>
      </label>
      <button type="submit" className="admin-button admin-button-primary" disabled={saving}>
        Save time
      </button>
      <button type="button" className="admin-button admin-button-secondary" onClick={onCancel}>
        Cancel
      </button>
    </form>
  );
}

// Booking ka price: package aur total. Admin final amount badal sakta hai (site par extra kaam, discount)
function BookingPrice({ booking, saving, onSave }) {
  const [editing, setEditing] = useState(false);
  const [amount, setAmount] = useState("");
  const hasTotal = booking.total_amount != null;

  return (
    <div className="admin-booking-price">
      <p>
        <span className="admin-help">Package</span>
        <br />
        <strong>
          {booking.price_option
            ? `${booking.price_option}${booking.quantity > 1 ? ` × ${booking.quantity}` : ""}`
            : "No package (price on quote)"}
        </strong>
      </p>
      <p>
        <span className="admin-help">Total (incl. VAT)</span>
        <br />
        <strong>{hasTotal ? formatPrice(booking.total_amount) : "Not set"}</strong>
        {hasTotal && booking.vat_amount != null && <span className="admin-help"> · VAT {formatPrice(booking.vat_amount)}</span>}
      </p>
      {editing ? (
        <form
          className="admin-price-actions"
          onSubmit={async (event) => {
            event.preventDefault();
            if (await onSave(booking, amount === "" ? null : Number(amount))) setEditing(false);
          }}
        >
          <input
            type="number"
            min={0}
            step="0.01"
            aria-label="Final amount in SAR"
            placeholder="SAR"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
          />
          <button type="submit" className="admin-button admin-button-primary" disabled={saving}>
            Save amount
          </button>
          <button type="button" className="admin-button admin-button-secondary" onClick={() => setEditing(false)}>
            Cancel
          </button>
        </form>
      ) : (
        <button
          type="button"
          className="admin-button admin-button-secondary"
          disabled={saving}
          onClick={() => {
            setAmount(hasTotal ? String(booking.total_amount) : "");
            setEditing(true);
          }}
        >
          {hasTotal ? "Change amount" : "Set amount"}
        </button>
      )}
    </div>
  );
}

function BookingCard({ booking, service, workers, bookings, settings, saving, today, onStatus, onDelete, onAssign, onReschedule, onPrice }) {
  const [rescheduling, setRescheduling] = useState(false);
  const options = workerOptions(booking, workers, bookings);
  const worker = workers.find((w) => w.id === booking.worker_id);
  const upcoming = booking.booking_date && booking.booking_date >= today && booking.status !== "Cancelled";

  return (
    <article className="admin-inquiry-item admin-booking-item" id={`booking-${booking.id}`}>
      <div className="admin-inquiry-header">
        <div className="admin-inquiry-heading">
          <p className="admin-booking-when">
            {booking.booking_date ? (
              <>
                <strong>{slotLabel(booking.time_slot)}</strong>
                <span>{longDate(booking.booking_date)}</span>
              </>
            ) : (
              <span>No date (old request)</span>
            )}
          </p>
          <h3>
            {booking.full_name}
            {booking.reference && <span className="admin-booking-ref">{booking.reference}</span>}
            {booking.source === "admin" && <span className="admin-booking-ref">Added by admin</span>}
          </h3>
          <StatusBadge status={booking.status} />
        </div>
        <div className="admin-inquiry-actions admin-booking-actions">
          <label className="admin-inquiry-status">
            <span>Status</span>
            <select
              aria-label={`Status for ${booking.full_name}`}
              value={booking.status}
              onChange={(event) => onStatus(booking, event.target.value)}
              disabled={saving}
            >
              {bookingStatuses.map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </label>
          {booking.booking_date && (
            <label className="admin-inquiry-status">
              <span>Worker</span>
              <select
                aria-label={`Worker for ${booking.full_name}`}
                value={booking.worker_id ?? ""}
                onChange={(event) => onAssign(booking, event.target.value || null)}
                disabled={saving}
              >
                <option value="">Not assigned</option>
                {options.map((w) => (
                  <option key={w.id} value={w.id} disabled={w.busy}>
                    {w.full_name}
                    {w.busy ? " (busy)" : ""}
                    {!w.active ? " (inactive)" : ""}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      </div>

      <div className="admin-booking-buttons">
        {booking.status === "New" && (
          <a className="admin-button admin-booking-whatsapp" href={waLink(booking.phone_number, messages.confirm(booking))} target="_blank" rel="noopener noreferrer">
            Confirm on WhatsApp
          </a>
        )}
        {booking.status === "Confirmed" && upcoming && (
          <a className="admin-button admin-booking-whatsapp" href={waLink(booking.phone_number, messages.reminder(booking))} target="_blank" rel="noopener noreferrer">
            Send reminder
          </a>
        )}
        {worker?.phone_number && upcoming && (
          <a className="admin-button admin-booking-whatsapp is-worker" href={waLink(worker.phone_number, messages.worker(booking, worker))} target="_blank" rel="noopener noreferrer">
            Send to {worker.full_name.split(" ")[0]}
          </a>
        )}
        {booking.booking_date && booking.status !== "Completed" && (
          <button type="button" className="admin-button admin-button-secondary" onClick={() => setRescheduling((open) => !open)} disabled={saving}>
            Change time
          </button>
        )}
        <button
          type="button"
          className="admin-button admin-button-danger"
          onClick={() => onDelete(booking)}
          disabled={saving}
          aria-label={`Delete booking from ${booking.full_name}`}
        >
          Delete
        </button>
      </div>

      {rescheduling && (
        <RescheduleForm
          booking={booking}
          service={service}
          settings={settings}
          saving={saving}
          onCancel={() => setRescheduling(false)}
          onSave={async (date, slot) => {
            if (await onReschedule(booking, date, slot)) setRescheduling(false);
          }}
        />
      )}

      <div className="admin-inquiry-facts">
        <p>
          <span>Phone number</span>
          <a href={`tel:${encodeURIComponent(booking.phone_number)}`}>{booking.phone_number}</a>
        </p>
        <p>
          <span>Service</span>
          <strong>{booking.service_required}</strong>
        </p>
        <p>
          <span>Staff type</span>
          <strong>{booking.staff_type}</strong>
        </p>
        <p>
          <span>Address</span>
          <strong>{booking.address || "Not provided"}</strong>
        </p>
        {booking.map_url && (
          <p>
            <span>Location</span>
            <a href={booking.map_url} target="_blank" rel="noopener noreferrer">Open in Google Maps</a>
          </p>
        )}
        <p>
          <span>City / Area</span>
          <strong>{booking.city_area || "Not provided"}</strong>
        </p>
        <p>
          <span>Postal code</span>
          <strong>{booking.postal_code || "Not provided"}</strong>
        </p>
        <p>
          <span>Booked on</span>
          <strong>{new Date(booking.created_at).toLocaleString()}</strong>
        </p>
      </div>
      <BookingPrice booking={booking} saving={saving} onSave={onPrice} />
      {booking.requirement_details && (
        <div className="admin-inquiry-details">
          <h4>Requirement details</h4>
          <p>{booking.requirement_details}</p>
        </div>
      )}
    </article>
  );
}

const emptyNewBooking = {
  full_name: "",
  phone_number: "",
  service_slug: "",
  staff_type: "",
  booking_date: "",
  time_slot: "",
  address: "",
  map_url: "",
  city_area: "",
  postal_code: "",
  requirement_details: "",
  status: "Confirmed",
  option: "",
  quantity: 1,
};

// Phone / WhatsApp se aayi booking admin khud daalta hai
function NewBookingForm({ supabase, services, settings, onDone, onCancel }) {
  const [draft, setDraft] = useState({ ...emptyNewBooking, booking_date: riyadhNow().date });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const service = services.find((s) => s.slug === draft.service_slug);
  const maintenance = isMaintenance(service);
  const slots = service ? slotsFor(maintenance ? "maintenance" : "cleaning", settings) : [];
  const options = priceOptions(service);
  const option = options.find((o) => o.id === draft.option);
  const total = quote(option, draft.quantity, settings.vat_percent ?? 15);
  const set = (key) => (event) =>
    setDraft((d) => ({
      ...d,
      [key]: event.target.value,
      ...(key === "service_slug" && { time_slot: "", option: "", quantity: 1 }),
      ...(key === "option" && { quantity: 1 }),
    }));

  async function create(force) {
    const { data, error: rpcError } = await supabase.rpc("admin_create_booking", {
      p_full_name: draft.full_name.trim(),
      p_phone_number: draft.phone_number.trim(),
      p_service_slug: draft.service_slug,
      p_staff_type: maintenance ? "" : draft.staff_type,
      p_booking_date: draft.booking_date,
      p_time_slot: draft.time_slot,
      p_address: draft.address.trim(),
      p_map_url: draft.map_url.trim(),
      p_city_area: draft.city_area.trim(),
      p_requirement_details: draft.requirement_details.trim(),
      p_status: draft.status,
      p_force: force,
      p_postal_code: draft.postal_code.trim(),
      p_price_option: option?.id ?? "",
      p_quantity: total?.quantity ?? 1,
    });
    if (rpcError) throw rpcError;
    return data;
  }

  async function submit(event) {
    event.preventDefault();
    // quote() quantity ko max par rok deta hai: chupchaap kam quantity save na ho
    if (option && isPerUnit(option)) {
      const typed = Number(draft.quantity);
      if (!Number.isInteger(typed) || typed < 1 || typed > maxQty(option)) {
        setError(`Quantity must be a whole number from 1 to ${maxQty(option)} for this package.`);
        return;
      }
    }
    setSaving(true);
    setError("");
    try {
      let reference;
      try {
        reference = await create(false);
      } catch (firstError) {
        if (!firstError?.message?.includes("SLOT_FULL")) throw firstError;
        if (!window.confirm("This time slot is already full. Add the booking anyway?")) return;
        reference = await create(true);
      }
      onDone(reference);
    } catch (createError) {
      if (bookingErrorCode(createError)) console.warn("Booking not accepted:", bookingErrorCode(createError));
      else console.error("Could not create booking:", describeError(createError));
      setError(bookingErrorMessage(createError));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="admin-section admin-booking-new" onSubmit={submit}>
      <h2>New booking</h2>
      <p className="admin-help">For customers who book by phone or WhatsApp. They will get a booking number too.</p>
      <div className="admin-field-grid">
        <label className="admin-field">
          <span>Customer name</span>
          <input required maxLength={80} value={draft.full_name} onChange={set("full_name")} />
        </label>
        <label className="admin-field">
          <span>Phone number</span>
          <input type="tel" required pattern="\+?[0-9 \-]{7,20}" value={draft.phone_number} onChange={set("phone_number")} />
        </label>
      </div>
      <div className="admin-field-grid">
        <label className="admin-field">
          <span>Service</span>
          <select required value={draft.service_slug} onChange={set("service_slug")}>
            <option value="" disabled>Select a service</option>
            {services.map((s) => (
              <option key={s.slug} value={s.slug}>{s.title}</option>
            ))}
          </select>
        </label>
        {service && !maintenance ? (
          <label className="admin-field">
            <span>Staff type</span>
            <select required value={draft.staff_type} onChange={set("staff_type")}>
              <option value="" disabled>Select staff type</option>
              {staffTypes.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </label>
        ) : (
          <label className="admin-field">
            <span>Status</span>
            <select value={draft.status} onChange={set("status")}>
              <option value="Confirmed">Confirmed</option>
              <option value="New">New</option>
            </select>
          </label>
        )}
      </div>
      <div className="admin-field-grid">
        <label className="admin-field">
          <span>Date</span>
          <input type="date" required value={draft.booking_date} onChange={set("booking_date")} />
        </label>
        <label className="admin-field">
          <span>Time slot</span>
          <select required value={draft.time_slot} onChange={set("time_slot")} disabled={!service}>
            <option value="" disabled>{service ? "Select a time" : "Choose a service first"}</option>
            {slots.map((slot) => (
              <option key={slot} value={slot}>{slotLabel(slot)}</option>
            ))}
          </select>
        </label>
      </div>
      {options.length > 0 && (
        <div className="admin-field-grid">
          <label className="admin-field">
            <span>Package</span>
            <select value={draft.option} onChange={set("option")}>
              <option value="">No package (set amount later)</option>
              {options.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name} · {formatPrice(o.price)}
                  {isPerUnit(o) ? ` ${o.unit}` : ""}
                </option>
              ))}
            </select>
          </label>
          {isPerUnit(option) ? (
            <label className="admin-field">
              <span>Quantity ({option.unit})</span>
              <input
                type="number"
                min={1}
                max={maxQty(option)}
                value={draft.quantity}
                onChange={set("quantity")}
              />
            </label>
          ) : (
            <p className="admin-help admin-price-unit-help">{total ? `Total: ${formatPrice(total.total)} incl. VAT` : ""}</p>
          )}
        </div>
      )}
      {isPerUnit(option) && total && <p className="admin-help">Total: {formatPrice(total.total)} incl. VAT</p>}
      <label className="admin-field">
        <span>Address</span>
        <input maxLength={200} value={draft.address} onChange={set("address")} />
      </label>
      <div className="admin-field-grid">
        <label className="admin-field">
          <span>Google Maps link</span>
          <input type="url" pattern="https://.*" maxLength={500} value={draft.map_url} onChange={set("map_url")} />
        </label>
        <label className="admin-field">
          <span>City / Area</span>
          <input maxLength={80} value={draft.city_area} onChange={set("city_area")} />
        </label>
      </div>
      <label className="admin-field">
        <span>Postal code (optional)</span>
        <input inputMode="numeric" pattern="[0-9]{5}" maxLength={5} placeholder="5 digits" value={draft.postal_code} onChange={set("postal_code")} />
      </label>
      {service && !maintenance && (
        <label className="admin-field">
          <span>Status</span>
          <select value={draft.status} onChange={set("status")}>
            <option value="Confirmed">Confirmed</option>
            <option value="New">New</option>
          </select>
        </label>
      )}
      <label className="admin-field">
        <span>Details</span>
        <textarea rows={3} maxLength={500} value={draft.requirement_details} onChange={set("requirement_details")} />
      </label>
      {error && <p className="admin-error" role="alert">{error}</p>}
      <div className="admin-worker-form-actions">
        <button type="submit" className="admin-button admin-button-primary" disabled={saving}>
          {saving ? "Saving…" : "Add booking"}
        </button>
        <button type="button" className="admin-button admin-button-secondary" onClick={onCancel} disabled={saving}>
          Cancel
        </button>
      </div>
    </form>
  );
}

function ReportTable({ title, rows }) {
  return (
    <div className="admin-booking-report">
      <h3>{title}</h3>
      {rows.length ? (
        <table>
          <tbody>
            {rows.map(([label, value]) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                <td>{value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="admin-help">No data.</p>
      )}
    </div>
  );
}

// Reports: mahine ke hisaab se ginti, aur Excel ke liye CSV
function Reports({ bookings, workers }) {
  const [month, setMonth] = useState(() => riyadhNow().date.slice(0, 7));
  const inMonth = bookings.filter((b) => (b.booking_date ?? b.created_at?.slice(0, 10) ?? "").startsWith(month));
  const count = (list, key) =>
    Object.entries(
      list.reduce((acc, b) => {
        const value = typeof key === "function" ? key(b) : b[key];
        acc[value] = (acc[value] ?? 0) + 1;
        return acc;
      }, {})
    ).sort((a, b) => b[1] - a[1]);
  const active = inMonth.filter((b) => b.status !== "Cancelled");
  const byService = count(inMonth, "service_required");
  const byStatus = count(inMonth, "status");
  const byDay = count(active.filter((b) => b.booking_date), (b) => weekdayNames[weekday(b.booking_date)]);
  const byWorker = count(
    active.filter((b) => b.worker_id),
    (b) => workers.find((w) => w.id === b.worker_id)?.full_name ?? "Deleted worker"
  );
  const fromAdmin = inMonth.filter((b) => b.source === "admin").length;
  // Kamai: sirf Completed bookings ka total; aane wali (New / Confirmed) alag
  const sum = (list) => list.reduce((acc, b) => acc + (Number(b.total_amount) || 0), 0);
  const earned = sum(inMonth.filter((b) => b.status === "Completed"));
  const expected = sum(inMonth.filter((b) => b.status === "New" || b.status === "Confirmed"));
  const revenueByService = Object.entries(
    inMonth
      .filter((b) => b.status === "Completed" && b.total_amount != null)
      .reduce((acc, b) => {
        acc[b.service_required] = (acc[b.service_required] ?? 0) + Number(b.total_amount);
        return acc;
      }, {})
  )
    .sort((a, b) => b[1] - a[1])
    .map(([label, value]) => [label, formatPrice(value)]);

  function downloadCsv() {
    const header = ["Booking", "Date", "Time", "Service", "Package", "Quantity", "Total (SAR, incl. VAT)", "VAT (SAR)", "Staff type", "Customer", "Phone", "Address", "City", "Postal code", "Worker", "Status", "Source", "Booked on"];
    const rows = [...inMonth].sort(byTime).map((b) => [
      b.reference ?? "",
      b.booking_date ?? "",
      b.time_slot ? slotLabel(b.time_slot) : "",
      b.service_required,
      b.price_option ?? "",
      b.quantity ?? "",
      b.total_amount ?? "",
      b.vat_amount ?? "",
      b.staff_type,
      b.full_name,
      b.phone_number,
      b.address ?? "",
      b.city_area ?? "",
      b.postal_code ?? "",
      workers.find((w) => w.id === b.worker_id)?.full_name ?? "",
      b.status,
      b.source ?? "website",
      new Date(b.created_at).toLocaleString(),
    ]);
    const csv = [header, ...rows]
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      .join("\r\n");
    // BOM taaki Excel Arabic/Urdu naam bhi sahi dikhaye
    const url = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `bookings-${month}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="admin-booking-reports">
      <div className="admin-booking-week-nav">
        <label className="admin-field admin-inquiry-filter">
          <span>Month</span>
          <input type="month" value={month} onChange={(event) => setMonth(event.target.value)} />
        </label>
        <button type="button" className="admin-button admin-button-secondary" onClick={downloadCsv} disabled={!inMonth.length}>
          Download Excel (CSV)
        </button>
      </div>
      <ul className="admin-booking-summary">
        <li><strong>{inMonth.length}</strong><span>Total bookings</span></li>
        <li><strong>{inMonth.filter((b) => b.status === "Completed").length}</strong><span>Completed</span></li>
        <li><strong>{inMonth.filter((b) => b.status === "Cancelled").length}</strong><span>Cancelled</span></li>
        <li><strong>{fromAdmin}</strong><span>Added by admin (phone / WhatsApp)</span></li>
        <li><strong>{formatPrice(earned)}</strong><span>Earned (completed, incl. VAT)</span></li>
        <li><strong>{formatPrice(expected)}</strong><span>Expected (new and confirmed)</span></li>
      </ul>
      <div className="admin-booking-report-grid">
        <ReportTable title="By service" rows={byService} />
        <ReportTable title="By status" rows={byStatus} />
        <ReportTable title="Busiest days" rows={byDay} />
        <ReportTable title="Jobs per worker" rows={byWorker} />
        <ReportTable title="Earned by service" rows={revenueByService} />
      </div>
    </div>
  );
}

export default function AdminBookings({ supabase, services = [], initialView, initialPanel, initialStatus }) {
  const { workers, error: workersError } = useAdminWorkers(supabase);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [realtime, setRealtime] = useState("connecting");
  const [settings, setSettings] = useState(defaultBookingSettings);
  const [view, setView] = useState(initialView ?? "today");
  const [statusFilter, setStatusFilter] = useState(initialStatus ?? "Active");
  const [serviceFilter, setServiceFilter] = useState("All");
  const [weekStart, setWeekStart] = useState(() => riyadhNow().date);
  const [selectedId, setSelectedId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState({ type: "", text: "" });
  const [panel, setPanel] = useState(initialPanel ?? null); // "settings" | "new" | null
  const today = riyadhNow().date;
  const tomorrow = addDays(today, 1);

  const load = useCallback(async () => {
    const [bookingResult, settingsResult] = await Promise.all([
      supabase.from("contact_inquiries").select("*").order("created_at", { ascending: false }),
      supabase.from("booking_settings").select("*").eq("id", 1).maybeSingle(),
    ]);
    if (bookingResult.error) throw migrationError(bookingResult.error, "Could not load bookings");
    if (settingsResult.error) throw migrationError(settingsResult.error, "Could not load booking settings");
    setBookings(bookingResult.data ?? []);
    if (settingsResult.data) setSettings({ ...defaultBookingSettings, ...settingsResult.data });
  }, [supabase]);

  const run = useCallback(
    async (showLoading) => {
      if (showLoading) setLoading(true);
      try {
        await load();
        setLoadError("");
      } catch (error) {
        setLoadError(error.message);
      } finally {
        setLoading(false);
      }
    },
    [load]
  );

  useEffect(() => {
    if (!supabase) return undefined;
    let active = true;
    void run(true);
    const channel = uniqueChannel(supabase, "admin-bookings")
      .on("postgres_changes", { event: "*", schema: "public", table: "contact_inquiries" }, () => active && void run(false))
      .on("postgres_changes", { event: "*", schema: "public", table: "booking_settings" }, () => active && void run(false))
      .subscribe((status) => {
        if (!active) return;
        if (status === "SUBSCRIBED") setRealtime("connected");
        else if (["CHANNEL_ERROR", "TIMED_OUT", "CLOSED"].includes(status)) setRealtime("error");
      });
    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [supabase, run]);

  const filtered = useMemo(
    () =>
      bookings.filter(
        (b) =>
          (statusFilter === "All" ||
            (statusFilter === "Active" ? b.status !== "Cancelled" : b.status === statusFilter)) &&
          (serviceFilter === "All" || b.service_required === serviceFilter)
      ),
    [bookings, statusFilter, serviceFilter]
  );

  const dayList = (date) => filtered.filter((b) => b.booking_date === date).sort(byTime);
  const upcomingList = filtered.filter((b) => b.booking_date && b.booking_date >= today).sort(byTime);
  // Date nikal gayi par booking abhi bhi New / Confirmed: admin ko Complete, Cancel ya Reschedule karni hai
  const isOverdue = (b) => b.booking_date && b.booking_date < today && (b.status === "New" || b.status === "Confirmed");
  const overdueList = filtered.filter(isOverdue).sort(byTime);
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const counts = {
    today: bookings.filter((b) => b.booking_date === today && b.status !== "Cancelled").length,
    newOnes: bookings.filter((b) => b.status === "New").length,
    unassigned: bookings.filter((b) => b.booking_date >= today && b.status !== "Cancelled" && !b.worker_id).length,
    upcoming: bookings.filter((b) => b.booking_date && b.booking_date >= today && b.status !== "Cancelled").length,
    overdue: bookings.filter(isOverdue).length,
  };
  const selected = bookings.find((b) => b.id === selectedId);

  async function withSaving(action, successText) {
    if (saving) return false;
    setSaving(true);
    setNotice({ type: "", text: "" });
    try {
      await action();
      if (successText) setNotice({ type: "success", text: successText });
      return true;
    } catch (error) {
      if (bookingErrorCode(error)) console.warn("Action not accepted:", bookingErrorCode(error));
      else console.error("Admin action failed:", describeError(error));
      setNotice({ type: "error", text: error?.message?.match(/^[A-Z_]+$/) ? bookingErrorMessage(error) : error.message });
      return false;
    } finally {
      setSaving(false);
    }
  }

  const patchBooking = async (booking, values, label) => {
    const { data, error } = await supabase
      .from("contact_inquiries")
      .update(values)
      .eq("id", booking.id)
      .select("*")
      .maybeSingle();
    if (error) {
      if (error.message?.includes("WORKER_BUSY")) throw new Error(bookingErrorMessage(error));
      throw new Error(`Could not ${label}: ${error.message}`);
    }
    if (!data) throw new Error(`Could not ${label}: the booking no longer exists.`);
    setBookings((current) => current.map((b) => (b.id === booking.id ? data : b)));
  };

  const updateStatus = (booking, status) =>
    booking.status !== status &&
    withSaving(() => patchBooking(booking, { status }, "update booking"), `Booking ${booking.reference ?? ""} marked ${status}.`);

  const assignWorker = (booking, workerId) =>
    withSaving(
      () => patchBooking(booking, { worker_id: workerId }, "assign worker"),
      workerId ? `Worker assigned to ${booking.reference ?? "booking"}.` : "Worker removed."
    );

  // Final amount (VAT ka hissa settings ke VAT % se). Khaali = amount hatao
  const setPrice = (booking, amount) =>
    withSaving(() => {
      if (amount !== null && !(amount >= 0 && amount <= 10000000)) throw new Error("Enter a valid amount.");
      const vat = Number(settings.vat_percent ?? 15);
      const total = amount === null ? null : Math.round(amount * 100) / 100;
      return patchBooking(
        booking,
        {
          total_amount: total,
          vat_amount: total === null ? null : Math.round((total - total / (1 + vat / 100)) * 100) / 100,
        },
        "update amount"
      );
    }, `Amount updated for ${booking.reference ?? "booking"}.`);

  const reschedule = (booking, date, slot) =>
    withSaving(async () => {
      const call = (force) =>
        supabase.rpc("admin_reschedule_booking", { p_id: booking.id, p_booking_date: date, p_time_slot: slot, p_force: force });
      let { error } = await call(false);
      if (error?.message?.includes("SLOT_FULL")) {
        if (!window.confirm("This time slot is already full. Move the booking anyway?")) throw new Error("Time not changed.");
        ({ error } = await call(true));
      }
      if (error) throw new Error(bookingErrorMessage(error));
      await load();
    }, `Booking ${booking.reference ?? ""} moved to ${longDate(date)}, ${slotLabel(slot)}.`);

  const deleteBooking = (booking) => {
    if (!window.confirm(`Delete the booking from ${booking.full_name}? This cannot be undone. Tip: use "Cancelled" to keep a record.`)) return;
    void withSaving(async () => {
      const { data, error } = await supabase.from("contact_inquiries").delete().eq("id", booking.id).select("id").maybeSingle();
      if (error) throw new Error(`Could not delete booking: ${error.message}`);
      if (!data) throw new Error("Could not delete booking: it no longer exists.");
      setBookings((current) => current.filter((b) => b.id !== booking.id));
      if (selectedId === booking.id) setSelectedId(null);
    }, "Booking deleted.");
  };

  const card = (booking) => (
    <BookingCard
      key={booking.id}
      booking={booking}
      service={services.find((s) => s.slug === booking.service_slug)}
      workers={workers}
      bookings={bookings}
      settings={settings}
      saving={saving}
      today={today}
      onStatus={(b, status) => void updateStatus(b, status)}
      onDelete={deleteBooking}
      onAssign={(b, workerId) => void assignWorker(b, workerId)}
      onReschedule={reschedule}
      onPrice={setPrice}
    />
  );

  const groupByDate = (list) =>
    list.reduce((groups, booking) => {
      const last = groups[groups.length - 1];
      if (last?.date === booking.booking_date) last.items.push(booking);
      else groups.push({ date: booking.booking_date, items: [booking] });
      return groups;
    }, []);
  const upcomingGroups = groupByDate(upcomingList);
  const overdueGroups = groupByDate(overdueList);

  const dayView = (date, emptyText) => {
    const list = dayList(date);
    return list.length ? <div className="admin-inquiry-list">{list.map(card)}</div> : <p className="admin-empty-state">{emptyText}</p>;
  };

  return (
    <div className="admin-editor admin-inquiry-editor admin-booking-editor">
      <div className="admin-inquiry-toolbar">
        <div className="admin-inquiry-toolbar-copy">
          <h2>Bookings</h2>
          <p>Bookings from the website and by phone, with date and time. New bookings appear automatically.</p>
        </div>
        <div className="admin-inquiry-controls">
          <span
            className={`admin-inquiry-live${realtime === "connected" ? " is-connected" : ""}${realtime === "error" ? " is-error" : ""}`}
            role="status"
          >
            <span className="admin-inquiry-live-dot" aria-hidden="true" />
            {realtime === "connected" ? "Live updates on" : realtime === "error" ? "Live updates unavailable" : "Connecting…"}
          </span>
          <button
            type="button"
            className="admin-button admin-button-primary"
            onClick={() => setPanel((p) => (p === "new" ? null : "new"))}
            aria-expanded={panel === "new"}
          >
            {panel === "new" ? "Close" : "New booking"}
          </button>
          <button
            type="button"
            className="admin-button admin-button-secondary"
            onClick={() => setPanel((p) => (p === "settings" ? null : "settings"))}
            aria-expanded={panel === "settings"}
          >
            {panel === "settings" ? "Close settings" : "Booking settings"}
          </button>
        </div>
      </div>

      <ul className="admin-booking-summary">
        <li><strong>{counts.today}</strong><span>Today</span></li>
        <li className={counts.newOnes ? "is-attention" : ""}><strong>{counts.newOnes}</strong><span>Waiting for confirmation</span></li>
        <li className={counts.unassigned ? "is-attention" : ""}><strong>{counts.unassigned}</strong><span>No worker assigned</span></li>
        <li><strong>{counts.upcoming}</strong><span>Upcoming</span></li>
        <li className={counts.overdue ? "is-attention" : ""}><strong>{counts.overdue}</strong><span>Overdue</span></li>
      </ul>

      {panel === "settings" && <AdminBookingSettings supabase={supabase} settings={settings} onSaved={setSettings} />}
      {panel === "new" && (
        <NewBookingForm
          supabase={supabase}
          services={services}
          settings={settings}
          onCancel={() => setPanel(null)}
          onDone={(reference) => {
            setPanel(null);
            setNotice({ type: "success", text: `Booking ${reference} added.` });
            void run(false);
          }}
        />
      )}

      <div className="admin-booking-bar">
        <div className="admin-booking-tabs" role="tablist" aria-label="Booking views">
          {views.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={view === item.id}
              className={view === item.id ? "is-active" : ""}
              onClick={() => setView(item.id)}
            >
              {item.label}
              {item.id === "overdue" && counts.overdue > 0 ? ` (${counts.overdue})` : ""}
            </button>
          ))}
        </div>
        {view !== "reports" && (
          <div className="admin-booking-filters">
            <label className="admin-field admin-inquiry-filter">
              <span>Status</span>
              <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                <option value="Active">All except cancelled</option>
                <option value="All">All statuses</option>
                {bookingStatuses.map((status) => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </label>
            <label className="admin-field admin-inquiry-filter">
              <span>Service</span>
              <select value={serviceFilter} onChange={(event) => setServiceFilter(event.target.value)}>
                <option value="All">All services</option>
                {services.map((service) => (
                  <option key={service.slug} value={service.title}>{service.title}</option>
                ))}
              </select>
            </label>
          </div>
        )}
      </div>

      {notice.text && (
        <p className={notice.type === "error" ? "admin-error" : "admin-success"} role={notice.type === "error" ? "alert" : "status"}>
          {notice.text}
        </p>
      )}
      {loadError && <p className="admin-error" role="alert">{loadError}</p>}
      {workersError && <p className="admin-error" role="alert">{workersError}</p>}

      {loading ? (
        <p className="admin-empty-state" role="status">Loading bookings…</p>
      ) : view === "today" ? (
        dayView(today, `No bookings for today (${longDate(today)}).`)
      ) : view === "tomorrow" ? (
        <>
          <p className="admin-help">
            Send each customer a reminder and each worker their job details for {longDate(tomorrow)}.
          </p>
          {dayView(tomorrow, `No bookings for tomorrow (${longDate(tomorrow)}).`)}
        </>
      ) : view === "upcoming" ? (
        upcomingGroups.length ? (
          upcomingGroups.map((group) => (
            <section key={group.date} className="admin-booking-day">
              <h3>
                {group.date === today ? "Today · " : group.date === tomorrow ? "Tomorrow · " : ""}
                {longDate(group.date)}
                <span>{group.items.length} {group.items.length === 1 ? "booking" : "bookings"}</span>
              </h3>
              <div className="admin-inquiry-list">{group.items.map(card)}</div>
            </section>
          ))
        ) : (
          <p className="admin-empty-state">No upcoming bookings.</p>
        )
      ) : view === "overdue" ? (
        <>
          <p className="admin-help">
            Bookings whose date has passed but are still New or Confirmed. Mark each one Completed or Cancelled, or reschedule it.
          </p>
          {overdueGroups.length ? (
            overdueGroups.map((group) => (
              <section key={group.date} className="admin-booking-day">
                <h3>
                  {longDate(group.date)}
                  <span>{group.items.length} {group.items.length === 1 ? "booking" : "bookings"}</span>
                </h3>
                <div className="admin-inquiry-list">{group.items.map(card)}</div>
              </section>
            ))
          ) : (
            <p className="admin-empty-state">No overdue bookings.</p>
          )}
        </>
      ) : view === "week" ? (
        <>
          <div className="admin-booking-week-nav">
            <button type="button" className="admin-button admin-button-secondary" onClick={() => setWeekStart((d) => addDays(d, -7))}>
              Previous
            </button>
            <strong>
              {formatDate(weekDays[0], { day: "numeric", month: "short" })} – {formatDate(weekDays[6], { day: "numeric", month: "short", year: "numeric" })}
            </strong>
            <button type="button" className="admin-button admin-button-secondary" onClick={() => setWeekStart(today)}>
              This week
            </button>
            <button type="button" className="admin-button admin-button-secondary" onClick={() => setWeekStart((d) => addDays(d, 7))}>
              Next
            </button>
          </div>
          <div className="admin-booking-week">
            {weekDays.map((date) => {
              const items = dayList(date);
              const closed = !settings.working_days.includes(weekday(date)) || settings.closed_dates.includes(date);
              return (
                <div key={date} className={`admin-booking-col${date === today ? " is-today" : ""}${closed ? " is-closed" : ""}`}>
                  <h4>
                    <span>{formatDate(date, { weekday: "short" })}</span>
                    {formatDate(date, { day: "numeric", month: "short" })}
                  </h4>
                  {closed && <p className="admin-booking-closed-note">Closed</p>}
                  {items.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      className={`admin-booking-mini is-${b.status.toLowerCase()}${selectedId === b.id ? " is-selected" : ""}`}
                      onClick={() => setSelectedId(b.id)}
                    >
                      <strong>{slotLabel(b.time_slot)}</strong>
                      <span>{b.service_required}</span>
                      <span>{b.full_name}</span>
                      <span className="admin-booking-mini-worker">
                        {workers.find((w) => w.id === b.worker_id)?.full_name ?? "No worker"}
                      </span>
                    </button>
                  ))}
                </div>
              );
            })}
          </div>
          {selected ? (
            <div className="admin-inquiry-list admin-booking-selected">{card(selected)}</div>
          ) : (
            <p className="admin-help">Click a booking in the calendar to see its details.</p>
          )}
        </>
      ) : view === "reports" ? (
        <Reports bookings={bookings} workers={workers} />
      ) : filtered.length ? (
        <div className="admin-inquiry-list">{[...filtered].sort(byTime).reverse().map(card)}</div>
      ) : (
        <p className="admin-empty-state">No bookings match these filters.</p>
      )}
    </div>
  );
}
