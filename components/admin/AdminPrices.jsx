"use client";

import { useEffect, useRef, useState } from "react";
import {
  cleanPriceOptions,
  discountPercent,
  formatPrice,
  mrpFromDiscount,
  optionId,
  priceOptions,
  priceOptionsError,
  priceTag,
  shortUnit,
} from "@/lib/pricing";
import { serviceCategory, serviceGroups } from "@/lib/site";

// Admin: saari services ke packages aur prices, rate card jaisa.
// - Services band accordion mein (summary ke saath); kholne par packages ki saaf list
// - ✎ se ek package edit hota hai: naam, "SAR │ price │ /unit", "+ Discount", "More options"
// - Badlaav hon tabhi neeche sticky bar: Cancel / Save prices
// Database mein services.price_options (JSON) save hota hai.

const units = ["hour", "piece", "AC", "room", "point", "item", "tap", "rod", "kg", "visit"];

// Database ka package -> form ki row (text values)
const toRow = (o) => ({
  id: o.id,
  name: o.name ?? "",
  price: o.price === null || o.price === undefined ? "" : String(o.price),
  discount: o.mrp ? String(discountPercent(o)) : "",
  mrp: o.mrp ?? null,
  unit: o.unit ?? "",
  max_qty: o.max_qty ?? 10,
  duration: o.duration ?? "",
  note: o.note ?? "",
  name_ar: o.name_ar ?? "",
  unit_ar: o.unit_ar ?? "",
  duration_ar: o.duration_ar ?? "",
  note_ar: o.note_ar ?? "",
});

const newRow = (rows) => toRow({ id: optionId(`p-${Date.now().toString(36)}`, rows.map((r) => r.id)), name: "", price: null });

// Form rows -> database packages (bilkul khaali nayi rows chhod kar)
const toOptions = (rows) =>
  cleanPriceOptions(
    rows
      .filter((r) => r.name.trim() || r.price !== "")
      .map((r) => ({ ...r, mrp: r.discount && Number(r.discount) > 0 ? r.mrp : null }))
  );

// Card par jo dikhega: "Starts at SAR 3 /piece" (sirf poori bhari rows se)
function tagFor(rows) {
  const valid = rows.filter((r) => r.name.trim() && r.price !== "" && Number(r.price) >= 0);
  return priceTag({ price_options: valid.map((r) => ({ ...r, price: Number(r.price) })) });
}

function SmallIcon({ name }) {
  const paths = {
    edit: "M4 20h4L19 9l-4-4L4 16v4ZM13.5 6.5l4 4",
    trash: "M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3",
    chevron: "m9 6 6 6-6 6",
    close: "M6 6l12 12M18 6 6 18",
  };
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name]} />
    </svg>
  );
}

function Preview({ rows }) {
  const tag = tagFor(rows);
  const off = tag?.mrp ? Math.round(((tag.mrp - tag.price) / tag.mrp) * 100) : 0;
  return (
    <div className="admin-prices-preview" aria-label="How the service card shows the price">
      <span className="admin-prices-preview-label">Website card</span>
      <span className="admin-prices-preview-caption">{tag ? tag.label || "Price" : "Pricing"}</span>
      <span className="admin-prices-preview-price">
        {tag ? (
          <>
            <strong>{formatPrice(tag.price)}</strong>
            {tag.unit && <small>{shortUnit(tag.unit)}</small>}
            {tag.mrp && <s>{formatPrice(tag.mrp)}</s>}
            {off > 0 && <em>{off}% OFF</em>}
          </>
        ) : (
          <strong>On quote</strong>
        )}
      </span>
    </div>
  );
}

