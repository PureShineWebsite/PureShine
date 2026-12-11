// Pricing ke shared helpers: website, booking form aur admin panel sab yahi use karte hain.
// Asli price database (supabase/migrations/010_pricing.sql, price_booking()) mein calculate hota hai;
// yahan wahi hisaab sirf dikhane ke liye hai.
// Saare prices VAT ke saath (inclusive) hain.

export const currency = "SAR";
export const defaultVatPercent = 15;
export const defaultMaxQty = 10;

const money = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

// 1234.5 -> "SAR 1,234.5" (Arabic: "1,234.5 ر.س", digits Latin hi rehte hain)
export function formatPrice(amount, locale = "en") {
  if (amount === null || amount === undefined || amount === "" || Number.isNaN(Number(amount))) return "";
  const value = money.format(Number(amount));
  return locale === "ar" ? `${value} ر.س` : `${currency} ${value}`;
}

// Service ke packages (galat / purani rows mein khaali list)
export function priceOptions(service) {
  return Array.isArray(service?.price_options) ? service.price_options.filter((o) => o && o.id && o.name) : [];
}

export const hasPrices = (service) => priceOptions(service).length > 0;

// "per hour" / "per AC" wala package quantity leta hai
export const isPerUnit = (option) => Boolean(option?.unit?.trim());
export const maxQty = (option) => (isPerUnit(option) ? Number(option.max_qty) || defaultMaxQty : 1);

// Card par dikhne wala price: { label: "Starts at", price, mrp } ya null (price on quote)
export function priceTag(service) {
  // label: "Starts at" (English); components apni language ka text khud dikhate hain (startsAt flag)
  const options = priceOptions(service);
  if (!options.length) return null;
  const cheapest = options.reduce((min, o) => (Number(o.price) < Number(min.price) ? o : min));
  const startsAt = options.length > 1 || isPerUnit(cheapest);
  return {
    label: startsAt ? "Starts at" : "",
    startsAt,
    price: Number(cheapest.price),
    mrp: cheapest.mrp ? Number(cheapest.mrp) : null,
    unit: isPerUnit(cheapest) ? cheapest.unit.trim() : "",
  };
}

// MRP se kitna % kam: "20% OFF"
export function discountPercent(option) {
  const price = Number(option?.price);
  const mrp = Number(option?.mrp);
  if (!mrp || !(mrp > price)) return 0;
  return Math.round(((mrp - price) / mrp) * 100);
}

const round2 = (n) => Math.round(n * 100) / 100;

// Package + quantity -> total (VAT ke saath), usme VAT ka hissa, aur MRP total (bachat dikhane ke liye)
export function quote(option, quantity = 1, vatPercent = defaultVatPercent) {
  if (!option) return null;
  const qty = isPerUnit(option) ? Math.min(Math.max(1, Number(quantity) || 1), maxQty(option)) : 1;
  const total = round2(Number(option.price) * qty);
  const vat = round2(total - total / (1 + (Number(vatPercent) || 0) / 100));
  const mrpTotal = option.mrp ? round2(Number(option.mrp) * qty) : null;
  return { quantity: qty, unitPrice: Number(option.price), total, vat, mrpTotal, savings: mrpTotal ? round2(mrpTotal - total) : 0 };
}

// "per hour" -> "/hr", "per AC" -> "/AC" (card par price ek line mein rahe). Arabic: "لكل ساعة" -> "/ساعة"
export function shortUnit(unit) {
  const text = String(unit ?? "").replace(/^(per|لكل)\s+/i, "").trim();
  return `/${{ hour: "hr", hours: "hr", minute: "min" }[text.toLowerCase()] ?? text}`;
}

// Discount % se original price (MRP): 147 aur 25% -> 196
export function mrpFromDiscount(price, discount) {
  const p = Number(price);
  const d = Number(discount);
  if (!(p > 0) || !(d > 0) || d >= 100) return null;
  return Math.round((p / (1 - d / 100)) * 100) / 100;
}

// "Deep clean (2 hours)" type ka chhota text
export function unitLabel(option, quantity) {
  if (!isPerUnit(option)) return "";
  return `${quantity} × ${option.unit.trim()}`;
}

// Admin panel: naye package ka id (naam se, unique)
export function optionId(name, existing = []) {
  const base =
    String(name ?? "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 30) || "package";
  let id = base;
  let n = 2;
  while (existing.includes(id)) id = `${base}-${n++}`;
  return id;
}

// Admin panel: packages save karne se pehle check (database ka valid_price_options() bhi yahi rules rakhta hai)
export function priceOptionsError(options) {
  if (!Array.isArray(options)) return "Packages are not in the right format.";
  if (options.length > 20) return "A service can have up to 20 packages.";
  for (const [i, o] of options.entries()) {
    const label = o.name?.trim() ? `“${o.name.trim()}”` : `Package ${i + 1}`;
    if (!o.name?.trim()) return `${label}: add a package name.`;
    if (o.name.trim().length > 80) return `${label}: the name is too long (80 characters max).`;
    if (o.price === "" || o.price === null || !(Number(o.price) >= 0)) return `${label}: add a price (0 or more).`;
    if (Number(o.price) > 1000000) return `${label}: the price is too high.`;
    if (o.mrp !== null && o.mrp !== "" && o.mrp !== undefined && !(Number(o.mrp) > Number(o.price)))
      return `${label}: the original price must be higher than the price, or empty.`;
    if (isPerUnit(o) && !(Number.isInteger(Number(o.max_qty)) && Number(o.max_qty) >= 1 && Number(o.max_qty) <= 50))
      return `${label}: max quantity must be a whole number from 1 to 50.`;
    if ((o.unit ?? "").length > 20) return `${label}: the unit is too long (20 characters max).`;
    if ((o.duration ?? "").length > 30) return `${label}: the duration is too long (30 characters max).`;
    if ((o.note ?? "").length > 120) return `${label}: the note is too long (120 characters max).`;
    if ((o.name_ar ?? "").trim().length > 80) return `${label}: the Arabic name is too long (80 characters max).`;
    if ((o.duration_ar ?? "").trim().length > 30) return `${label}: the Arabic duration is too long (30 characters max).`;
    if ((o.note_ar ?? "").trim().length > 120) return `${label}: the Arabic note is too long (120 characters max).`;
  }
  return "";
}

// Admin panel ke form values -> database ka saaf JSON
export function cleanPriceOptions(options) {
  return options.map((o) => {
    const perUnit = isPerUnit(o);
    return {
      id: o.id,
      name: o.name.trim(),
      price: Number(o.price),
      mrp: o.mrp === "" || o.mrp === null || o.mrp === undefined ? null : Number(o.mrp),
      unit: perUnit ? o.unit.trim() : "",
      max_qty: perUnit ? Number(o.max_qty) : null,
      duration: (o.duration ?? "").trim(),
      note: (o.note ?? "").trim(),
      // Arabic site ke liye (khaali ho to English dikhta hai)
      name_ar: (o.name_ar ?? "").trim(),
      unit_ar: perUnit ? (o.unit_ar ?? "").trim() : "",
      duration_ar: (o.duration_ar ?? "").trim(),
      note_ar: (o.note_ar ?? "").trim(),
    };
  });
}
