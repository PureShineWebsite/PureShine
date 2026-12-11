// Booking ke shared helpers: website ka form aur admin panel dono yahi use karte hain.
// Asli rules database (supabase/migrations/006_bookings.sql) mein check hote hain,
// yahan sirf dikhane ke liye wahi defaults hain.

export const bookingTimeZone = "Asia/Riyadh";

export const defaultBookingSettings = {
  working_days: [0, 1, 2, 3, 4, 6], // 0 = Sunday ... 5 = Friday (chhutti), 6 = Saturday
  closed_dates: [],
  default_capacity: 3,
  booking_window_days: 30,
  cleaning_slots: ["08:00-12:00", "12:00-16:00", "16:00-20:00"],
  maintenance_slots: ["08:00-10:00", "10:00-12:00", "12:00-14:00", "14:00-16:00", "16:00-18:00", "18:00-20:00"],
  vat_percent: 15, // Saare prices VAT ke saath (lib/pricing.js)
};

export const bookingStatuses = ["New", "Confirmed", "Completed", "Cancelled"];

export const weekdayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

// Saudi time mein aaj ki date "YYYY-MM-DD" aur abhi ka time (minutes)
export function riyadhNow() {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: bookingTimeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(new Date())
      .map((part) => [part.type, part.value])
  );
  return { date: `${parts.year}-${parts.month}-${parts.day}`, minutes: Number(parts.hour) * 60 + Number(parts.minute) };
}

// "YYYY-MM-DD" ke saath din jodna / hafte ka din (timezone se bina farak ke)
export function addDays(isoDate, days) {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export const weekday = (isoDate) => new Date(`${isoDate}T00:00:00Z`).getUTCDay();

// Intl ki language: Arabic mein Arabic mahine/din, lekin digits Latin (0-9)
export const intlLocale = (locale) => (locale === "ar" ? "ar-SA-u-nu-latn-ca-gregory" : "en-GB");

export function formatDate(isoDate, options = { weekday: "short", day: "numeric", month: "short" }, locale = "en") {
  if (!isoDate) return "";
  return new Intl.DateTimeFormat(intlLocale(locale), { ...options, timeZone: "UTC" }).format(new Date(`${isoDate}T00:00:00Z`));
}

const toMinutes = (hhmm) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

function formatTime(hhmm, locale = "en") {
  const [h, m] = hhmm.split(":").map(Number);
  const suffix = locale === "ar" ? (h >= 12 ? "م" : "ص") : h >= 12 ? "PM" : "AM";
  const hour = h % 12 || 12;
  return m ? `${hour}:${String(m).padStart(2, "0")} ${suffix}` : `${hour} ${suffix}`;
}

// "08:00-10:00" -> "8 AM – 10 AM"
export function slotLabel(slot, locale = "en") {
  if (!slot) return "";
  const [start, end] = slot.split("-");
  return `${formatTime(start, locale)} – ${formatTime(end, locale)}`;
}

// Cleaning slots ke naam: Morning / Afternoon / Evening
export function slotPeriod(slot) {
  const start = toMinutes(slot.split("-")[0]);
  if (start < 12 * 60) return "Morning";
  if (start < 16 * 60) return "Afternoon";
  return "Evening";
}

export const slotStartMinutes = (slot) => toMinutes(slot.split("-")[0]);

export function slotsFor(category, settings = defaultBookingSettings) {
  return (category === "maintenance" ? settings.maintenance_slots : settings.cleaning_slots) ?? [];
}

// Agle din jinmein booking ho sakti hai (chhutti aur band dates hata kar)
export function bookableDates(settings = defaultBookingSettings, limit = 14) {
  const { date: today } = riyadhNow();
  const dates = [];
  for (let i = 0; i <= settings.booking_window_days && dates.length < limit; i += 1) {
    const iso = addDays(today, i);
    if (settings.working_days.includes(weekday(iso)) && !settings.closed_dates.includes(iso)) dates.push(iso);
  }
  return dates;
}

// Aaj ke slot jinka time shuru ho chuka, band
export function slotHasPassed(isoDate, slot) {
  const now = riyadhNow();
  return isoDate === now.date && slotStartMinutes(slot) <= now.minutes;
}

// Customer ka number WhatsApp ke liye: 05xxxxxxxx ya 5xxxxxxxx -> 9665xxxxxxxx
export function whatsappNumber(phone) {
  let digits = String(phone ?? "").replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.startsWith("05") && digits.length === 10) digits = `966${digits.slice(1)}`;
  if (digits.startsWith("5") && digits.length === 9) digits = `966${digits}`;
  return digits;
}

