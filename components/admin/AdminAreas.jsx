"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { whatsappNumber } from "@/lib/booking";
import { site } from "@/lib/site";

// Admin: service areas (Saudi postal code, 5 digit). Website par sirf chalu areas mein booking hoti hai.
// Requests tab: band areas se "Notify me" wale customers, aur kis band code ko kitne logon ne dhoonda.
// Tables: service_areas, area_requests, area_lookups (supabase/migrations/012_service_areas.sql)

const codePattern = /^[0-9]{5}$/;
const emptyDraft = { postal_code: "", city: "", district: "" };

function migrationError(error, label) {
  if (["42P01", "PGRST205", "42703", "PGRST204"].includes(error?.code)) {
    return new Error("Apply supabase/migrations/012_service_areas.sql, then refresh.");
  }
  return new Error(`${label}: ${error?.message ?? "Unknown error"}`);
}

// "35514, Al Jubail, Al Merqab" har line mein -> rows (galat lines alag)
function parseBulk(text) {
  const rows = [];
  const bad = [];
  text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .forEach((line) => {
      const [code = "", city = "", district = ""] = line.split(/[,\t;]/).map((part) => part.trim());
      if (codePattern.test(code) && city) rows.push({ postal_code: code, city: city.slice(0, 60), district: district.slice(0, 80) });
      else bad.push(line);
    });
  return { rows, bad };
}

