import { useLocale, useTranslations } from "next-intl";
import { formatPrice, priceTag, shortUnit } from "@/lib/pricing";

// Service card par price, hamesha do lines (har card mein ek jaisi height):
//   STARTS AT
//   SAR 99 /hr  ~~SAR 120~~  20% OFF
// Packages na hon to "PRICING / On quote"
export default function PriceTag({ service, className = "", dark = false }) {
  const t = useTranslations("price");
  const locale = useLocale();
  const tag = priceTag(service);
  const muted = dark ? "text-white/70" : "text-muted";
  const caption = `block text-(length:--min-text) font-bold tracking-[0.14em] whitespace-nowrap uppercase ${dark ? "text-gold-light" : "text-[#9a6c14]"}`;
  const main = `copy font-bold ${dark ? "text-white" : "text-navy"}`;

  if (!tag) {
    return (
      <span className={`block leading-tight ${className}`}>
        <span className={caption}>{t("pricing")}</span>
        <span className={`${main} mt-2 block whitespace-nowrap`}>{t("onQuote")}</span>
      </span>
    );
  }

  const off = tag.mrp ? Math.round(((tag.mrp - tag.price) / tag.mrp) * 100) : 0;
  return (
    <span className={`block leading-tight ${className}`}>
      <span className={caption}>{tag.startsAt ? t("startsAt") : t("price")}</span>
      <span className="mt-2 flex flex-wrap items-baseline gap-x-6 gap-y-2">
        <span className="whitespace-nowrap">
          <strong className={main}>{formatPrice(tag.price, locale)}</strong>
          {tag.unit && <span className={`copy-sm ms-2 ${muted}`}>{shortUnit(tag.unit)}</span>}
        </span>
        {tag.mrp && <s className={`copy-sm whitespace-nowrap ${muted}`}>{formatPrice(tag.mrp, locale)}</s>}
        {off > 0 && (
          <span className="rounded-full bg-[#e6f6ec] px-8 py-1 text-(length:--min-text) font-bold whitespace-nowrap text-[#1a7f3c]">
            {t("off", { off })}
          </span>
        )}
      </span>
    </span>
  );
}