// Database ke error codes ko customer ke samajhne layak message mein
const bookingErrorMessages = {
  SLOT_FULL: "Sorry, this time slot was just booked. Please choose another slot.",
  SLOT_PASSED: "This time slot has already started. Please choose a later slot.",
  SLOT_INVALID: "Please choose a time slot.",
  DAY_CLOSED: "We are closed on this day. Please choose another date.",
  DATE_OUT_OF_RANGE: "Please choose a date from the list.",
  SERVICE_NOT_FOUND: "This service is no longer available. Please refresh the page.",
  STAFF_INVALID: "Please choose a staff type.",
  ADDRESS_REQUIRED: "Please enter your address.",
  TOO_MANY_BOOKINGS: "You already have several bookings for this day. Please contact us on WhatsApp.",
  WORKER_BUSY: "This worker already has a booking at an overlapping time.",
  BOOKING_NOT_FOUND: "This booking no longer exists.",
  NOT_ALLOWED: "Your account is not allowed to do this. Sign in again as an admin.",
  STATUS_INVALID: "Please choose a valid status.",
  AUTH_REQUIRED: "Your session has ended. Please sign in again to book.",
  PRICE_OPTION_INVALID: "Please choose a package. Prices may have changed, so check the total again.",
  QUANTITY_INVALID: "Please choose a valid quantity.",
  POSTAL_CODE_INVALID: "Please enter your 5-digit postal code.",
  AREA_NOT_SERVED: "Sorry, we don't serve this postal code yet. Tap “Notify me” and we will let you know when we start.",
  // Network / server (database ka rule nahi)
  NETWORK_OFFLINE: "We couldn't reach our server. Please check your internet connection and try again.",
  SERVER_UNAVAILABLE: "Our booking system is not responding right now. Please try again in a minute or contact us on WhatsApp.",
  SERVER_ERROR: "We couldn't complete your booking. Please try again or contact us on WhatsApp.",
  BAD_REQUEST: "Something went wrong with the form. Please refresh the page and try again.",
};

// Database ke rule wala code (SLOT_FULL, TOO_MANY_BOOKINGS...), warna null
export function bookingErrorCode(error) {
  return Object.keys(bookingErrorMessages).find((key) => error?.message?.includes(key)) ?? null;
}

// Supabase ka error object console mein "{}" dikhta hai; ye usse padhne layak text banata hai
export function describeError(error) {
  if (!error) return "Unknown error";
  if (typeof error === "string") return error;
  const parts = [error.code, error.message, error.details, error.hint].filter(Boolean);
  return parts.length ? parts.join(" | ") : String(error);
}

export function bookingErrorMessage(error) {
  const code = bookingErrorCode(error);
  return code
    ? bookingErrorMessages[code]
    : "We couldn't complete your booking. Please try again or contact us on WhatsApp.";
}

// Do slots ka time takrata hai? (cleaning 08:00-12:00 aur maintenance 10:00-12:00 = haan)
export function slotsOverlap(a, b) {
  if (!a || !b) return false;
  const [aStart, aEnd] = a.split("-").map(toMinutes);
  const [bStart, bEnd] = b.split("-").map(toMinutes);
  return aStart < bEnd && bStart < aEnd;
}

// My Account ki booking list mein status ka matlab
export const statusMeaning = {
  New: "We have received your booking. Our team will confirm it soon.",
  Confirmed: "Your booking is confirmed. Our staff will arrive in your time slot.",
  Completed: "This service has been completed. Thank you for choosing us!",
  Cancelled: "This booking was cancelled. Contact us if you would like to book again.",
};