// Padhne wali row: "Wash & iron · SAR 6 /piece"
function PackageLine({ row, onEdit, onRemove }) {
  const off = Number(row.discount) > 0 ? Number(row.discount) : 0;
  const meta = [row.duration, row.note].filter(Boolean).join(" · ");
  return (
    <li className="admin-prices-line">
      <div className="admin-prices-line-name">
        <strong>{row.name || "Untitled package"}</strong>
        {meta && <span>{meta}</span>}
      </div>
      <div className="admin-prices-line-price">
        <strong>{row.price === "" ? "No price" : formatPrice(row.price)}</strong>
        {row.unit && <small>{shortUnit(row.unit)}</small>}
        {off > 0 && row.mrp && <s>{formatPrice(row.mrp)}</s>}
        {off > 0 && <em>{off}% OFF</em>}
      </div>
      <div className="admin-prices-icons">
        <button type="button" className="admin-prices-icon" onClick={onEdit} aria-label={`Edit ${row.name || "package"}`} title="Edit">
          <SmallIcon name="edit" />
        </button>
        <button
          type="button"
          className="admin-prices-icon is-danger"
          onClick={onRemove}
          aria-label={`Remove ${row.name || "package"}`}
          title="Remove"
        >
          <SmallIcon name="trash" />
        </button>
      </div>
    </li>
  );
}

