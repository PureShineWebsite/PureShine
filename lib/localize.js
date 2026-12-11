// Database (CMS) content ko customer ki language mein dikhana.
// Har CMS row mein `ar` (jsonb) column hai: admin panel se bhara Arabic text. Na ho to built-in Arabic
// (lib/content-ar.js), lekin sirf jab English abhi bhi default ho. Warna English hi dikhta hai.
import { aboutAr, servicesAr, statsAr, teamPageAr, teamProfilesAr, unitsAr } from "./content-ar";
import { cleaners, services as defaultServices } from "./site";

const filled = (value) => (Array.isArray(value) ? value.length > 0 : typeof value === "string" && value.trim() !== "");
const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

// Ek field: admin ka Arabic -> built-in Arabic (agar English default hai) -> English
function pick(row, field, builtin, defaultEn) {
  const own = row?.ar?.[field];
  if (filled(own)) return own;
  if (builtin && filled(builtin[field]) && defaultEn && same(row?.[field], defaultEn[field])) return builtin[field];
  return row?.[field];
}

function localizeFields(row, fields, builtin, defaultEn) {
  if (!row) return row;
  const out = { ...row };
  for (const field of fields) out[field] = pick(row, field, builtin, defaultEn);
  return out;
}

export const defaultBanner = {
  headline: "Professional\nCleaning Workforce in\nSaudi Arabia",
  description:
    "Reliable and trained male and female cleaning staff for homes, offices, and businesses across the Kingdom.",
};

// Banner: Arabic na ho aur English default ho to khaali (component messages wala Arabic dikhata hai)
export function localizeBanner(banner, locale) {
  if (locale !== "ar" || !banner) return banner;
  const out = { ...banner };
  for (const field of ["headline", "description"]) {
    const own = banner.ar?.[field];
    out[field] = filled(own) ? own : same(banner[field], defaultBanner[field]) ? "" : banner[field];
  }
  return out;
}

export function localizeService(service, locale) {
  if (locale !== "ar" || !service) return service;
  const base = defaultServices.find((s) => s.slug === service.slug);
  const defaultEn = base && {
    title: base.title,
    text: base.text,
    intro: base.intro,
    includes: base.includes,
    ideal_for: base.idealFor,
  };
  // lib/site.js wali default list mein ideal_for nahi, idealFor hai
  const row = { ...service, ideal_for: service.ideal_for ?? service.idealFor };
  const out = localizeFields(row, ["title", "text", "intro", "includes", "ideal_for"], servicesAr[service.slug], defaultEn);
  return {
    ...out,
    title_en: service.title, // booking mein English naam jata hai
    idealFor: out.ideal_for,
    price_options: Array.isArray(service.price_options)
      ? service.price_options.map((option) => localizeOption(option, locale))
      : service.price_options,
  };
}

export const localizeServices = (list, locale) => (list ?? []).map((service) => localizeService(service, locale));

// "2 hrs 30 mins" -> "ساعتان و30 دقيقة" (sirf isi tarah ka text; baaki waisa hi)
function durationAr(text) {
  const match = /^\s*(?:(\d+(?:\.\d+)?)\s*(?:hrs?|hours?))?\s*(?:(\d+)\s*(?:mins?|minutes?))?\s*$/i.exec(text ?? "");
  if (!match || (!match[1] && !match[2])) return text;
  const hours = match[1] && Number(match[1]);
  const hourText =
    hours === 1 ? "ساعة واحدة" : hours === 2 ? "ساعتان" : hours >= 3 && hours <= 10 && Number.isInteger(hours) ? `${hours} ساعات` : hours ? `${hours} ساعة` : "";
  const parts = [hourText, match[2] && `${match[2]} دقيقة`].filter(Boolean);
  return parts.join(" و");
}

// Package: admin ke *_ar fields, warna English (unit / duration ka common Arabic)
export function localizeOption(option, locale) {
  if (locale !== "ar" || !option) return option;
  const unit = String(option.unit ?? "").trim();
  return {
    ...option,
    name: filled(option.name_ar) ? option.name_ar : option.name,
    duration: filled(option.duration_ar) ? option.duration_ar : durationAr(option.duration),
    note: filled(option.note_ar) ? option.note_ar : option.note,
    unit: unit ? (filled(option.unit_ar) ? option.unit_ar : (unitsAr[unit.toLowerCase()] ?? unit)) : option.unit,
  };
}

export function localizeAbout(about, defaults, locale) {
  if (locale !== "ar") return about;
  return localizeFields(
    about,
    ["homepage_title", "homepage_body", "hero_title", "hero_highlight", "hero_body", "intro_heading", "intro_paragraphs"],
    aboutAr,
    defaults
  );
}

export function localizeTeamPage(teamPage, defaults, locale) {
  if (locale !== "ar") return teamPage;
  return localizeFields(teamPage, ["title", "highlight", "description", "intro_heading", "intro_paragraphs"], teamPageAr, defaults);
}

export function localizeTeamProfile(profile, locale) {
  if (locale !== "ar" || !profile) return profile;
  const base = cleaners.find((c) => c.key === profile.key);
  return localizeFields(profile, ["title", "text", "points"], teamProfilesAr[profile.key], base);
}

export function localizeStat(stat, locale) {
  if (locale !== "ar" || !stat) return stat;
  const key = `${stat.top_text}|${stat.bottom_text}`;
  const builtin = statsAr[key];
  const defaultEn = builtin && { top_text: stat.top_text, bottom_text: stat.bottom_text };
  return localizeFields(stat, ["top_text", "bottom_text"], builtin, defaultEn);
}

// Booking mein service ka English naam save hota hai: account page par Arabic naam dikhane ke liye
export function serviceTitleFor(englishTitle, serviceList, locale) {
  if (locale !== "ar" || !englishTitle) return englishTitle;
  const row = (serviceList ?? []).find((s) => (s.title_en ?? s.title) === englishTitle);
  if (row) return row.title_en ? row.title : localizeService(row, locale).title;
  const base = defaultServices.find((s) => s.title === englishTitle);
  return base ? localizeService(base, locale).title : englishTitle;
}
