"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { addDays, formatDate, riyadhNow, slotLabel } from "@/lib/booking";
import { uniqueChannel } from "@/lib/supabase/browser";
import useAdminWorkers from "./useAdminWorkers";

// Admin ka pehla page: aaj ka haal, ginti (KPI), quick actions, 30 din ka graph aur aaj ki timeline.
// Card / button dabane par seedha us section par, filter pehle se laga hua (onNavigate).

const TREND_DAYS = 30;
// Chart ke rang: dataviz validator se pass (CVD, contrast) - website = blue, admin = gold
const seriesColors = { website: "#3a68c4", admin: "#b8832a" };

const riyadhDateFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Riyadh",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const riyadhDate = (iso) => riyadhDateFormat.format(new Date(iso));
const longDate = (date) => formatDate(date, { weekday: "long", day: "numeric", month: "long" });
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

// 1, 2, 5, 10, 20, 50... mein se aisa step ki 3-4 lines banein
function niceStep(max) {
  const raw = Math.max(1, max / 3);
  const power = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 5, 10].map((m) => m * power).find((s) => s >= raw);
}

function TrendChart({ days }) {
  const [active, setActive] = useState(null);
  const totals = days.map((d) => d.website + d.admin);
  const max = Math.max(0, ...totals);
  const step = niceStep(max);
  const yMax = Math.max(step, Math.ceil(max / step) * step);
  const ticks = Array.from({ length: yMax / step + 1 }, (_, i) => i * step);
  const sum = totals.reduce((a, b) => a + b, 0);
  const online = days.reduce((a, d) => a + d.website, 0);
  const peak = max > 0 ? totals.lastIndexOf(max) : -1;
  const shown = active === null ? null : days[active];

  return (
    <section className="admin-section admin-home-chart">
      <div className="admin-home-chart-head">
        <div>
          <h2>Bookings received</h2>
          <p>
            Last {TREND_DAYS} days: <strong>{plural(sum, "booking")}</strong>
            {sum > 0 && <> · {Math.round((online / sum) * 100)}% booked online</>}
          </p>
        </div>
        <ul className="admin-home-legend" aria-label="Legend">
          <li><span style={{ background: seriesColors.website }} />Website</li>
          <li><span style={{ background: seriesColors.admin }} />Added by admin</li>
        </ul>
      </div>

      <div className="admin-home-plot-wrap">
        <div className="admin-home-yaxis" aria-hidden="true">
          {ticks.map((t) => (
            <span key={t} style={{ bottom: `${(t / yMax) * 100}%` }}>{t}</span>
          ))}
        </div>
        <div className="admin-home-plot" onMouseLeave={() => setActive(null)}>
          {ticks.map((t) => (
            <span key={t} className={`admin-home-grid${t === 0 ? " is-base" : ""}`} style={{ bottom: `${(t / yMax) * 100}%` }} />
          ))}
          {sum === 0 && <p className="admin-home-chart-empty">No bookings in the last {TREND_DAYS} days yet.</p>}
          <div className="admin-home-cols">
            {days.map((d, i) => {
              const total = totals[i];
              return (
                <button
                  key={d.date}
                  type="button"
                  className={`admin-home-col${active === i ? " is-active" : ""}`}
                  aria-label={`${longDate(d.date)}: ${plural(total, "booking")} (${d.website} website, ${d.admin} admin)`}
                  onMouseEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                >
                  <span className="admin-home-bar" style={{ height: `${(total / yMax) * 100}%` }}>
                    {/* Upar admin, neeche website; beech mein 2px gap */}
                    <span className="admin-home-segs">
                      {d.admin > 0 && <span style={{ flexGrow: d.admin, background: seriesColors.admin }} />}
                      {d.website > 0 && <span style={{ flexGrow: d.website, background: seriesColors.website }} />}
                    </span>
                    {i === peak && <em className="admin-home-peak">{total}</em>}
                  </span>
                </button>
              );
            })}
          </div>
          {shown && (
            <div
              className="admin-home-tooltip"
              role="status"
              style={{ left: `${((active + 0.5) / days.length) * 100}%` }}
              data-edge={active < 4 ? "start" : active > days.length - 5 ? "end" : undefined}
            >
              <strong>{longDate(shown.date)}</strong>
              <span><i style={{ background: seriesColors.website }} />Website <b>{shown.website}</b></span>
              <span><i style={{ background: seriesColors.admin }} />Admin <b>{shown.admin}</b></span>
              <span className="is-total">Total <b>{shown.website + shown.admin}</b></span>
            </div>
          )}
        </div>
      </div>
      <div className="admin-home-xaxis" aria-hidden="true">
        {days.map((d, i) => (
          <span key={d.date}>
            {i === days.length - 1 ? "Today" : (days.length - 1 - i) % 7 === 0 ? formatDate(d.date, { day: "numeric", month: "short" }) : ""}
          </span>
        ))}
      </div>

      <details className="admin-home-table">
        <summary>Show as table</summary>
        <table>
          <thead>
            <tr><th scope="col">Date</th><th scope="col">Website</th><th scope="col">Admin</th><th scope="col">Total</th></tr>
          </thead>
          <tbody>
            {[...days].reverse().map((d) => (
              <tr key={d.date}>
                <th scope="row">{formatDate(d.date, { weekday: "short", day: "numeric", month: "short" })}</th>
                <td>{d.website}</td>
                <td>{d.admin}</td>
                <td>{d.website + d.admin}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}

export default function AdminHome({ supabase, onNavigate }) {
  const { workers } = useAdminWorkers(supabase);
  const [bookings, setBookings] = useState([]);
  const [inquiries, setInquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const [bookingResult, inquiryResult] = await Promise.all([
      supabase
        .from("contact_inquiries")
        .select("id, reference, full_name, service_required, booking_date, time_slot, status, worker_id, source, created_at"),
      supabase.from("inquiries").select("id, status"),
    ]);
    if (bookingResult.error) setError(`Could not load bookings: ${bookingResult.error.message}`);
    else {
      setBookings(bookingResult.data ?? []);
      setError("");
    }
    // Inquiries ki migration (008) na chali ho to dashboard phir bhi chale
    if (!inquiryResult.error) setInquiries(inquiryResult.data ?? []);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    if (!supabase) return undefined;
    let active = true;
    void load();
    const reload = () => active && void load();
    const channel = uniqueChannel(supabase, "admin-home")
      .on("postgres_changes", { event: "*", schema: "public", table: "contact_inquiries" }, reload)
      .on("postgres_changes", { event: "*", schema: "public", table: "inquiries" }, reload)
      .subscribe();
    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [supabase, load]);

  const { date: today, minutes } = riyadhNow();
  const tomorrow = addDays(today, 1);
  const month = today.slice(0, 7);
  const live = bookings.filter((b) => b.status !== "Cancelled");

  const stats = useMemo(() => {
    const inMonth = bookings.filter((b) => b.booking_date?.startsWith(month) && b.status !== "Cancelled");
    const completed = inMonth.filter((b) => b.status === "Completed").length;
    return {
      today: live.filter((b) => b.booking_date === today).length,
      tomorrow: live.filter((b) => b.booking_date === tomorrow).length,
      waiting: bookings.filter((b) => b.status === "New").length,
      unassigned: live.filter((b) => b.booking_date >= today && !b.worker_id).length,
      newInquiries: inquiries.filter((q) => q.status === "New").length,
      month: inMonth.length,
      completedPct: inMonth.length ? Math.round((completed / inMonth.length) * 100) : 0,
      activeWorkers: workers.filter((w) => w.active).length,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bookings, inquiries, workers, today]);

  const trend = useMemo(() => {
    const start = addDays(today, -(TREND_DAYS - 1));
    const days = Array.from({ length: TREND_DAYS }, (_, i) => ({ date: addDays(start, i), website: 0, admin: 0 }));
    const index = Object.fromEntries(days.map((d, i) => [d.date, i]));
    for (const b of bookings) {
      const i = index[riyadhDate(b.created_at)];
      if (i === undefined) continue;
      if (b.source === "admin") days[i].admin += 1;
      else days[i].website += 1;
    }
    return days;
  }, [bookings, today]);

  const todayList = live
    .filter((b) => b.booking_date === today)
    .sort((a, b) => (a.time_slot ?? "").localeCompare(b.time_slot ?? ""));
  const workerName = (id) => workers.find((w) => w.id === id)?.full_name;
  const greeting = minutes < 12 * 60 ? "Good morning" : minutes < 17 * 60 ? "Good afternoon" : "Good evening";

  const summary = [
    plural(stats.today, "booking") + " today",
    stats.waiting && `${stats.waiting} waiting for confirmation`,
    stats.newInquiries && plural(stats.newInquiries, "new inquiry", "new inquiries"),
  ].filter(Boolean);

  const kpis = [
    { label: "Today's bookings", value: stats.today, note: `Tomorrow: ${stats.tomorrow}`, go: ["Bookings", { view: "today" }] },
    { label: "Waiting for confirmation", value: stats.waiting, note: "Status: New", attention: stats.waiting > 0, go: ["Bookings", { view: "all", status: "New" }] },
    { label: "No worker assigned", value: stats.unassigned, note: "Upcoming bookings", attention: stats.unassigned > 0, go: ["Bookings", { view: "upcoming" }] },
    { label: "New inquiries", value: stats.newInquiries, note: "Not replied yet", attention: stats.newInquiries > 0, go: ["Inquiries", { status: "New" }] },
    { label: "This month", value: stats.month, note: `${stats.completedPct}% completed`, go: ["Bookings", { view: "reports" }] },
    { label: "Active workers", value: stats.activeWorkers, note: `of ${workers.length} total`, go: ["Workers", {}] },
  ];

  const actions = [
    { label: "New booking", hint: "Phone or WhatsApp order", primary: true, go: ["Bookings", { view: "today", panel: "new" }] },
    { label: "Today's schedule", hint: longDate(today), go: ["Bookings", { view: "today" }] },
    { label: "Send reminders", hint: "For tomorrow's bookings", go: ["Bookings", { view: "tomorrow" }] },
    { label: "Reply to inquiries", hint: "Contact page messages", go: ["Inquiries", { status: "New" }] },
    { label: "Add worker", hint: "New cleaner or technician", go: ["Workers", { startNew: true }] },
    { label: "Close a date", hint: "Holidays and time slots", go: ["Bookings", { view: "today", panel: "settings" }] },
  ];

  return (
    <div className="admin-editor admin-home">
      <div className="admin-home-hello">
        <h2>{greeting} 👋</h2>
        <p>
          <strong>{longDate(today)}</strong> · {loading ? "Loading…" : `${summary.join(", ")}.`}
        </p>
      </div>

      {error && <p className="admin-error" role="alert">{error}</p>}

      <ul className="admin-home-kpis">
        {kpis.map((k) => (
          <li key={k.label}>
            <button type="button" className={k.attention ? "is-attention" : ""} onClick={() => onNavigate(...k.go)}>
              <span>{k.label}</span>
              <strong>{loading ? "–" : k.value}</strong>
              <small>{k.note}</small>
            </button>
          </li>
        ))}
      </ul>

      <section className="admin-section">
        <h2>Quick actions</h2>
        <div className="admin-home-actions">
          {actions.map((a) => (
            <button key={a.label} type="button" className={a.primary ? "is-primary" : ""} onClick={() => onNavigate(...a.go)}>
              <strong>{a.label}</strong>
              <span>{a.hint}</span>
            </button>
          ))}
          <a href="/" target="_blank" rel="noreferrer">
            <strong>View site ↗</strong>
            <span>Open the website</span>
          </a>
        </div>
      </section>

      <div className="admin-home-grid-2">
        <TrendChart days={trend} />

        <section className="admin-section admin-home-today">
          <div className="admin-home-chart-head">
            <h2>Today&apos;s schedule</h2>
            <button type="button" className="admin-home-link" onClick={() => onNavigate("Bookings", { view: "today" })}>
              Open bookings
            </button>
          </div>
          {loading ? (
            <p className="admin-help">Loading…</p>
          ) : todayList.length ? (
            <ol className="admin-home-timeline">
              {todayList.map((b) => (
                <li key={b.id}>
                  <time>{slotLabel(b.time_slot)}</time>
                  <div>
                    <strong>{b.full_name}</strong>
                    <span>
                      {b.service_required}
                      {b.reference && ` · ${b.reference}`}
                    </span>
                    <span className={b.worker_id ? "" : "is-missing"}>{workerName(b.worker_id) ?? "No worker assigned"}</span>
                  </div>
                  <span className={`admin-booking-badge is-${b.status.toLowerCase()}`}>{b.status}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="admin-empty-state">No bookings today. Tomorrow: {plural(stats.tomorrow, "booking")}.</p>
          )}
        </section>
      </div>
    </div>
  );
}
