import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { isMaintenance, services } from "@/lib/site";
import Icon from "./Icon";
import PhotoSlot from "./PhotoSlot";
import PriceTag from "./PriceTag";
import { buttonSize, goldButton, SectionTitle } from "./ui";

export default function Services({ items = services }) {
  const t = useTranslations();
  const featuredServices = items.filter((service) => service.featured_on_homepage && !isMaintenance(service));
  const maintenanceServices = items.filter(isMaintenance);
  if (!featuredServices.length && !maintenanceServices.length) return null;

  return (
    <section id="services" className="wrap pt-44 desk:pt-52">
      <SectionTitle
        eyebrow={t("homeServices.eyebrow")}
        title={t("homeServices.title")}
        highlight={t("homeServices.highlight")}
        text={t("homeServices.text")}
      />

      <ul className="mt-26 grid gap-16 sm:grid-cols-2 desk:grid-cols-4 desk:gap-18">
        {featuredServices.map((s, i) => (
          <li key={s.slug} data-reveal="up" style={{ "--delay": `${i * 120}ms` }}>
            <Link
              href={`/services/${s.slug}`}
              className="group card-shadow relative flex h-full flex-col overflow-hidden rounded-[1.4rem] border border-navy/5 bg-white transition duration-300 hover:-translate-y-5 hover:shadow-2xl"
            >
              <div className="relative aspect-4/3 overflow-hidden">
                <PhotoSlot
                  name={s.image}
                  src={s.cardImageUrl || s.card_image_url}
                  alt={s.title}
                  className="object-cover transition-transform duration-700 group-hover:scale-110"
                  sizes="(min-width: 980px) 24vw, (min-width: 640px) 50vw, 100vw"
                />
                <div className="absolute inset-0 bg-linear-to-t from-navy-deep/55 via-transparent to-transparent" />
                <span className="copy-sm absolute end-12 top-12 rounded-full bg-white/90 px-10 py-2 font-bold text-navy shadow-md">
                  0{i + 1}
                </span>
              </div>

              <div className="relative flex flex-1 flex-col px-18 pt-34 pb-16">
                {/* Photo par chadha hua icon */}
                <span className="absolute start-18 -top-24 flex size-48 items-center justify-center rounded-[1.1rem] bg-navy text-gold-light shadow-lg ring-4 ring-white transition duration-300 group-hover:-rotate-6 group-hover:bg-gold group-hover:text-navy-deep">
                  <Icon name={s.icon} className="size-24" />
                </span>
                <h3 className="title-card font-bold text-navy">{s.title}</h3>
                <p className="copy-sm mt-6 mb-16 text-muted">{s.text}</p>
                {/* Ek row: price left, gol arrow button right. Arrow chhota hai, isliye patle card mein bhi takraav nahi */}
                <span className="mt-auto flex items-end justify-between gap-12 border-t border-navy/10 pt-12">
                  <PriceTag service={s} className="min-w-0" />
                  <span
                    title={t("common.learnMore")}
                    className="flex size-34 shrink-0 items-center justify-center rounded-full border border-gold/60 text-navy transition duration-300 group-hover:border-gold group-hover:bg-gold-grad group-hover:text-navy-deep"
                  >
                    <span className="sr-only">{t("common.learnMore")}</span>
                    <Icon name="arrow" className="size-14 transition-transform duration-300 group-hover:translate-x-2 rtl:-scale-x-100 rtl:group-hover:-translate-x-2" />
                  </span>
                </span>
              </div>

              {/* Hover par neeche gold line */}
              <span className="absolute inset-x-0 bottom-0 h-3 origin-left scale-x-0 rtl:origin-right bg-gold-grad transition-transform duration-500 group-hover:scale-x-100" />
            </Link>
          </li>
        ))}
      </ul>

      {maintenanceServices.length > 0 && (
        <div className="mt-36 desk:mt-44">
          <div data-reveal="up" className="flex flex-col items-center text-center">
            <p className="flex items-center gap-10 text-(length:--min-text) font-bold tracking-[0.2em] text-[#9a6c14] uppercase">
              <span className="h-3 w-24 rounded-full bg-gold-grad" />
              {t("homeServices.maintenance")}
              <span className="h-3 w-24 rounded-full bg-gold-grad" />
            </p>
            <h3 className="mt-6 text-[1.35rem] leading-[1.25] font-bold text-navy desk:text-[1.6rem]">
              {t("homeServices.skilled")}{" "}
              <span className="bg-linear-to-b from-[#f2b92f] to-[#d68f10] bg-clip-text text-transparent">{t("homeServices.oneCall")}</span>
            </h3>
          </div>

          <ul className="mt-20 grid gap-12 sm:grid-cols-2 desk:grid-cols-3 desk:gap-14">
            {maintenanceServices.map((s, i) => (
              <li key={s.slug} data-reveal="up" style={{ "--delay": `${(i % 3) * 110}ms` }}>
                <Link
                  href={`/services/${s.slug}`}
                  className="group card-shadow flex h-full items-center gap-12 overflow-hidden rounded-[1.2rem] border border-b-3 border-navy/5 border-b-gold bg-white p-10 transition duration-300 hover:-translate-y-3 hover:shadow-xl"
                >
                  <span className="relative aspect-square w-84 shrink-0 overflow-hidden rounded-[.9rem] max-[359px]:w-60">
                    <PhotoSlot
                      name={s.image}
                      src={s.cardImageUrl || s.card_image_url}
                      alt={s.title}
                      className="object-cover transition-transform duration-700 group-hover:scale-110"
                      sizes="120px"
                    />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-8">
                      <span className="flex size-28 shrink-0 items-center justify-center rounded-[.6rem] bg-navy text-gold-light transition group-hover:bg-gold group-hover:text-navy-deep max-[359px]:hidden">
                        <Icon name={s.icon} className="size-16" />
                      </span>
                      <span className="title-card min-w-0 font-bold break-words text-navy">{s.title}</span>
                    </span>
                    <span className="copy-sm mt-6 block text-muted">{s.text}</span>
                    <PriceTag service={s} className="mt-8" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div data-reveal="up" className="mt-26 flex justify-center">
        <Link href="/services" className={`${goldButton} ${buttonSize} rounded-full!`}>
          {t("homeServices.viewAll")}
        </Link>
      </div>
    </section>
  );
}