function AreaForm({ draft, setDraft, saving, onSubmit, onCancel, submitLabel }) {
  return (
    <form
      className="admin-areas-form"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <label className="admin-field">
        <span>Postal code</span>
        <input
          required
          inputMode="numeric"
          pattern="[0-9]{5}"
          maxLength={5}
          placeholder="35514"
          value={draft.postal_code}
          onChange={(event) => setDraft((d) => ({ ...d, postal_code: event.target.value.replace(/\D/g, "").slice(0, 5) }))}
        />
      </label>
      <label className="admin-field">
        <span>City</span>
        <input required maxLength={60} placeholder="Al Jubail" value={draft.city} onChange={(event) => setDraft((d) => ({ ...d, city: event.target.value }))} />
      </label>
      <label className="admin-field">
        <span>District (optional)</span>
        <input maxLength={80} placeholder="Al Merqab" value={draft.district} onChange={(event) => setDraft((d) => ({ ...d, district: event.target.value }))} />
      </label>
      <div className="admin-areas-form-actions">
        <button type="submit" className="admin-button admin-button-primary" disabled={saving}>
          {submitLabel}
        </button>
        {onCancel && (
          <button type="button" className="admin-button admin-button-secondary" onClick={onCancel} disabled={saving}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

export default function AdminAreas({ supabase }) {
  const [tab, setTab] = useState("areas");
  const [areas, setAreas] = useState([]);
  const [requests, setRequests] = useState([]);
  const [lookups, setLookups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState({ type: "", text: "" });
  const [panel, setPanel] = useState(null); // "add" | "bulk" | null
  const [draft, setDraft] = useState(emptyDraft);
  const [bulk, setBulk] = useState("");
  const [editing, setEditing] = useState(null); // postal_code
  const [editDraft, setEditDraft] = useState(emptyDraft);
  const [search, setSearch] = useState("");
  const [topBar, setTopBar] = useState(null); // null = pata nahi (migration 013 nahi chali)

  const load = useCallback(async () => {
    const [areaResult, requestResult, lookupResult, settingsResult] = await Promise.all([
      supabase.from("service_areas").select("*").order("city").order("district").order("postal_code"),
      supabase.from("area_requests").select("*").order("created_at", { ascending: false }).limit(500),
      supabase.from("area_lookups").select("*").order("lookups", { ascending: false }).limit(200),
      supabase.from("booking_settings").select("show_top_bar").eq("id", 1).maybeSingle(),
    ]);
    if (areaResult.error) throw migrationError(areaResult.error, "Could not load areas");
    if (requestResult.error) throw migrationError(requestResult.error, "Could not load requests");
    if (lookupResult.error) throw migrationError(lookupResult.error, "Could not load searches");
    setAreas(areaResult.data ?? []);
    setRequests(requestResult.data ?? []);
    setLookups(lookupResult.data ?? []);
    setTopBar(settingsResult.error ? null : settingsResult.data?.show_top_bar ?? true);
  }, [supabase]);

  useEffect(() => {
    if (!supabase) return;
    load()
      .catch((error) => setNotice({ type: "error", text: error.message }))
      .finally(() => setLoading(false));
  }, [supabase, load]);

  async function run(action, successText) {
    if (saving) return false;
    setSaving(true);
    setNotice({ type: "", text: "" });
    try {
      await action();
      await load();
      if (successText) setNotice({ type: "success", text: successText });
      return true;
    } catch (error) {
      setNotice({ type: "error", text: error.message });
      return false;
    } finally {
      setSaving(false);
    }
  }

  const served = useMemo(() => new Set(areas.filter((a) => a.active).map((a) => a.postal_code)), [areas]);
  // Band areas ki maang: ginti + Notify me wale, jo abhi bhi registered/chalu nahi
  const demand = useMemo(() => {
    const byCode = new Map();
    lookups.forEach((l) => byCode.set(l.postal_code, { code: l.postal_code, lookups: l.lookups, requests: 0, last: l.last_lookup_at }));
    requests.forEach((r) => {
      const row = byCode.get(r.postal_code) ?? { code: r.postal_code, lookups: 0, requests: 0, last: r.created_at };
      row.requests += 1;
      if (r.created_at > row.last) row.last = r.created_at;
      byCode.set(r.postal_code, row);
    });
    return [...byCode.values()].sort((a, b) => b.requests * 5 + b.lookups - (a.requests * 5 + a.lookups));
  }, [lookups, requests]);

  const filtered = areas.filter((a) => {
    const q = search.trim().toLowerCase();
    return !q || a.postal_code.includes(q) || a.city.toLowerCase().includes(q) || a.district.toLowerCase().includes(q);
  });

  const addArea = () => {
    const values = { postal_code: draft.postal_code, city: draft.city.trim(), district: draft.district.trim() };
    if (!codePattern.test(values.postal_code)) return setNotice({ type: "error", text: "Postal code must be 5 digits." });
    if (!values.city) return setNotice({ type: "error", text: "Add the city name." });
    if (areas.some((a) => a.postal_code === values.postal_code)) {
      return setNotice({ type: "error", text: `${values.postal_code} is already in the list. Edit it below.` });
    }
    void run(async () => {
      const { error } = await supabase.from("service_areas").insert(values);
      if (error) throw migrationError(error, "Could not add area");
      setDraft(emptyDraft);
      setPanel(null);
    }, `${values.postal_code} added. Customers there can book now.`);
  };

  const addBulk = () => {
    const { rows, bad } = parseBulk(bulk);
    if (!rows.length) return setNotice({ type: "error", text: "No valid lines. Use: postal code, city, district" });
    void run(async () => {
      const { error } = await supabase.from("service_areas").upsert(rows, { onConflict: "postal_code" });
      if (error) throw migrationError(error, "Could not add areas");
      setBulk(bad.join("\n"));
      if (!bad.length) setPanel(null);
    }, `${rows.length} ${rows.length === 1 ? "area" : "areas"} saved.${bad.length ? ` ${bad.length} lines were skipped (left in the box).` : ""}`);
  };

  const toggle = (area) =>
    void run(async () => {
      const { error } = await supabase
        .from("service_areas")
        .update({ active: !area.active, updated_at: new Date().toISOString() })
        .eq("postal_code", area.postal_code);
      if (error) throw migrationError(error, "Could not update area");
    }, area.active ? `${area.postal_code} paused. New bookings there are stopped.` : `${area.postal_code} is active again.`);

  const saveEdit = (area) => {
    if (!editDraft.city.trim()) return setNotice({ type: "error", text: "Add the city name." });
    void run(async () => {
      const { error } = await supabase
        .from("service_areas")
        .update({ city: editDraft.city.trim(), district: editDraft.district.trim(), updated_at: new Date().toISOString() })
        .eq("postal_code", area.postal_code);
      if (error) throw migrationError(error, "Could not update area");
      setEditing(null);
    }, `${area.postal_code} updated.`);
  };

  const remove = (area) => {
    if (!window.confirm(`Delete ${area.postal_code} (${area.city})? Customers there will not be able to book. Tip: use Pause to stop it for a while.`)) return;
    void run(async () => {
      const { error } = await supabase.from("service_areas").delete().eq("postal_code", area.postal_code);
      if (error) throw migrationError(error, "Could not delete area");
    }, `${area.postal_code} deleted.`);
  };

  const toggleTopBar = () =>
    void run(async () => {
      const { data, error } = await supabase
        .from("booking_settings")
        .update({ show_top_bar: !topBar, updated_at: new Date().toISOString() })
        .eq("id", 1)
        .select("show_top_bar")
        .maybeSingle();
      if (error) {
        if (["42703", "PGRST204"].includes(error.code)) throw new Error("Apply supabase/migrations/013_top_bar.sql, then refresh.");
        throw new Error(`Could not update the top bar: ${error.message}`);
      }
      if (!data) throw new Error("Could not update the top bar.");
    }, topBar ? "Top bar hidden. Customers can now book without a postal code." : "Top bar is back. Bookings need an active postal code again.");

  const deleteRequest = (request) =>
    void run(async () => {
      const { error } = await supabase.from("area_requests").delete().eq("id", request.id);
      if (error) throw migrationError(error, "Could not delete request");
    }, "Request removed.");

  const clearLookups = (code) =>
    void run(async () => {
      const { error } = await supabase.from("area_lookups").delete().eq("postal_code", code);
      if (error) throw migrationError(error, "Could not clear searches");
    }, `Search count for ${code} cleared.`);

  const startAdd = (code) => {
    setTab("areas");
    setPanel("add");
    setDraft({ ...emptyDraft, postal_code: code });
    setNotice({ type: "", text: "" });
  };

  const goodNews = (request) => {
    const area = areas.find((a) => a.postal_code === request.postal_code);
    const place = area ? `${request.postal_code} (${[area.district, area.city].filter(Boolean).join(", ")})` : request.postal_code;
    return `https://wa.me/${whatsappNumber(request.phone_number)}?text=${encodeURIComponent(
      `Hello ${request.full_name || ""}, good news from ${site.brand}! We now serve ${place}. Book here: https://${site.website}/book`
    )}`;
  };

  return (
    <div className="admin-editor admin-areas">
      <section className="admin-section">
        <div className="admin-service-toolbar">
          <div>
            <h2>Service areas</h2>
            <p>
              Customers can book only in active postal codes. They enter their postal code in the website header or the
              booking form. Add the district name so customers can also find their area by name.
            </p>
          </div>
        </div>
        <div className={`admin-areas-topbar${topBar === false ? " is-off" : ""}`}>
          <div>
            <strong>Top bar and postal code check</strong>
            <span>
              {topBar === false
                ? "Off: the top bar is hidden and customers can book from any area without a postal code."
                : "On: the top bar shows (postal code, phone, WhatsApp, Track booking) and customers can book only in active postal codes below."}
            </span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={topBar !== false}
            aria-label="Top bar and postal code check"
            className="admin-areas-switch"
            onClick={toggleTopBar}
            disabled={saving || topBar === null}
          >
            <span aria-hidden="true" />
            {topBar === false ? "Off" : "On"}
          </button>
        </div>
        <div className="admin-booking-tabs" role="tablist" aria-label="Service area views">
          <button type="button" role="tab" aria-selected={tab === "areas"} className={tab === "areas" ? "is-active" : ""} onClick={() => setTab("areas")}>
            Areas ({areas.length})
          </button>
          <button type="button" role="tab" aria-selected={tab === "requests"} className={tab === "requests" ? "is-active" : ""} onClick={() => setTab("requests")}>
            Requests from new areas ({requests.length})
          </button>
        </div>
      </section>

      {notice.text && (
        <p className={notice.type === "error" ? "admin-error" : "admin-success"} role={notice.type === "error" ? "alert" : "status"}>
          {notice.text}
        </p>
      )}

      {loading ? (
        <p className="admin-empty-state" role="status">Loading areas…</p>
      ) : tab === "areas" ? (
        <section className="admin-section">
          <div className="admin-areas-toolbar">
            <label className="admin-field admin-areas-search">
              <span className="admin-sr-only">Search areas</span>
              <input placeholder="Search code, city or district" value={search} onChange={(event) => setSearch(event.target.value)} />
            </label>
            <button type="button" className="admin-button admin-button-primary" onClick={() => setPanel((p) => (p === "add" ? null : "add"))} aria-expanded={panel === "add"}>
              + Add area
            </button>
            <button type="button" className="admin-button admin-button-secondary" onClick={() => setPanel((p) => (p === "bulk" ? null : "bulk"))} aria-expanded={panel === "bulk"}>
              Bulk add
            </button>
          </div>

          {panel === "add" && (
            <AreaForm draft={draft} setDraft={setDraft} saving={saving} onSubmit={addArea} onCancel={() => setPanel(null)} submitLabel="Add area" />
          )}
          {panel === "bulk" && (
            <div className="admin-areas-bulk">
              <label className="admin-field">
                <span>One area per line: postal code, city, district</span>
                <textarea
                  rows={6}
                  placeholder={"35514, Al Jubail, Al Merqab\n35513, Al Jubail, Al Fanateer\n31952, Al Khobar"}
                  value={bulk}
                  onChange={(event) => setBulk(event.target.value)}
                />
              </label>
              <p className="admin-help">You can paste from Excel too. Existing codes are updated.</p>
              <div className="admin-areas-form-actions">
                <button type="button" className="admin-button admin-button-primary" onClick={addBulk} disabled={saving || !bulk.trim()}>
                  Save areas
                </button>
                <button type="button" className="admin-button admin-button-secondary" onClick={() => setPanel(null)}>
                  Cancel
                </button>
              </div>
            </div>
          )}

          {filtered.length ? (
            <ul className="admin-areas-list">
              {filtered.map((area) =>
                editing === area.postal_code ? (
                  <li key={area.postal_code} className="admin-areas-item is-editing">
                    <AreaForm
                      draft={editDraft}
                      setDraft={(update) => setEditDraft((d) => ({ ...(typeof update === "function" ? update(d) : update), postal_code: area.postal_code }))}
                      saving={saving}
                      onSubmit={() => saveEdit(area)}
                      onCancel={() => setEditing(null)}
                      submitLabel="Save"
                    />
                  </li>
                ) : (
                  <li key={area.postal_code} className={`admin-areas-item${area.active ? "" : " is-paused"}`}>
                    <strong className="admin-areas-code">{area.postal_code}</strong>
                    <span className="admin-areas-name">
                      {area.city}
                      {area.district && <small>{area.district}</small>}
                    </span>
                    <label className="admin-areas-toggle">
                      <input type="checkbox" checked={area.active} onChange={() => toggle(area)} disabled={saving} />
                      <span>{area.active ? "Active" : "Paused"}</span>
                    </label>
                    <span className="admin-areas-actions">
                      <button
                        type="button"
                        className="admin-button admin-button-secondary"
                        onClick={() => {
                          setEditing(area.postal_code);
                          setEditDraft({ postal_code: area.postal_code, city: area.city, district: area.district });
                        }}
                      >
                        Edit
                      </button>
                      <button type="button" className="admin-button admin-button-danger" onClick={() => remove(area)} disabled={saving}>
                        Delete
                      </button>
                    </span>
                  </li>
                )
              )}
            </ul>
          ) : (
            <p className="admin-empty-state">{areas.length ? "No areas match your search." : "No areas yet. Add your first postal code."}</p>
          )}
        </section>
      ) : (
        <>
          <section className="admin-section">
            <h2>Most wanted new areas</h2>
            <p>Postal codes customers searched for or asked about, but which you don&apos;t serve yet.</p>
            {demand.filter((d) => !served.has(d.code)).length ? (
              <ul className="admin-areas-list">
                {demand
                  .filter((d) => !served.has(d.code))
                  .map((d) => (
                    <li key={d.code} className="admin-areas-item">
                      <strong className="admin-areas-code">{d.code}</strong>
                      <span className="admin-areas-name">
                        {d.requests} “Notify me” · {d.lookups} searches
                        <small>Last: {new Date(d.last).toLocaleDateString()}</small>
                      </span>
                      <span className="admin-areas-actions">
                        <button type="button" className="admin-button admin-button-primary" onClick={() => startAdd(d.code)}>
                          Add this area
                        </button>
                        {d.lookups > 0 && (
                          <button type="button" className="admin-button admin-button-secondary" onClick={() => clearLookups(d.code)} disabled={saving}>
                            Clear count
                          </button>
                        )}
                      </span>
                    </li>
                  ))}
              </ul>
            ) : (
              <p className="admin-empty-state">No requests from new areas yet.</p>
            )}
          </section>

          <section className="admin-section">
            <h2>“Notify me” requests</h2>
            <p>When you start serving an area, send these customers the good news on WhatsApp.</p>
            {requests.length ? (
              <ul className="admin-areas-list">
                {requests.map((r) => (
                  <li key={r.id} className="admin-areas-item">
                    <strong className="admin-areas-code">{r.postal_code}</strong>
                    <span className="admin-areas-name">
                      {r.full_name || "No name"} · <a href={`tel:${encodeURIComponent(r.phone_number)}`}>{r.phone_number}</a>
                      <small>
                        {new Date(r.created_at).toLocaleString()}
                        {served.has(r.postal_code) ? " · Area is active now" : ""}
                      </small>
                    </span>
                    <span className="admin-areas-actions">
                      {served.has(r.postal_code) && (
                        <a className="admin-button admin-booking-whatsapp" href={goodNews(r)} target="_blank" rel="noopener noreferrer">
                          Send good news
                        </a>
                      )}
                      <button type="button" className="admin-button admin-button-danger" onClick={() => deleteRequest(r)} disabled={saving}>
                        Delete
                      </button>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="admin-empty-state">No “Notify me” requests yet.</p>
            )}
          </section>
        </>
      )}
    </div>
  );
}
