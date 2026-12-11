"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import Icon from "./Icon";

// English <-> Arabic toggle. Wahi page doosri language mein (query aur #hash bhi saath).
export default function LanguageSwitch({ className = "", onSwitch }) {
  const t = useTranslations("lang");
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const other = locale === "ar" ? "en" : "ar";

  const onClick = (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    onSwitch?.();
    router.replace(`${pathname}${window.location.search}${window.location.hash}`, { locale: other, scroll: false });
  };

  return (
    <Link
      href={pathname}
      locale={other}
      hrefLang={other}
      lang={other}
      onClick={onClick}
      aria-label={t("switchLabel")}
      title={t("switchLabel")}
      className={`flex items-center gap-6 font-semibold transition ${className}`}
    >
      <Icon name="globe" className="size-13 shrink-0 text-gold-light" />
      {t("switchTo")}
    </Link>
  );
}
