"use client";

import { useEffect, useState } from "react";
import { serviceCategory, serviceGroups } from "@/lib/site";
import useAdminWorkers from "./useAdminWorkers";

// Admin: workers ki list. Har worker kaunsi services karta hai, woman ya man, active ya nahi.
// Bookings section mein inhi mein se worker assign hota hai.

const emptyWorker = { full_name: "", phone_number: "", gender: "Man", service_slugs: [], active: true, notes: "" };

function WorkerForm({ initial, services, saving, onSave, onCancel }) {
  const [draft, setDraft] = useState(initial);
  useEffect(() => setDraft(initial), [initial]);

  const toggleService = (slug) =>
    setDraft((d) => ({
      ...d,
      service_slugs: d.service_slugs.includes(slug) ? d.service_slugs.filter((s) => s !== slug) : [...d.service_slugs, slug],
    }));

  return (
    <form
      className="admin-section admin-worker-form"
      onSubmit={(event) => {
        event.preventDefault();
        onSave(draft);
      }}
    >
      <h2>{initial.id ? "Edit worker" : "Add worker"}</h2>
      <div className="admin-field-grid">
        <label className="admin-field">
          <span>Full name</span>
          <input
            required
            maxLength={80}
            value={draft.full_name}
            onChange={(event) => setDraft((d) => ({ ...d, full_name: event.target.value }))}
          />
        </label>
        <label className="admin-field">
          <span>Phone (WhatsApp)</span>
          <input
            type="tel"
            maxLength={20}
            placeholder="05X XXX XXXX"
            value={draft.phone_number}
            onChange={(event) => setDraft((d) => ({ ...d, phone_number: event.target.value }))}
          />
        </label>
      </div>
      <div className="admin-field-grid">
        <label className="admin-field">
          <span>Gender</span>
          <select value={draft.gender} onChange={(event) => setDraft((d) => ({ ...d, gender: event.target.value }))}>
            <option value="Man">Man</option>
            <option value="Woman">Woman</option>
          </select>
        </label>
        <label className="admin-booking-check admin-worker-active">
          <input
            type="checkbox"
            checked={draft.active}
            onChange={(event) => setDraft((d) => ({ ...d, active: event.target.checked }))}
          />
          <span>Active (can be assigned to bookings)</span>
        </label>
      </div>

      {serviceGroups.map((group) => {
        const items = services.filter((s) => serviceCategory(s) === group.key);
        if (!items.length) return null;
        return (
          <fieldset key={group.key} className="admin-booking-days">
            <legend>{group.label} this worker can do</legend>
            {items.map((service) => (
              <label key={service.slug} className="admin-booking-check">
                <input
                  type="checkbox"
                  checked={draft.service_slugs.includes(service.slug)}
                  onChange={() => toggleService(service.slug)}
                />
                <span>{service.title}</span>
              </label>
            ))}
          </fieldset>
        );
      })}

      <label className="admin-field">
        <span>Notes (only for admins)</span>
        <textarea
          rows={2}
          maxLength={300}
          value={draft.notes}
          onChange={(event) => setDraft((d) => ({ ...d, notes: event.target.value }))}
        />
      </label>

      <div className="admin-worker-form-actions">
        <button type="submit" className="admin-button admin-button-primary" disabled={saving}>
          {saving ? "Saving…" : initial.id ? "Save worker" : "Add worker"}
        </button>
        <button type="button" className="admin-button admin-button-secondary" onClick={onCancel} disabled={saving}>
          Cancel
        </button>
      </div>
    </form>
  );
}

