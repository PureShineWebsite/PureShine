import { defineRouting } from "next-intl/routing";

// Website ki bhashayein. English bina prefix (/about), Arabic /ar ke saath (/ar/about).
// localeDetection band: browser ki language se apne aap redirect nahi hota, customer khud toggle se badalta hai.
export const routing = defineRouting({
  locales: ["en", "ar"],
  defaultLocale: "en",
  localePrefix: "as-needed",
  localeDetection: false,
});

export const rtlLocales = ["ar"];
export const isRtl = (locale) => rtlLocales.includes(locale);

// "/ar/book" -> { locale: "ar", prefix: "/ar", path: "/book" }; "/book" -> { locale: "en", prefix: "", path: "/book" }
export function splitLocale(pathname) {
  const match = routing.locales.find(
    (locale) => locale !== routing.defaultLocale && (pathname === `/${locale}` || pathname.startsWith(`/${locale}/`))
  );
  if (!match) return { locale: routing.defaultLocale, prefix: "", path: pathname };
  return { locale: match, prefix: `/${match}`, path: pathname.slice(match.length + 1) || "/" };
}

// Kisi bhi path ko locale ke hisaab se: ("/login", "ar") -> "/ar/login"
export const localizePath = (path, locale) =>
  locale === routing.defaultLocale ? path : `/${locale}${path === "/" ? "" : path}`;