// Edit wali row: naam, SAR │ price │ /unit, discount, more options
function PackageEditor({ row, index, count, onChange, onMove, onDone, onRemove }) {
  const [showDiscount, setShowDiscount] = useState(Number(row.discount) > 0);
  const [showMore, setShowMore] = useState(false);
  const perUnit = Boolean(row.unit);
  const unitName = row.unit.replace(/^per\s+/i, "");
  const unitList = perUnit && !units.includes(unitName) ? [unitName, ...units] : units;
  const nameRef = useRef(null);
  const doneOnEnter = (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      onDone();
    }
  };

  useEffect(() => {
    if (!row.name) nameRef.current?.focus();
    // Sirf khulte waqt
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <li className="admin-prices-editor">
      <div className="admin-prices-editor-main">
        <label className="admin-field">
          <span>Package name</span>
          <input
            ref={nameRef}
            maxLength={80}
            placeholder="e.g. 4 hours · 1 cleaner"
            value={row.name}
            onChange={(event) => onChange({ name: event.target.value })}
            onKeyDown={doneOnEnter}
          />
        </label>
        <label className="admin-field">
          <span>Price (incl. VAT)</span>
          <span className="admin-prices-affix">
            <span>SAR</span>
            <input
              type="number"
              min={0}
              step="0.01"
              placeholder="0"
              value={row.price}
              onChange={(event) => onChange({ price: event.target.value })}
              onKeyDown={doneOnEnter}
            />
            {perUnit && <span>{shortUnit(row.unit)}</span>}
          </span>
        </label>
      </div>

      <div className="admin-prices-editor-links">
        {showDiscount ? (
          <span className="admin-prices-discount">
            <span className="admin-prices-affix is-small">
              <input
                type="number"
                min={1}
                max={90}
                step={1}
                aria-label="Discount percent"
                value={row.discount}
                onChange={(event) => onChange({ discount: event.target.value })}
                onKeyDown={doneOnEnter}
              />
              <span>% off</span>
            </span>
            {row.mrp && <span className="admin-help">Shown as {formatPrice(row.mrp)} crossed out</span>}
            <button
              type="button"
              className="admin-prices-icon"
              aria-label="Remove discount"
              title="Remove discount"
              onClick={() => {
                onChange({ discount: "" });
                setShowDiscount(false);
              }}
            >
              <SmallIcon name="close" />
            </button>
          </span>
        ) : (
          <button type="button" className="admin-prices-link" onClick={() => setShowDiscount(true)}>
            + Add discount
          </button>
        )}
        <button type="button" className="admin-prices-link" aria-expanded={showMore} onClick={() => setShowMore((v) => !v)}>
          {showMore ? "Hide options" : "More options"}
        </button>
      </div>

      {showMore && (
        <div className="admin-prices-more">
          <fieldset className="admin-prices-type">
            <legend>How is it priced?</legend>
            <label>
              <input type="radio" checked={!perUnit} onChange={() => onChange({ unit: "" })} />
              Fixed price
            </label>
            <label>
              <input type="radio" checked={perUnit} onChange={() => onChange({ unit: "per hour", max_qty: row.max_qty || 10 })} />
              Per hour / per item (customer picks how many)
            </label>
          </fieldset>
          {perUnit && (
            <div className="admin-prices-more-grid">
              <label className="admin-field">
                <span>Price is per</span>
                <select value={unitName} onChange={(event) => onChange({ unit: `per ${event.target.value}` })}>
                  {unitList.map((unit) => (
                    <option key={unit} value={unit}>{unit}</option>
                  ))}
                </select>
              </label>
              <label className="admin-field">
                <span>Most a customer can book</span>
                <input type="number" min={1} max={50} step={1} value={row.max_qty} onChange={(event) => onChange({ max_qty: event.target.value })} />
              </label>
            </div>
          )}
          <div className="admin-prices-more-grid">
            <label className="admin-field">
              <span>Duration (optional)</span>
              <input maxLength={30} placeholder="e.g. 2 hrs" value={row.duration} onChange={(event) => onChange({ duration: event.target.value })} />
            </label>
            <label className="admin-field">
              <span>Short note (optional)</span>
              <input maxLength={120} placeholder="e.g. Cleaning tools included" value={row.note} onChange={(event) => onChange({ note: event.target.value })} />
            </label>
          </div>
          <div className="admin-arabic">
            <h3>Arabic (العربية)</h3>
            <p>Shown on the Arabic site (/ar). Leave empty to show the English text.</p>
            <label className="admin-field">
              <span>Package name (Arabic)</span>
              <input dir="rtl" lang="ar" maxLength={80} value={row.name_ar} onChange={(event) => onChange({ name_ar: event.target.value })} />
            </label>
            <div className="admin-prices-more-grid">
              <label className="admin-field">
                <span>Duration (Arabic)</span>
                <input dir="rtl" lang="ar" maxLength={30} placeholder="مثال: ساعتان" value={row.duration_ar} onChange={(event) => onChange({ duration_ar: event.target.value })} />
              </label>
              <label className="admin-field">
                <span>Short note (Arabic)</span>
                <input dir="rtl" lang="ar" maxLength={120} value={row.note_ar} onChange={(event) => onChange({ note_ar: event.target.value })} />
              </label>
            </div>
          </div>
          <div className="admin-price-actions">
            <button type="button" className="admin-button admin-button-secondary" onClick={() => onMove(-1)} disabled={index === 0}>
              Move up
            </button>
            <button type="button" className="admin-button admin-button-secondary" onClick={() => onMove(1)} disabled={index === count - 1}>
              Move down
            </button>
          </div>
        </div>
      )}

      <div className="admin-prices-editor-actions">
        <button type="button" className="admin-prices-icon is-danger" onClick={onRemove} aria-label="Remove package" title="Remove">
          <SmallIcon name="trash" />
        </button>
        <button type="button" className="admin-button admin-button-primary" onClick={onDone}>
          Done
        </button>
      </div>
    </li>
  );
}

