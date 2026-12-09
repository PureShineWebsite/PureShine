"use client";

import { useEffect, useState } from "react";
import {
  defaultBookingSettings,
  formatDate,
  riyadhNow,
  slotLabel,
  slotStartMinutes,
  weekdayNames,
} from "@/lib/booking";

// Admin: booking ke rules (kaam ke din, chhutti, ek slot mein kitni bookings)

function migrationError(error, label) {
  if (error?.code === "42703" || error?.code === "PGRST204" || error?.code === "42P01" || error?.code === "PGRST205") {
    return new Error("Apply the SQL files in supabase/migrations (up to 010_pricing.sql), then refresh.");
  }
  return new Error(`${label}: ${error?.message ?? "Unknown error"}`);
}

// Ek category (cleaning / maintenance) ke time slots: hatao ya naya jodo.
// Slot "HH:MM-HH:MM" format mein save hota hai (database bhi yahi format check karta hai).
function SlotEditor({ label, help, slots, onChange }) {
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [error, setError] = useState("");

  const add = () => {
    setError("");
    if (!start || !end) return setError("Choose a start and end time.");
    if (end <= start) return setError("End time must be after the start time.");
    const slot = `${start}-${end}`;
    if (slots.includes(slot)) return setError("This slot already exists.");
    const clash = slots.find((s) => {
      const [a, b] = s.split("-");
      return start < b && a < end;
    });
    if (clash) return setError(`This overlaps ${slotLabel(clash)}. Remove that slot first or pick another time.`);
    onChange([...slots, slot].sort((x, y) => slotStartMinutes(x) - slotStartMinutes(y)));
    setStart("");
    setEnd("");
  };

  return (
    <div className="admin-booking-slot-editor">
      <span className="admin-booking-label">{label}</span>
      <p className="admin-help">{help}</p>
      {slots.length ? (
        <ul className="admin-booking-chips">
          {slots.map((slot) => (
            <li key={slot}>
              {slotLabel(slot)}
              <button
                type="button"
                aria-label={`Remove ${slotLabel(slot)}`}
                disabled={slots.length === 1}
                title={slots.length === 1 ? "Keep at least one slot" : undefined}
                onClick={() => onChange(slots.filter((item) => item !== slot))}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="admin-error">Add at least one slot.</p>
      )}
      <div className="admin-booking-closed-add admin-booking-slot-add">
        <label>
          <span>From</span>
          <input type="time" step={900} value={start} onChange={(event) => setStart(event.target.value)} />
        </label>
        <label>
          <span>To</span>
          <input type="time" step={900} value={end} onChange={(event) => setEnd(event.target.value)} />
        </label>
        <button type="button" className="admin-button admin-button-secondary" onClick={add}>
          Add slot
        </button>
      </div>
      {error && (
        <p className="admin-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export default function AdminBookingSettings({ supabase, settings, onSaved }) {
  const [draft, setDraft] = useState(settings);
  const [newClosedDate, setNewClosedDate] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState({ type: "", text: "" });

  useEffect(() => setDraft(settings), [settings]);

  const toggleDay = (day) =>
    setDraft((d) => ({
      ...d,
      working_days: d.working_days.includes(day)
        ? d.working_days.filter((item) => item !== day)
        : [...d.working_days, day].sort(),
    }));

  const addClosedDate = () => {
    if (!newClosedDate || draft.closed_dates.includes(newClosedDate)) return;
    setDraft((d) => ({ ...d, closed_dates: [...d.closed_dates, newClosedDate].sort() }));
    setNewClosedDate("");
  };

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setNotice({ type: "", text: "" });
    try {
      const today = riyadhNow().date;
      const values = {
        working_days: draft.working_days,
        // Beeti hui band dates apne aap hat jati hain
        closed_dates: draft.closed_dates.filter((date) => date >= today),
        default_capacity: Number(draft.default_capacity),
        booking_window_days: Number(draft.booking_window_days),
        cleaning_slots: draft.cleaning_slots,
        maintenance_slots: draft.maintenance_slots,
        vat_percent: Number(draft.vat_percent),
        updated_at: new Date().toISOString(),
      };
      const { data, error } = await supabase
        .from("booking_settings")
        .update(values)
        .eq("id", 1)
        .select("*")
        .maybeSingle();
      if (error) throw migrationError(error, "Could not save booking settings");
      if (!data) throw new Error("Could not save booking settings. Run supabase/migrations/006_bookings.sql.");
      onSaved({ ...defaultBookingSettings, ...data });
      setNotice({ type: "success", text: "Booking settings saved." });
    } catch (saveError) {
      setNotice({ type: "error", text: saveError.message });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="admin-section admin-booking-settings" onSubmit={save}>
      <h2>Booking settings</h2>
      <p className="admin-help">These rules apply to the booking form on the website. Times are in Saudi time.</p>

      <fieldset className="admin-booking-days">
        <legend>Working days</legend>
        {weekdayNames.map((name, day) => (
          <label key={name} className="admin-booking-check">
            <input type="checkbox" checked={draft.working_days.includes(day)} onChange={() => toggleDay(day)} />
            <span>{name}</span>
          </label>
        ))}
      </fieldset>

      <div className="admin-field-grid">
        <label className="admin-field">
          <span>Bookings per time slot (default)</span>
          <input
            type="number"
            min={1}
            max={50}
            required
            value={draft.default_capacity}
            onChange={(event) => setDraft((d) => ({ ...d, default_capacity: event.target.value }))}
          />
        </label>
        <label className="admin-field">
          <span>Customers can book up to (days ahead)</span>
          <input
            type="number"
            min={1}
            max={90}
            required
            value={draft.booking_window_days}
            onChange={(event) => setDraft((d) => ({ ...d, booking_window_days: event.target.value }))}
          />
        </label>
      </div>
      <p className="admin-help">Each service can have its own limit in Services → “Bookings per time slot”.</p>

      <label className="admin-field">
        <span>VAT (%)</span>
        <input
          type="number"
          min={0}
          max={50}
          step="0.01"
          required
          value={draft.vat_percent ?? 15}
          onChange={(event) => setDraft((d) => ({ ...d, vat_percent: event.target.value }))}
        />
      </label>
      <p className="admin-help">
        Service prices already include VAT. This is used to show the VAT part of the total to customers and on bookings.
        Set packages and prices in Services.
      </p>

      <div className="admin-booking-closed">
        <span className="admin-booking-label">Closed dates (holidays)</span>
        <div className="admin-booking-closed-add">
          <input
            type="date"
            min={riyadhNow().date}
            value={newClosedDate}
            onChange={(event) => setNewClosedDate(event.target.value)}
            aria-label="Closed date"
          />
          <button type="button" className="admin-button admin-button-secondary" onClick={addClosedDate}>
            Add date
          </button>
        </div>
        {draft.closed_dates.length ? (
          <ul className="admin-booking-chips">
            {draft.closed_dates.map((date) => (
              <li key={date}>
                {formatDate(date, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}
                <button
                  type="button"
                  aria-label={`Remove ${date}`}
                  onClick={() => setDraft((d) => ({ ...d, closed_dates: d.closed_dates.filter((item) => item !== date) }))}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="admin-help">No closed dates.</p>
        )}
      </div>

      <div className="admin-booking-slots">
        <SlotEditor
          label="Cleaning slots"
          help="Residential, Office, Deep Cleaning and Commercial."
          slots={draft.cleaning_slots}
          onChange={(cleaning_slots) => setDraft((d) => ({ ...d, cleaning_slots }))}
        />
        <SlotEditor
          label="Maintenance slots"
          help="Laundry, Electrician, Plumber, Carpenter, Painter and AC Technician."
          slots={draft.maintenance_slots}
          onChange={(maintenance_slots) => setDraft((d) => ({ ...d, maintenance_slots }))}
        />
        <p className="admin-help">
          Changing slots only affects new bookings. Existing bookings keep their time. Click “Save settings” to apply.
        </p>
      </div>

      {notice.text && (
        <p className={notice.type === "error" ? "admin-error" : "admin-success"} role={notice.type === "error" ? "alert" : "status"}>
          {notice.text}
        </p>
      )}
      <div>
        <button type="submit" className="admin-button admin-button-primary" disabled={saving || !draft.working_days.length || !draft.cleaning_slots.length || !draft.maintenance_slots.length}>
          {saving ? "Saving…" : "Save settings"}
        </button>
      </div>
    </form>
  );
}
