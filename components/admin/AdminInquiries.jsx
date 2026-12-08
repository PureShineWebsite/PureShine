"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { whatsappNumber } from "@/lib/booking";
import { site } from "@/lib/site";
import { uniqueChannel } from "@/lib/supabase/browser";

// Admin ka Inquiries section: contact page se aaye sawal (bookings nahi).
// Status: New -> Replied -> Closed. WhatsApp / email se jawab, live updates ke saath.

const statuses = ["New", "Replied", "Closed"];

function loadError(error) {
  if (["42P01", "PGRST205", "42703", "PGRST204"].includes(error?.code)) {
    return "Apply the inquiries migration (008_inquiries.sql) in supabase/migrations, then refresh.";
  }
  return `Could not load inquiries: ${error?.message ?? "Unknown error"}`;
}

const firstName = (name) => String(name ?? "").trim().split(/\s+/)[0];
const replyText = (q) => `Hello ${firstName(q.full_name)}, thank you for contacting ${site.brand}. About your question:\n`;
const waLink = (q) => `https://wa.me/${whatsappNumber(q.phone_number)}?text=${encodeURIComponent(replyText(q))}`;
const mailLink = (q) =>
  `mailto:${q.email}?subject=${encodeURIComponent(`Re: ${q.topic} | ${site.brand}`)}&body=${encodeURIComponent(
    `${replyText(q)}\n\n\n---\nYour message:\n${q.message}`
  )}`;