export default function AdminWorkers({ supabase, services = [], startNew = false }) {
  const { workers, error: loadError, reload: onChange } = useAdminWorkers(supabase);
  const [editing, setEditing] = useState(startNew ? emptyWorker : null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState({ type: "", text: "" });
  const titleOf = (slug) => services.find((s) => s.slug === slug)?.title ?? slug;

  async function save(draft) {
    setSaving(true);
    setNotice({ type: "", text: "" });
    try {
      const values = {
        full_name: draft.full_name.trim(),
        phone_number: draft.phone_number.trim(),
        gender: draft.gender,
        service_slugs: draft.service_slugs,
        active: draft.active,
        notes: draft.notes.trim(),
      };
      const query = draft.id
        ? supabase.from("workers").update(values).eq("id", draft.id)
        : supabase.from("workers").insert(values);
      const { error } = await query.select("id").single();
      if (error) throw new Error(`Could not save worker: ${error.message}`);
      setEditing(null);
      await onChange();
      setNotice({ type: "success", text: draft.id ? "Worker updated." : "Worker added." });
    } catch (saveError) {
      setNotice({ type: "error", text: saveError.message });
    } finally {
      setSaving(false);
    }
  }

  async function remove(worker) {
    if (!window.confirm(`Delete ${worker.full_name}? Their bookings stay, but without a worker. Tip: untick "Active" instead to keep history.`)) return;
    setSaving(true);
    setNotice({ type: "", text: "" });
    try {
      const { error } = await supabase.from("workers").delete().eq("id", worker.id);
      if (error) throw new Error(`Could not delete worker: ${error.message}`);
      await onChange();
      setNotice({ type: "success", text: "Worker deleted." });
    } catch (deleteError) {
      setNotice({ type: "error", text: deleteError.message });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="admin-editor admin-inquiry-editor">
      <div className="admin-inquiry-toolbar">
        <div className="admin-inquiry-toolbar-copy">
          <h2>Workers</h2>
          <p>Your cleaners and technicians. Assign them to bookings from the Bookings section.</p>
        </div>
        <div className="admin-inquiry-controls">
          <button type="button" className="admin-button admin-button-primary" onClick={() => setEditing(emptyWorker)}>
            Add worker
          </button>
        </div>
      </div>

      {notice.text && (
        <p className={notice.type === "error" ? "admin-error" : "admin-success"} role={notice.type === "error" ? "alert" : "status"}>
          {notice.text}
        </p>
      )}

      {loadError && <p className="admin-error" role="alert">{loadError}</p>}

      {editing && (
        <WorkerForm initial={editing} services={services} saving={saving} onSave={save} onCancel={() => setEditing(null)} />
      )}

      {workers.length ? (
        <div className="admin-inquiry-list">
          {workers.map((worker) => (
            <article key={worker.id} className={`admin-inquiry-item admin-worker-item${worker.active ? "" : " is-inactive"}`}>
              <div className="admin-inquiry-header">
                <div className="admin-inquiry-heading">
                  <h3>
                    {worker.full_name}
                    <span className="admin-booking-ref">{worker.gender}</span>
                    {!worker.active && <span className="admin-booking-badge is-cancelled">Inactive</span>}
                  </h3>
                  {worker.phone_number && (
                    <a className="admin-worker-phone" href={`tel:${worker.phone_number.replace(/\s/g, "")}`}>
                      {worker.phone_number}
                    </a>
                  )}
                </div>
                <div className="admin-inquiry-actions">
                  <button type="button" className="admin-button admin-button-secondary" onClick={() => setEditing(worker)} disabled={saving}>
                    Edit
                  </button>
                  <button type="button" className="admin-button admin-button-danger" onClick={() => void remove(worker)} disabled={saving}>
                    Delete
                  </button>
                </div>
              </div>
              <ul className="admin-booking-chips">
                {worker.service_slugs.length ? (
                  worker.service_slugs.map((slug) => <li key={slug}>{titleOf(slug)}</li>)
                ) : (
                  <li>No services selected</li>
                )}
              </ul>
              {worker.notes && <p className="admin-help">{worker.notes}</p>}
            </article>
          ))}
        </div>
      ) : (
        !editing && <p className="admin-empty-state">No workers yet. Add your cleaners and technicians to assign them to bookings.</p>
      )}
    </div>
  );
}