function ServicePrices({ supabase, service, open, hidden = false, onToggle, onSaved }) {
  const [saved, setSaved] = useState(() => cleanPriceOptions(priceOptions(service)));
  const [rows, setRows] = useState(() => saved.map(toRow));
  const [editing, setEditing] = useState(null); // kis package ka id edit ho raha hai
  const [removed, setRemoved] = useState(null); // { row, index } Undo ke liye
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState({ type: "", text: "" });
  const sectionRef = useRef(null);

  // "Show less": band karo aur list mein isi service par wapas aao (lambi list mein header upar chhoot jata hai)
  const showLess = () => {
    setEditing(null);
    onToggle();
    requestAnimationFrame(() => sectionRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }));
  };
  const dirty = JSON.stringify(toOptions(rows)) !== JSON.stringify(saved);
  const tag = tagFor(rows);

  // Undo kuch der baad gayab
  useEffect(() => {
    if (!removed) return undefined;
    const timer = setTimeout(() => setRemoved(null), 8000);
    return () => clearTimeout(timer);
  }, [removed]);

  const update = (id, changes) => {
    setNotice({ type: "", text: "" });
    setRows((current) =>
      current.map((row) => {
        if (row.id !== id) return row;
        const next = { ...row, ...changes };
        // Price ya discount badle to kata hua price (MRP) dobara
        if ("price" in changes || "discount" in changes) next.mrp = mrpFromDiscount(next.price, next.discount);
        return next;
      })
    );
  };

  const move = (index, step) =>
    setRows((current) => {
      const next = [...current];
      const [item] = next.splice(index, 1);
      next.splice(index + step, 0, item);
      return next;
    });

  const remove = (index) => {
    setRemoved({ row: rows[index], index });
    setRows((current) => current.filter((_, i) => i !== index));
    setEditing(null);
    setNotice({ type: "", text: "" });
  };

  const undo = () => {
    if (!removed) return;
    setRows((current) => {
      const next = [...current];
      next.splice(Math.min(removed.index, next.length), 0, removed.row);
      return next;
    });
    setRemoved(null);
  };

  const cancel = () => {
    setRows(saved.map(toRow));
    setEditing(null);
    setRemoved(null);
    setNotice({ type: "", text: "" });
  };

  async function save() {
    const badDiscount = rows.find((r) => r.discount !== "" && !(Number(r.discount) >= 0 && Number(r.discount) <= 90));
    if (badDiscount) {
      setEditing(badDiscount.id);
      setNotice({ type: "error", text: `“${badDiscount.name || "Package"}”: discount must be from 0 to 90%.` });
      return;
    }
    const options = toOptions(rows);
    const error = priceOptionsError(options);
    if (error) {
      setNotice({ type: "error", text: error });
      return;
    }
    setSaving(true);
    setNotice({ type: "", text: "" });
    try {
      const { data, error: saveError } = await supabase
        .from("services")
        .update({ price_options: options, updated_at: new Date().toISOString() })
        .eq("slug", service._originalSlug)
        .select("price_options")
        .maybeSingle();
      if (saveError) throw new Error(`Could not save prices: ${saveError.message}`);
      if (!data) throw new Error("Could not save prices: this service no longer exists. Refresh the page.");
      const next = cleanPriceOptions(data.price_options);
      setSaved(next);
      setRows(next.map(toRow));
      setEditing(null);
      setRemoved(null);
      onSaved(service._originalSlug, data.price_options);
      setNotice({ type: "success", text: "Prices saved. The website updates automatically." });
    } catch (saveError) {
      setNotice({ type: "error", text: saveError.message });
    } finally {
      setSaving(false);
    }
  }

  return (
    <section ref={sectionRef} className={`admin-prices-service${open ? " is-open" : ""}`} hidden={hidden}>
      <button type="button" className="admin-prices-summary" aria-expanded={open} onClick={onToggle}>
        <span className="admin-prices-chevron">
          <SmallIcon name="chevron" />
        </span>
        <span className="admin-prices-summary-title">
          <strong>{service.title}</strong>
          <span>
            {rows.length ? `${rows.length} ${rows.length === 1 ? "package" : "packages"}` : "No packages"}
          </span>
        </span>
        {dirty && <span className="admin-prices-unsaved">Not saved</span>}
        <span className="admin-prices-summary-price">
          {tag ? (
            <>
              {tag.label ? "From " : ""}
              <strong>{formatPrice(tag.price)}</strong>
              {tag.unit && ` ${shortUnit(tag.unit)}`}
            </>
          ) : (
            "Price on quote"
          )}
        </span>
        <span className="admin-prices-toggle-label">{open ? "Show less" : "Show more"}</span>
      </button>

      {open && (
        <div className="admin-prices-body">
          <div className="admin-prices-body-head">
            <p className="admin-help">
              {rows.length
                ? "Click ✎ to change a package. Prices include VAT."
                : "No packages yet, so customers book without a price and you confirm it later. Add a package to show a price."}
            </p>
            <Preview rows={rows} />
          </div>

          {rows.length > 0 && (
            <ul className="admin-prices-list">
              {rows.map((row, index) =>
                editing === row.id ? (
                  <PackageEditor
                    key={row.id}
                    row={row}
                    index={index}
                    count={rows.length}
                    onChange={(changes) => update(row.id, changes)}
                    onMove={(step) => move(index, step)}
                    onDone={() => setEditing(null)}
                    onRemove={() => remove(index)}
                  />
                ) : (
                  <PackageLine key={row.id} row={row} onEdit={() => setEditing(row.id)} onRemove={() => remove(index)} />
                )
              )}
            </ul>
          )}

          {removed && (
            <p className="admin-prices-undo" role="status">
              Removed “{removed.row.name || "package"}”.
              <button type="button" className="admin-prices-link" onClick={undo}>
                Undo
              </button>
            </p>
          )}

          <button
            type="button"
            className="admin-prices-link admin-prices-add"
            disabled={rows.length >= 20}
            onClick={() => {
              const row = newRow(rows);
              setRows((current) => [...current, row]);
              setEditing(row.id);
            }}
          >
            + Add package
          </button>

          {notice.text && !dirty && (
            <p className={notice.type === "error" ? "admin-error" : "admin-success"} role={notice.type === "error" ? "alert" : "status"}>
              {notice.text}
            </p>
          )}

          <div className="admin-prices-showless">
            <button type="button" className="admin-prices-link" onClick={showLess} aria-label={`Show less: close ${service.title}`}>
              Show less ↑
            </button>
          </div>

          {dirty && (
            <div className="admin-prices-savebar">
              <span>
                {notice.type === "error" ? (
                  <span className="admin-error" role="alert">{notice.text}</span>
                ) : (
                  <>Changes to <strong>{service.title}</strong> are not saved yet.</>
                )}
              </span>
              <span className="admin-prices-savebar-buttons">
                <button type="button" className="admin-button admin-button-secondary" onClick={cancel} disabled={saving}>
                  Cancel
                </button>
                <button type="button" className="admin-button admin-button-primary" onClick={save} disabled={saving}>
                  {saving ? "Saving…" : "Save prices"}
                </button>
              </span>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

export default function AdminPrices({ supabase, services = [], onSaved }) {
  const [group, setGroup] = useState("all");
  const [openSlug, setOpenSlug] = useState(null);
  // Nayi service jo abhi save nahi hui, uski prices baad mein
  const saved = services.filter((s) => s._originalSlug);
  const inGroup = (s) => group === "all" || serviceCategory(s) === group;

  return (
    <div className="admin-editor admin-prices">
      <section className="admin-section">
        <h2>Prices</h2>
        <p>Open a service to see its packages. Prices include VAT. A service with no packages shows “Price on quote”.</p>
        <div className="admin-booking-tabs" role="tablist" aria-label="Service groups">
          {[{ key: "all", short: "All services" }, ...serviceGroups].map((item) => (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={group === item.key}
              className={group === item.key ? "is-active" : ""}
              onClick={() => setGroup(item.key)}
            >
              {item.short}
            </button>
          ))}
        </div>
      </section>

      {saved.some(inGroup) ? (
        <div className="admin-prices-accordion">
          {/* Sab mounted rehte hain (doosre group wale sirf chhupe) taaki bina save ke badlaav na khoyein */}
          {saved.map((service) => (
            <ServicePrices
              hidden={!inGroup(service)}
              key={service._originalSlug}
              supabase={supabase}
              service={service}
              open={openSlug === service._originalSlug}
              onToggle={() => setOpenSlug((current) => (current === service._originalSlug ? null : service._originalSlug))}
              onSaved={onSaved}
            />
          ))}
        </div>
      ) : (
        <p className="admin-empty-state">No services in this group yet.</p>
      )}
    </div>
  );
}
