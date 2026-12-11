import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import Icon from "./Icon";
import PhotoSlot from "./PhotoSlot";
import PriceTag from "./PriceTag";
import RequestLink from "./RequestLink";
import { buttonSize, goldButton, outlineButton } from "./ui";

// Services page par ek service ka bada card. flipped: photo right side mein
export default function ServiceShowcase({ service, number, flipped = false }) {
  const t = useTranslations();
  return (
    <article
      className={`group card-shadow grid overflow-hidden rounded-[1.6rem] border border-navy/5 bg-white transition-shadow duration-300 hover:shadow-2xl ${
        flipped ? "desk:grid-cols-[1.15fr_1fr]" : "desk:grid-cols-[1fr_1.15fr]"
      }`}
    >
      <div
        data-reveal={flipped ? "right" : "left"}
        className={`relative aspect-16/10 overflow-hidden desk:aspect-auto desk:min-h-260 ${flipped ? "desk:order-2" : ""}`}
      >
        <PhotoSlot
          name={service.image}
          src={service.cardImageUrl || service.card_image_url}
          alt={service.title}
          sizes="(min-width: 980px) 50vw, 100vw"
          className="object-cover transition-transform duration-700 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-linear-to-t from-navy-deep/35 via-transparent to-transparent" />

        {/* Service number */}
        <span
          className={`absolute top-14 flex size-46 items-center justify-center rounded-[1rem] border border-gold/70 bg-navy-deep/85 text-[1.25rem] font-bold text-gold-light shadow-lg backdrop-blur-sm ${
            flipped ? "end-14" : "start-14"
          }`}
        >
          {number}
        </span>

        {/* Photo ka curve wala kinara, gold line ke saath */}
        <svg
          viewBox="0 0 40 300"
          preserveAspectRatio="none"
          className={`rtl-mirror pointer-events-none absolute inset-y-0 hidden h-full w-40 desk:block ${
            flipped ? "start-0 -scale-x-100" : "end-0"
          }`}
          aria-hidden="true"
        >
          <path d="M40 0H8C28 40 38 90 36 140S16 250 6 300H40Z" fill="#fff" />
          <path
            d="M8 0C28 40 38 90 36 140S16 250 6 300"
            fill="none"
            stroke="#e5b04a"
            strokeWidth="5"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </div>

      <div data-reveal="up" className="relative isolate flex flex-col justify-center p-18 desk:px-28 desk:py-22">
        {/* Neeche kone ki halki cream lehar */}
        <svg
          viewBox="0 0 200 80"
          preserveAspectRatio="none"
          className={`rtl-mirror pointer-events-none absolute end-0 bottom-0 -z-10 h-60 w-1/2 ${
            flipped ? "desk:end-auto desk:start-0 desk:-scale-x-100" : ""
          }`}
          aria-hidden="true"
        >
          <path d="M200 0C170 50 100 74 0 80H200Z" fill="#fdf3da" />
        </svg>

        <div className="flex items-center gap-14">
          <span className="flex size-48 shrink-0 items-center justify-center rounded-[1.1rem] bg-linear-to-br from-[#15336f] to-navy-deep text-gold-light shadow-lg transition duration-300 group-hover:-rotate-6">
            <Icon name={service.icon} className="size-26" />
          </span>
          <div>
            <h2 className="title-section font-bold text-navy">{service.title}</h2>
            <p className="copy-sm font-semibold text-[#9a6c14]">{service.text}</p>
          </div>
        </div>

        <PriceTag service={service} className="mt-10" />

        <p className="copy-sm mt-14 text-muted">{service.intro}</p>

        <ul className="mt-14 grid gap-8 sm:grid-cols-2">
          {service.includes.slice(0, 4).map((item) => (
            <li
              key={item}
              className="copy-sm flex items-center gap-8 rounded-[.8rem] border border-gold/25 bg-[#fff9eb] px-10 py-6 leading-snug! font-medium text-navy"
            >
              <span className="flex size-15 shrink-0 items-center justify-center rounded-full bg-gold-grad text-navy-deep">
                <Icon name="tick" className="size-9" />
              </span>
              {item}
            </li>
          ))}
        </ul>

        <div className="mt-14 flex flex-wrap items-center gap-6">
          <span className="copy-sm me-4 font-bold text-navy">{t("showcase.idealFor")}</span>
          {service.idealFor.map((place) => (
            <span key={place} className="copy-sm rounded-full bg-navy/6 px-12 py-1 font-medium text-navy">
              {place}
            </span>
          ))}
        </div>

        <div className="mt-18 flex flex-wrap gap-12">
          <RequestLink service={service.slug} className={`${goldButton} ${buttonSize} gap-8! rounded-full! px-22!`}>
            <Icon name="calendar" className="size-14" />
            {t("common.requestService")}
          </RequestLink>
          <Link
            href={`/services/${service.slug}`}
            className={`${outlineButton} ${buttonSize} gap-8! rounded-full! bg-white px-22!`}
          >
            <Icon name="eye" className="size-15" />
            {t("showcase.viewDetails")}
          </Link>
        </div>
      </div>
    </article>
  );
}
