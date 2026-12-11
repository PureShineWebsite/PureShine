import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { services } from "@/lib/site";
import Icon from "./Icon";
import PhotoSlot, { findImage } from "./PhotoSlot";

// Curve photo ka upar-left hissa kaatta hai, isliye har photo ka crop alag
const crop = {
  "about-residential": "object-[85%_center]",
  "about-office": "object-[55%_center]",
  "about-deep": "object-[55%_65%]",
  "about-commercial": "object-[85%_70%]",
};

function ServiceCard({ service, learnMore }) {
  // Is card ki apni photo: public/images/about-<naam>.jpg, na ho to service wali photo
  const aboutPhoto = `about-${service.slug.split("-")[0]}`;
  const photo = findImage(aboutPhoto) ? aboutPhoto : service.image;
  const hasPhoto = Boolean(photo && findImage(photo));

  return (
    <Link
      href={`/services/${service.slug}`}
      className="group relative flex h-full flex-col overflow-hidden rounded-[1.3rem] border border-b-[3px] border-l-[3px] border-gold/30 border-b-gold border-l-gold bg-white shadow-[0_0.8rem_2.2rem_rgb(20_36_80/0.11)] transition duration-300 hover:-translate-y-3 hover:shadow-[0_1.4rem_3rem_rgb(20_36_80/0.18)] sm:min-h-150"
    >
      {/* Photo: phone par upar, bade screen par right side curve ke saath */}
      <span
        className={`relative aspect-16/9 overflow-hidden sm:rtl-mirror sm:absolute sm:inset-y-0 sm:end-0 sm:block sm:aspect-auto sm:w-[38%] sm:[clip-path:url(#serviceCurve)] ${
          hasPhoto ? "block" : "hidden"
        }`}
      >
        {hasPhoto ? (
          <PhotoSlot
            name={photo}
            alt={service.title}
            sizes="(min-width: 980px) 20vw, (min-width: 640px) 38vw, 100vw"
            className={`object-cover transition-transform duration-700 group-hover:scale-110 ${crop[photo] ?? ""}`}
          />
        ) : (
          // Photo aane tak navy design
          <span className="absolute inset-0 flex items-center justify-end bg-linear-to-br from-[#1c448f] to-navy-deep pe-[18%]">
            <Icon
              name={service.icon}
              className="size-70 text-gold-light/80 transition duration-500 group-hover:scale-110"
            />
          </span>
        )}
      </span>

      {/* Photo ke curve par gold line */}
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="rtl-mirror pointer-events-none absolute inset-y-0 end-0 hidden h-full w-[38%] sm:block"
        aria-hidden="true"
      >
        <path
          d="M62 0C34 16 10 55 0 100"
          fill="none"
          stroke="#e5b04a"
          strokeWidth="3"
          vectorEffect="non-scaling-stroke"
        />
      </svg>

      <span className="relative flex flex-1 items-start gap-10 p-16 sm:w-[68%]">
        <span className="flex size-38 shrink-0 items-center justify-center rounded-[.8rem] bg-linear-to-br from-[#15336f] to-navy-deep text-gold-light shadow-md transition duration-300 group-hover:-rotate-6">
          <Icon name={service.icon} className="size-20" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col self-stretch border-s border-gold/50 ps-10">
          <span className="title-card font-bold text-navy">{service.title}</span>
          <span className="copy-sm mt-6 block text-ink/85">{service.intro}</span>
          <span className="mt-auto block pt-12">
            <span className="copy-sm inline-flex items-center gap-8 rounded-full border border-gold bg-white px-14 py-4 font-semibold text-navy transition group-hover:bg-gold-grad">
              {learnMore}
            </span>
          </span>
        </span>
      </span>
    </Link>
  );
}

export default function WhatWeDo({ items = services }) {
  const t = useTranslations("whatWeDo");
  const dash = <span className="h-3 w-30 rounded-full bg-gold-grad" />;

  return (
    <section className="relative isolate mt-10 overflow-hidden bg-linear-to-br from-[#f1f4fc] via-white to-[#f1f4fc] py-30 desk:py-36">
      {/* Photo ko kaatne wala curve */}
      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <clipPath id="serviceCurve" clipPathUnits="objectBoundingBox">
          <path d="M1 0H0.62C0.34 0.16 0.1 0.55 0 1H1Z" />
        </clipPath>
      </svg>

      <div className="wrap">
        <div data-reveal="up" className="flex flex-col items-center text-center">
          <p className="flex items-center gap-12 text-(length:--min-sub) font-bold tracking-[0.25em] text-[#b47f18] uppercase">
            {dash}
            {t("eyebrow")}
            {dash}
          </p>
          <h2 className="mt-6 text-[1.55rem] leading-[1.25] font-bold text-navy desk:text-[2rem]">
            {t("title")}{" "}
            <span className="relative inline-block pb-7">
              <span className="bg-linear-to-b from-[#f2b92f] to-[#d68f10] bg-clip-text text-transparent">{t("highlight")}</span>
              <svg
                viewBox="0 0 300 14"
                preserveAspectRatio="none"
                className="rtl-mirror absolute -end-4 bottom-0 h-6 w-4/5"
                aria-hidden="true"
              >
                <path d="M0 13C70 3 190 0 300 9 190 4 80 6 0 13Z" fill="#e5a422" stroke="#e5a422" />
              </svg>
            </span>
          </h2>
          <p className="copy mt-6 text-muted">{t("text")}</p>
        </div>

        <ul className="mt-20 grid gap-16 min-[72rem]:grid-cols-2">
          {items.map((s, i) => (
            <li key={s.slug} data-reveal="up" style={{ "--delay": `${(i % 2) * 130}ms` }}>
              <ServiceCard service={s} learnMore={t("learnMore")} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