function InquiryCard({ inquiry: q, saving, onStatus, onDelete }) {
  return (
    <article className="admin-inquiry-item" id={`inquiry-${q.id}`}>
      <div className="admin-inquiry-header">
        <div className="admin-inquiry-heading">
          <p className="admin-booking-when">
            <strong>{q.topic}</strong>
            <span>{new Date(q.created_at).toLocaleString()}</span>
          </p>
          <h3>{q.full_name}</h3>
          <span className={`admin-booking-badge is-${q.status.toLowerCase()}`}>{q.status}</span>
        </div>
        <div className="admin-inquiry-actions">
          <label className="admin-inquiry-status">
            <span>Status</span>
            <select
              aria-label={`Status for ${q.full_name}`}
              value={q.status}
              onChange={(event) => onStatus(q, event.target.value)}
              disabled={saving}
            >
              {statuses.map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="admin-booking-buttons">
        <a className="admin-button admin-booking-whatsapp" href={waLink(q)} target="_blank" rel="noopener noreferrer">
          Reply on WhatsApp
        </a>
        {q.email && (
          <a className="admin-button admin-button-secondary" href={mailLink(q)}>
            Reply by email
          </a>
        )}
        {q.status === "New" && (
          <button type="button" className="admin-button admin-button-secondary" onClick={() => onStatus(q, "Replied")} disabled={saving}>
            Mark as replied
          </button>
        )}
        <button
          type="button"
          className="admin-button admin-button-danger"
          onClick={() => onDelete(q)}
          disabled={saving}
          aria-label={`Delete inquiry from ${q.full_name}`}
        >
          Delete
        </button>
      </div>

      <div className="admin-inquiry-facts">
        <p>
          <span>Phone number</span>
          <a href={`tel:${encodeURIComponent(q.phone_number)}`}>{q.phone_number}</a>
        </p>
        <p>
          <span>Email</span>
          {q.email ? <a href={`mailto:${q.email}`}>{q.email}</a> : <strong>Not provided</strong>}
        </p>
        <p>
          <span>Topic</span>
          <strong>{q.topic}</strong>
        </p>
      </div>
      <div className="admin-inquiry-details">
        <h4>Message</h4>
        <p>{q.message}</p>
      </div>
    </article>
  );
}

export default function AdminInquiries({ supabase, initialStatus }) {
  const [inquiries, setInquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [realtime, setRealtime] = useState("connecting");
  const [statusFilter, setStatusFilter] = useState(initialStatus ?? "Open");
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState({ type: "", text: "" });

  const load = useCallback(
    async (showLoading) => {
      if (showLoading) setLoading(true);
      const { data, error: queryError } = await supabase
        .from("inquiries")
        .select("*")
        .order("created_at", { ascending: false });
      if (queryError) setError(loadError(queryError));
      else {
        setInquiries(data ?? []);
        setError("");
      }
      setLoading(false);
    },
    [supabase]
  );

  useEffect(() => {
    if (!supabase) return undefined;
    let active = true;
    void load(true);
    const channel = uniqueChannel(supabase, "admin-inquiries")
      .on("postgres_changes", { event: "*", schema: "public", table: "inquiries" }, () => active && void load(false))
      .subscribe((status) => {
        if (!active) return;
        if (status === "SUBSCRIBED") setRealtime("connected");
        else if (["CHANNEL_ERROR", "TIMED_OUT", "CLOSED"].includes(status)) setRealtime("error");
      });
    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [supabase, load]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return inquiries.filter(
      (q) =>
        (statusFilter === "All" || (statusFilter === "Open" ? q.status !== "Closed" : q.status === statusFilter)) &&
        (!term ||
          [q.full_name, q.phone_number, q.email, q.topic, q.message].some((v) => String(v ?? "").toLowerCase().includes(term)))
    );
  }, [inquiries, statusFilter, search]);

  const count = (status) => inquiries.filter((q) => q.status === status).length;

  async function withSaving(action, successText) {
    if (saving) return;
    setSaving(true);
    setNotice({ type: "", text: "" });
    try {
      await action();
      setNotice({ type: "success", text: successText });
    } catch (actionError) {
      console.error("Inquiry action failed:", actionError);
      setNotice({ type: "error", text: actionError.message });
    } finally {
      setSaving(false);
    }
  }

  const updateStatus = (inquiry, status) =>
    inquiry.status !== status &&
    void withSaving(async () => {
      const { data, error: updateError } = await supabase
        .from("inquiries")
        .update({ status })
        .eq("id", inquiry.id)
        .select("*")
        .maybeSingle();
      if (updateError) throw new Error(`Could not update inquiry: ${updateError.message}`);
      if (!data) throw new Error("Could not update inquiry: it no longer exists.");
      setInquiries((current) => current.map((q) => (q.id === inquiry.id ? data : q)));
    }, `Inquiry from ${inquiry.full_name} marked ${status}.`);

  const deleteInquiry = (inquiry) => {
    if (!window.confirm(`Delete the message from ${inquiry.full_name}? This cannot be undone. Tip: use "Closed" to keep a record.`)) return;
    void withSaving(async () => {
      const { data, error: deleteError } = await supabase.from("inquiries").delete().eq("id", inquiry.id).select("id").maybeSingle();
      if (deleteError) throw new Error(`Could not delete inquiry: ${deleteError.message}`);
      if (!data) throw new Error("Could not delete inquiry: it no longer exists.");
      setInquiries((current) => current.filter((q) => q.id !== inquiry.id));
    }, "Inquiry deleted.");
  };

  return (
    <div className="admin-editor admin-inquiry-editor">
      <div className="admin-inquiry-toolbar">
        <div className="admin-inquiry-toolbar-copy">
          <h2>Inquiries</h2>
          <p>Questions sent from the Contact page. New messages appear automatically. Bookings are in the Bookings section.</p>
        </div>
        <div className="admin-inquiry-controls">
          <span
            className={`admin-inquiry-live${realtime === "connected" ? " is-connected" : ""}${realtime === "error" ? " is-error" : ""}`}
            role="status"
          >
            <span className="admin-inquiry-live-dot" aria-hidden="true" />
            {realtime === "connected" ? "Live updates on" : realtime === "error" ? "Live updates unavailable" : "Connecting…"}
          </span>
        </div>
      </div>

      <ul className="admin-booking-summary">
        <li className={count("New") ? "is-attention" : ""}><strong>{count("New")}</strong><span>New (not replied)</span></li>
        <li><strong>{count("Replied")}</strong><span>Replied</span></li>
        <li><strong>{count("Closed")}</strong><span>Closed</span></li>
        <li><strong>{inquiries.length}</strong><span>Total</span></li>
      </ul>

      <div className="admin-booking-bar">
        <div className="admin-booking-filters">
          <label className="admin-field admin-inquiry-filter">
            <span>Status</span>
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              <option value="Open">All except closed</option>
              <option value="All">All statuses</option>
              {statuses.map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </label>
          <label className="admin-field admin-inquiry-filter">
            <span>Search</span>
            <input
              type="search"
              placeholder="Name, phone, email or text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
        </div>
      </div>

      {notice.text && (
        <p className={notice.type === "error" ? "admin-error" : "admin-success"} role={notice.type === "error" ? "alert" : "status"}>
          {notice.text}
        </p>
      )}
      {error && <p className="admin-error" role="alert">{error}</p>}

      {loading ? (
        <p className="admin-empty-state" role="status">Loading inquiries…</p>
      ) : filtered.length ? (
        <div className="admin-inquiry-list">
          {filtered.map((q) => (
            <InquiryCard key={q.id} inquiry={q} saving={saving} onStatus={updateStatus} onDelete={deleteInquiry} />
          ))}
        </div>
      ) : (
        <p className="admin-empty-state">{inquiries.length ? "No inquiries match these filters." : "No inquiries yet."}</p>
      )}
    </div>
  );
}
