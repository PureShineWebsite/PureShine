"use client";

import { useEffect, useRef, useState } from "react";
import { bookingApi } from "@/lib/bookingApi";
import { site } from "@/lib/site";
import Icon from "./Icon";
import { Field, control } from "./QuoteForm";
import { goldButton } from "./ui";
import useArea, { areaLabel, checkPostalCode, searchAreas, setArea } from "./useArea";
import useCustomer from "./useCustomer";

// Header ka location chip aur postal code popup (Urban Company jaisa).
// - 5 digit code: turant check. Naam (district / city) likho to suggestions.
// - Band area: "Notify me" (naam + phone) aur WhatsApp.
// Chip header mein; popup kahin se bhi "area:open" event se khulta hai (booking form ka "Notify me").

const notifyErrors = {
  PHONE_INVALID: "Please enter a valid phone number.",
  POSTAL_CODE_INVALID: "Please enter a 5-digit postal code.",
  TOO_MANY_ATTEMPTS: "Too many requests. Please try again later or message us on WhatsApp.",
  NETWORK_OFFLINE: "We couldn't reach our server. Please check your internet connection.",
};

function NotifyForm({ postalCode }) {
  const { customer } = useCustomer();
  const [name, setName] = useState(customer?.name ?? "");
  const [phone, setPhone] = useState(customer?.phone ?? "");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const input = `${control} h-38 desk:h-29`;
  const whatsappText = `Hello ${site.brand}, do you serve postal code ${postalCode}?`;

  if (done) {
    return (
      <p className="copy-sm flex items-start gap-8 rounded-[.8rem] bg-[#e6f6ec] p-12 text-[#17703a]" role="status">
        <Icon name="tick" className="mt-2 size-14 shrink-0" />
        Thank you! We will message you on {phone} when we start serving {postalCode}.
      </p>
    );
  }

  return (
    <form
      className="grid gap-10"
      onSubmit={async (event) => {
        event.preventDefault();
        if (busy) return;
        setBusy(true);
        setError("");
        try {
          await bookingApi("/api/areas/notify", { method: "POST", body: { postalCode, name: name.trim(), phone: phone.trim() } });
          setDone(true);
        } catch (err) {
          setError(notifyErrors[err?.code] ?? "Something went wrong. Please try again or message us on WhatsApp.");
        } finally {
          setBusy(false);
        }
      }}
    >
      <p className="copy-sm font-semibold text-navy">Get a message when we start here</p>
      <div className="grid gap-10 sm:grid-cols-2">
        <Field label="Name" icon="user">
          <input type="text" autoComplete="name" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} className={input} />
        </Field>
        <Field label="Phone" icon="phone" required>
          <input
            type="tel"
            autoComplete="tel"
            required
            pattern="\+?[0-9 \-]{7,20}"
            maxLength={20}
            placeholder="+966 5X XXX XXXX"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className={input}
          />
        </Field>
      </div>
      {error && (
        <p className="text-sm text-brand-red" role="alert">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-8">
        <button type="submit" disabled={busy} className={`${goldButton} copy-sm cursor-pointer rounded-full! px-18 py-7 disabled:opacity-60`}>
          {busy ? "Saving…" : "Notify me"}
        </button>
        <a
          href={`https://wa.me/${site.whatsapp}?text=${encodeURIComponent(whatsappText)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="copy-sm inline-flex items-center gap-6 rounded-full bg-[#1da851] px-16 py-7 font-semibold text-white transition hover:bg-[#178a42]"
        >
          <Icon name="whatsapp" className="size-14" />
          Ask on WhatsApp
        </a>
      </div>
    </form>
  );
}

function AreaDialog({ initialCode = "", onClose }) {
  const current = useArea();
  const [query, setQuery] = useState(initialCode || "");
  const [suggestions, setSuggestions] = useState([]);
  const [result, setResult] = useState(null); // { postalCode, city, district, served }
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef(null);
  const trimmed = query.trim();
  const isCode = /^[0-9]{5}$/.test(trimmed);

  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (event) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const check = async (code) => {
    setBusy(true);
    setError("");
    try {
      const area = await checkPostalCode(code);
      setResult(area);
      setSuggestions([]);
      // Band area bhi yaad (header par "Not served", booking form mein pehle se bhara)
      setArea(area);
      if (area.served) setTimeout(onClose, 900);
    } catch {
      setError("We couldn't check this code right now. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  // Shuru mein code diya ho (booking form ka "Notify me") to turant check
  useEffect(() => {
    if (/^[0-9]{5}$/.test(initialCode)) void check(initialCode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Naam / code ka hissa likhne par suggestions (thoda ruk kar)
  useEffect(() => {
    if (isCode || trimmed.length < 2) {
      setSuggestions([]);
      return undefined;
    }
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const list = await searchAreas(trimmed);
        if (active) setSuggestions(list);
      } catch {
        if (active) setSuggestions([]);
      }
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [trimmed, isCode]);

  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center overflow-y-auto bg-navy-deep/60 px-14 pt-70 pb-20 backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-labelledby="area-title" className="relative w-full max-w-420 overflow-hidden rounded-[1.4rem] bg-white p-20 text-ink shadow-2xl">
        <span className="absolute inset-x-0 top-0 h-4 bg-gold-grad" />
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-12 right-12 flex size-28 cursor-pointer items-center justify-center rounded-full text-navy/60 transition hover:bg-navy/6 hover:text-navy"
        >
          <Icon name="close" className="size-14" />
        </button>

        <h2 id="area-title" className="title-card flex items-center gap-8 font-bold text-navy">
          <Icon name="pin" className="size-18 text-[#b47f18]" />
          Where do you need the service?
        </h2>
        <p className="copy-sm mt-4 text-muted">Enter your 5-digit postal code, or type your district or city.</p>

        <form
          className="mt-14"
          onSubmit={(event) => {
            event.preventDefault();
            if (isCode) void check(trimmed);
            else if (suggestions.length === 1) void check(suggestions[0].postalCode);
            else setError("Enter a 5-digit postal code or pick your area from the list.");
          }}
        >
          <div className="flex gap-8">
            <Field label="Postal code or area" icon="pin" className="flex-1">
              <input
                ref={inputRef}
                type="text"
                autoComplete="postal-code"
                placeholder="e.g. 35514 or Al Merqab"
                maxLength={40}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setResult(null);
                  setError("");
                }}
                className={`${control} h-38 desk:h-29`}
              />
            </Field>
            <button
              type="submit"
              disabled={busy || !trimmed}
              className={`${goldButton} copy-sm mt-auto h-38 cursor-pointer rounded-full! px-16 disabled:opacity-60 desk:h-29`}
            >
              {busy ? "…" : "Check"}
            </button>
          </div>
        </form>

        {suggestions.length > 0 && (
          <ul className="mt-8 grid gap-4" aria-label="Matching areas">
            {suggestions.map((s) => (
              <li key={s.postalCode}>
                <button
                  type="button"
                  onClick={() => {
                    setQuery(s.postalCode);
                    void check(s.postalCode);
                  }}
                  className="copy-sm flex w-full cursor-pointer items-center gap-8 rounded-[.8rem] px-10 py-7 text-left transition hover:bg-gold/12"
                >
                  <Icon name="pin" className="size-13 shrink-0 text-[#b47f18]" />
                  <span className="flex-1 text-navy">{[s.district, s.city].filter(Boolean).join(", ")}</span>
                  <strong className="text-navy">{s.postalCode}</strong>
                </button>
              </li>
            ))}
          </ul>
        )}
        {!isCode && trimmed.length >= 2 && !suggestions.length && !result && (
          <p className="copy-sm mt-8 text-muted">No matching area yet. Try your 5-digit postal code.</p>
        )}

        {error && (
          <p className="mt-10 text-sm text-brand-red" role="alert">
            {error}
          </p>
        )}

        {result?.served && (
          <p className="copy-sm mt-12 flex items-center gap-8 rounded-[.8rem] bg-[#e6f6ec] p-12 font-semibold text-[#17703a]" role="status">
            <Icon name="tick" className="size-14" />
            Great! We serve {areaLabel(result)}.
          </p>
        )}
        {result && !result.served && (
          <div className="mt-12 grid gap-12">
            <p className="copy-sm rounded-[.8rem] bg-brand-red/8 p-12 text-navy" role="status">
              Sorry, we don&apos;t serve <strong>{result.postalCode}</strong> yet. We are adding new areas soon.
            </p>
            <NotifyForm key={result.postalCode} postalCode={result.postalCode} />
          </div>
        )}

        {current && !result && (
          <p className="copy-sm mt-14 flex flex-wrap items-center justify-between gap-8 border-t border-navy/8 pt-10 text-muted">
            <span>
              Current: <strong className="text-navy">{areaLabel(current)}</strong>
              {!current.served && " (not served yet)"}
            </span>
            <button
              type="button"
              className="cursor-pointer font-semibold text-navy underline decoration-gold decoration-2 underline-offset-3"
              onClick={() => {
                setArea(null);
                setQuery("");
              }}
            >
              Clear
            </button>
          </p>
        )}
      </div>
    </div>
  );
}

// Top bar ka location button: "📍 Serving 35514 · Al Merqab, Al Jubail  Change"
// button={false}: sirf dialog (top bar band ho tab bhi booking form ka "Notify me" / "Search by district" chale)
export default function AreaPicker({ button = true }) {
  const area = useArea();
  const [open, setOpen] = useState(null); // null = band, warna { code }

  useEffect(() => {
    const onOpen = (event) => setOpen({ code: event.detail?.code ?? "" });
    window.addEventListener("area:open", onOpen);
    return () => window.removeEventListener("area:open", onOpen);
  }, []);

  const place = area ? [area.district, area.city].filter(Boolean).join(", ") : "";
  const dialog = open && <AreaDialog initialCode={open.code} onClose={() => setOpen(null)} />;

  if (!button) return dialog || null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen({ code: "" })}
        aria-label={area ? `Service area: ${areaLabel(area)}. Change` : "Enter your postal code to check if we serve your area"}
        className="group/area flex min-w-0 cursor-pointer items-center gap-6 py-4 text-left text-[max(.72rem,12px)] text-white/85"
      >
        <Icon name="pin" className={`size-13 shrink-0 ${area && !area.served ? "text-[#ff8f8f]" : "text-gold-light"}`} />
        <span className="min-w-0 truncate">
          {area?.served ? (
            <>
              <span className="text-white/60">Serving </span>
              <strong className="font-semibold text-white">{area.postalCode}</strong>
              {place && <span className="text-white/70"> · {place}</span>}
            </>
          ) : area ? (
            <>
              <strong className="font-semibold text-white">{area.postalCode}</strong>
              <span className="text-[#ff8f8f]"> · not served yet</span>
            </>
          ) : (
            <>
              Enter your postal code
              <span className="hidden sm:inline"> to check if we serve your area</span>
            </>
          )}
        </span>
        <span className="flex shrink-0 items-center gap-3 font-semibold text-gold-light underline decoration-gold/50 underline-offset-3 transition group-hover/area:decoration-gold-light">
          {area ? "Change" : "Check"}
          <Icon name="chevron" className="size-8" />
        </span>
      </button>
      {dialog}
    </>
  );
}
