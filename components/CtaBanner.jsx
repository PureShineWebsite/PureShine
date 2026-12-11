import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { site } from "@/lib/site";
import Icon from "./Icon";
import { buttonSize, goldButton } from "./ui";

export default function CtaBanner() {
  const t = useTranslations("ctaBanner");
  const tc = useTranslations("common");
  return (
    <section className="wrap pt-36 pb-40 desk:pt-44 desk:pb-44">
      <div
        data-reveal="zoom"
        className="flex flex-col items-start gap-18 rounded-[1.2rem] border-b-4 border-gold bg-linear-to-br from-[#0c2352] to-navy-deep p-22 text-white desk:flex-row desk:items-center desk:justify-between desk:px-36 desk:py-32"
      >
        <div>
          <h2 className="title-section font-bold">
            {t("title")} <span className="text-gold-light">{t("highlight")}</span>
          </h2>
          <p className="copy mt-6 text-white/85">
            {t("text")}
          </p>
        </div>
        <div className="flex flex-wrap gap-10">
          <Link href="/book" className={`${goldButton} ${buttonSize}`}>
            {tc("bookNow")}
          </Link>
          <a
            href={`tel:${site.phone.replace(/\s/g, "")}`}
            className={`${buttonSize} inline-flex items-center gap-6 rounded-[.5rem] border border-white/60 font-semibold whitespace-nowrap transition hover:bg-white/10`}
          >
            <Icon name="phone" className="size-10" />
            <span dir="ltr">{site.phone}</span>
          </a>
        </div>
      </div>
    </section>
  );
}
