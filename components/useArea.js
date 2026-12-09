"use client";

import { useSyncExternalStore } from "react";
import { bookingApi } from "@/lib/bookingApi";

// Customer ka chuna hua area (postal code) poori site mein ek jagah: header chip, booking form.
// Browser (localStorage) mein yaad rehta hai, har baar daalna nahi padta.
// area: { postalCode, city, district, served } ya null

const storageKey = "ps_area";
const listeners = new Set();
let state;
// Is page load mein server se check hue codes. localStorage wala "served" purana ho sakta hai
// (admin ne area baad mein joda / band kiya), isliye har page load par ek baar dobara check.
const checkedCodes = new Set();
let refreshStarted = false;
export const checkedThisPage = (code) => checkedCodes.has(code);

function read() {
  if (state !== undefined) return state;
  try {
    const saved = JSON.parse(window.localStorage.getItem(storageKey) ?? "null");
    state = saved && /^[0-9]{5}$/.test(saved.postalCode) ? saved : null;
  } catch {
    state = null;
  }
  return state;
}

export function setArea(area) {
  state = area;
  try {
    if (area) window.localStorage.setItem(storageKey, JSON.stringify(area));
    else window.localStorage.removeItem(storageKey);
  } catch {
    // Private mode mein localStorage na chale to sirf is page tak yaad
  }
  listeners.forEach((listener) => listener());
}

// Postal code check: { postalCode, city, district, served }
export async function checkPostalCode(code) {
  const data = await bookingApi(`/api/areas?code=${encodeURIComponent(code)}`);
  checkedCodes.add(code);
  return data?.area ? { ...data.area, served: true } : { postalCode: code, city: "", district: "", served: false };
}

export async function searchAreas(query) {
  const data = await bookingApi(`/api/areas?q=${encodeURIComponent(query)}`);
  return data?.suggestions ?? [];
}

export const areaLabel = (area) =>
  area ? [area.postalCode, [area.district, area.city].filter(Boolean).join(", ")].filter(Boolean).join(" · ") : "";

// Popup kholne ke liye (header chip, booking form ka "Notify me")
export const openAreaPicker = (detail = {}) => window.dispatchEvent(new CustomEvent("area:open", { detail }));

// Pehli baar koi component sune tab, saved area ko chupchaap server se dobara check karo
function refreshSaved() {
  if (refreshStarted) return;
  refreshStarted = true;
  const saved = read();
  if (!saved || checkedCodes.has(saved.postalCode)) return;
  checkPostalCode(saved.postalCode)
    .then((fresh) => {
      // Beech mein customer ne doosra code chun liya ho to use mat badlo
      if (state?.postalCode === fresh.postalCode) setArea(fresh);
    })
    .catch(() => {
      // Network na ho to purana hi dikhta hai; booking ke waqt database khud check karta hai
    });
}

const subscribe = (listener) => {
  listeners.add(listener);
  refreshSaved();
  return () => listeners.delete(listener);
};

export default function useArea() {
  return useSyncExternalStore(subscribe, read, () => null);
}
