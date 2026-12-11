import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import CmsRealtimeRefresh from "@/components/CmsRealtimeRefresh";
import SiteChrome from "@/components/SiteChrome";
import ScrollReveal from "@/components/ScrollReveal";
import { routing } from "@/i18n/routing";
import { cairo, poppins } from "@/lib/fonts";
import { site } from "@/lib/site";
import "../globals.css";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return {
    title: {
      default: t("defaultTitle", { brand: site.brand }),
      template: `%s | ${site.brand}`,
    },
    description: t("defaultDescription", { brand: site.brand }),
    alternates: {
      languages: { en: "/", ar: "/ar" },
    },
  };
}

export default async function LocaleLayout({ children, params }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  return (
    <html
      lang={locale}
      // Arabic mein bhi layout English jaisa (left-to-right); sirf text Arabic. Mirror chahiye ho to: isRtl(locale) ? "rtl" : "ltr"
      dir="ltr"
      className={`${poppins.variable} ${cairo.variable}`}
      data-scroll-behavior="smooth"
    >
      <body className="font-sans antialiased" suppressHydrationWarning>
        <NextIntlClientProvider>
          <SiteChrome>{children}</SiteChrome>
          <CmsRealtimeRefresh />
          <ScrollReveal />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
