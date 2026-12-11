import { useTranslations } from "next-intl";
import { buttonSize, goldButton } from "@/components/ui";
import { Link } from "@/i18n/navigation";

export default function NotFound() {
  const t = useTranslations("notFound");
  return (
    <section className="flex min-h-[70vh] flex-col items-center justify-center bg-linear-to-br from-[#0c2352] to-navy-deep px-20 py-40 text-center text-white">
      <p className="rise text-[5rem] leading-none font-bold text-gold-light">404</p>
      <h1 className="rise title-section mt-12 font-bold">{t("title")}</h1>
      <p className="rise copy mt-8 text-white/80">{t("text")}</p>
      <Link href="/" className={`${goldButton} ${buttonSize} rise mt-20`}>
        {t("back")}
      </Link>
    </section>
  );
}
