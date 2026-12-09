"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { formatDate, slotLabel, whatsappNumber } from "@/lib/booking";
import { site } from "@/lib/site";

// Admin ka Customers section: website par account banane wale customers (009_customers.sql).
// Sirf dekhna (password kabhi nahi aata: admin ko password_hash column ka access hi nahi).
// Har customer ki bookings contact_inquiries.customer_id se judti hain.

const customerColumns = "id, full_name, email, phone_number, address, city_area, postal_code, created_at, updated_at";

function loadError(error) {
  if (["42P01", "PGRST205", "42703", "PGRST204", "PGRST200"].includes(error?.code)) {
    return "Apply the customers migration (009_customers.sql) in supabase/migrations, then refresh.";
  }
  return `Could not load customers: ${error?.message ?? "Unknown error"}`;
}

const firstName = (name) => String(name ?? "").trim().split(/\s+/)[0];
const waLink = (c) =>
  `https://wa.me/${whatsappNumber(c.phone_number)}?text=${encodeURIComponent(`Hello ${firstName(c.full_name)}, this is ${site.brand}.`)}`;
const joined = (iso) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

function CustomerCard({ customer: c, bookings }) {
  const active = bookings.filter((b) => b.status === "New" || b.status === "Confirmed").length;
  const latest = bookings[0];

  return (
    <article className="admin-inquiry-item" id={`customer-${c.id}`}>
      <div className="admin-inquiry-header">
        <div className="admin-inquiry-heading">
          <p className="admin-booking-when">
            <strong>{bookings.length ? `${bookings.length} booking${bookings.length === 1 ? "" : "s"}` : "No bookings yet"}</strong>
            <span>Joined {joined(c.created_at)}</span>
          </p>
          <h3>{c.full_name}</h3>
          {active > 0 && <span className="admin-booking-badge is-new">{active} upcoming / open</span>}
        </div>
      </div>

      <div className="admin-booking-buttons">
        <a className="admin-button admin-booking-whatsapp" href={waLink(c)} target="_blank" rel="noopener noreferrer">
          WhatsApp
        </a>
        <a className="admin-button admin-button-secondary" href={`tel:${encodeURIComponent(c.phone_number)}`}>
          Call
        </a>
        <a className="admin-button admin-button-secondary" href={`mailto:${c.email}`}>
          Email
        </a>
      </div>

      <div className="admin-inquiry-facts">
        <p>
          <span>Email</span>
          <a href={`mailto:${c.email}`}>{c.email}</a>
        </p>
        <p>
          <span>Phone number</span>
          <a href={`tel:${encodeURIComponent(c.phone_number)}`}>{c.phone_number}</a>
        </p>
        <p>
          <span>Saved address</span>
          <strong>{[c.address, c.city_area, c.postal_code].filter(Boolean).join(", ") || "Not saved yet"}</strong>
        </p>
        <p>
          <span>Latest booking</span>
          <strong>
            {latest ? `${latest.reference} · ${formatDate(latest.booking_date, { day: "numeric", month: "short", year: "numeric" })}` : "None"}
          </strong>
        </p>
      </div>

      {bookings.length > 0 && (
        <details className="admin-inquiry-details admin-customer-bookings">
          <summary>Show bookings ({bookings.length})</summary>
          <ul>
            {bookings.map((b) => (
              <li key={b.reference}>
                <strong>{b.reference}</strong>
                <span>{b.service_required}</span>
                <span>
                  {formatDate(b.booking_date, { weekday: "short", day: "numeric", month: "short", year: "numeric" })} ·{" "}
                  {slotLabel(b.time_slot)}
                </span>
                <span className={`admin-booking-badge is-${String(b.status).toLowerCase()}`}>{b.status}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </article>
  );
}

export default function AdminCustomers({ supabase }) {
  const [customers, setCustomers] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("newest");

  const load = useCallback(async () => {
    const [customerResult, bookingResult] = await Promise.all([
      supabase.from("customers").select(customerColumns).order("created_at", { ascending: false }),
      supabase
        .from("contact_inquiries")
        .select("customer_id, reference, service_required, booking_date, time_slot, status, created_at")
        .not("customer_id", "is", null)
        .order("created_at", { ascending: false }),
    ]);
    const failed = customerResult.error ?? bookingResult.error;
    if (failed) setError(loadError(failed));
    else {
      setCustomers(customerResult.data ?? []);
      setBookings(bookingResult.data ?? []);
      setError("");
    }
  }, [supabase]);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    void load().finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [supabase, load]);

  const refresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  // customer_id -> uski bookings (nayi pehle)
  const bookingsByCustomer = useMemo(() => {
    const map = new Map();
    for (const b of bookings) {
      if (!map.has(b.customer_id)) map.set(b.customer_id, []);
      map.get(b.customer_id).push(b);
    }
    return map;
  }, [bookings]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    const digits = term.replace(/\D/g, "");
    const list = customers.filter(
      (c) =>
        !term ||
        [c.full_name, c.email, c.address, c.city_area].some((v) => String(v ?? "").toLowerCase().includes(term)) ||
        (digits.length >= 3 && c.phone_number.replace(/\D/g, "").includes(digits))
    );
    const count = (c) => bookingsByCustomer.get(c.id)?.length ?? 0;
    if (sort === "bookings") return [...list].sort((a, b) => count(b) - count(a));
    if (sort === "name") return [...list].sort((a, b) => a.full_name.localeCompare(b.full_name));
    if (sort === "oldest") return [...list].reverse();
    return list;
  }, [customers, search, sort, bookingsByCustomer]);

  const monthAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
  const newThisMonth = customers.filter((c) => new Date(c.created_at).getTime() >= monthAgo).length;
  const withBookings = customers.filter((c) => bookingsByCustomer.has(c.id)).length;

  return (
    <div className="admin-editor admin-inquiry-editor">
      <div className="admin-inquiry-toolbar">
        <div className="admin-inquiry-toolbar-copy">
          <h2>Customers</h2>
          <p>People who created an account on the website. Only signed-in customers can book.</p>
        </div>
        <div className="admin-inquiry-controls">
          <button type="button" className="admin-button admin-button-secondary" onClick={refresh} disabled={refreshing || loading}>
            {refreshing ? "Refreshing…" : "Refresh"}
          </button>
        </div>
      </div>

      <ul className="admin-booking-summary">
        <li><strong>{customers.length}</strong><span>Total customers</span></li>
        <li className={newThisMonth ? "is-attention" : ""}><strong>{newThisMonth}</strong><span>Joined in last 30 days</span></li>
        <li><strong>{withBookings}</strong><span>Have booked</span></li>
        <li><strong>{bookings.length}</strong><span>Bookings by customers</span></li>
      </ul>

      <div className="admin-booking-bar">
        <div className="admin-booking-filters">
          <label className="admin-field admin-inquiry-filter">
            <span>Search</span>
            <input
              type="search"
              placeholder="Name, email, phone or city"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
          <label className="admin-field admin-inquiry-filter">
            <span>Sort by</span>
            <select value={sort} onChange={(event) => setSort(event.target.value)}>
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="bookings">Most bookings</option>
              <option value="name">Name (A–Z)</option>
            </select>
          </label>
        </div>
      </div>

      {error && <p className="admin-error" role="alert">{error}</p>}

      {loading ? (
        <p className="admin-empty-state" role="status">Loading customers…</p>
      ) : filtered.length ? (
        <div className="admin-inquiry-list">
          {filtered.map((c) => (
            <CustomerCard key={c.id} customer={c} bookings={bookingsByCustomer.get(c.id) ?? []} />
          ))}
        </div>
      ) : (
        !error && <p className="admin-empty-state">{customers.length ? "No customers match this search." : "No customer accounts yet."}</p>
      )}
    </div>
  );
}
