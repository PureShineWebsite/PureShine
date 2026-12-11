import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { site } from "@/lib/site";
import Icon from "./Icon";
import { GoldBadge, goldButton } from "./ui";

// Home page ke neeche: booking ka bada CTA. Form ab alag /book page par hai.

// Text messages ke "bookingCta" mein (isi order mein)
const perkIcons = ["shield", "users", "bolt"];
const stepIcons = ["clipboard", "calendar", "check"];

// Halka jhaadu
function Broom() {
  return (
    <svg
      viewBox="0 0 80 96"
      className="pointer-events-none absolute end-0 top-1/2 -z-10 hidden w-70 -translate-y-1/3 text-white/15 desk:block"
      aria-hidden="true"
    >
      <g fill="currentColor">
        <path d="M60 4a4 4 0 0 1 7 4L47 52l-7-3z" />
        <path d="m32 47 22 9c3 1 4 4 3 7l-3 7-35-15 3-4c3-4 6-5 10-4z" />
        <path d="m17 60 35 15-5 17H3c8-8 12-19 14-32z" />
      </g>
    </svg>
  );
}

export default function BookingCta() {
  const t = useTranslations("bookingCta");
  const tc = useTranslations("common");
  const perks = t.raw("perks").map((label, i) => ({ label, icon: perkIcons[i] }));
  const steps = t.raw("steps").map((text, i) => ({ text, icon: stepIcons[i] }));
  return (
    <section id="book" className="wrap pt-24 pb-40 desk:pt-26">
      <div className="card-shadow relative isolate grid gap-26 overflow-hidden rounded-[1.6rem] bg-linear-to-br from-[#0c2b66] via-[#08204f] to-navy-deep px-18 py-24 text-white desk:grid-cols-[minmax(0,1fr)_minmax(0,30rem)] desk:items-center desk:gap-x-40 desk:py-30 desk:ps-34 desk:pe-30">
        <div data-reveal="left" className="relative">
          <Broom />
          <GoldBadge icon="calendar">{t("badge")}</GoldBadge>
          <h2 className="mt-12 text-[1.85rem] leading-[1.22] font-bold text-balance desk:text-[clamp(1.6rem,2.3vw,1.9rem)]">
            {t("book")}{" "}
            <span className="bg-linear-to-b from-[#ffe39a] via-[#f4c85f] to-[#d6992f] bg-clip-text text-transparent">
              {t("highlight")}
            </span>
            <br />
            {t("atYourTime")}
          </h2>
          <p className="copy mt-10 max-w-250 text-white/85">
            {t("text")}
          </p>

          <ul className="mt-20 flex flex-wrap items-center gap-x-18 gap-y-12 desk:gap-x-0 desk:divide-x desk:divide-white/20 rtl:desk:divide-x-reverse">
            {perks.map((p) => (
              <li key={p.icon} className="flex items-center gap-8 desk:px-12 desk:first:ps-0">
                <Icon name={p.icon} className="size-28 text-gold-light" />
                <span className="copy-sm leading-tight font-semibold">
                  {p.label[0]}
                  {p.label[1] && (
                    <>
                      <br />
                      {p.label[1]}
                    </>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div
          data-reveal="right"
          className="relative overflow-hidden rounded-[1.6rem] bg-white px-18 pt-24 pb-22 text-ink shadow-[0_1.4rem_3.6rem_rgb(0_6_26/0.45)] ring-1 ring-gold/40 desk:px-24"
        >
          {/* Upar ki gold patti */}
          <span className="absolute inset-x-0 top-0 h-5 bg-gold-grad" />
          <h3 className="title-card font-bold text-navy">{t("stepsTitle")}</h3>
          <ol className="mt-14 grid gap-10">
            {steps.map((s, i) => (
              <li key={s.text} className="flex items-center gap-12 rounded-[.9rem] bg-[#f5f7fd] px-12 py-10">
                <span className="flex size-32 shrink-0 items-center justify-center rounded-full bg-gold-grad text-navy-deep">
                  <Icon name={s.icon} className="size-15" />
                </span>
                <span className="copy-sm font-semibold text-navy">
                  <span className="text-muted">{i + 1}.</span> {s.text}
                </span>
              </li>
            ))}
          </ol>

          <Link
            href="/book"
            className={`${goldButton} mt-18 h-40 w-full cursor-pointer gap-8! rounded-full! text-[length:max(.99rem,var(--min-text))] shadow-[0_0.6rem_1.6rem_rgb(217_164_59/0.45)]! desk:h-34 desk:text-[length:max(.8rem,var(--min-text))]`}
          >
            {tc("bookNow")}
          </Link>
          <a
            href={`https://wa.me/${site.whatsapp}`}
            target="_blank"
            rel="noopener noreferrer"
            className="copy-sm mt-10 flex items-center justify-center gap-8 rounded-full border border-[#1da851] py-8 font-semibold text-navy transition hover:bg-[#1da851] hover:text-white"
          >
            <Icon name="whatsapp" className="size-15" />
            {t("bookOnWhatsapp")}
          </a>
          <p className="mt-12 text-center text-(length:--min-text) text-muted">
            {tc("alreadyBooked")}{" "}
            <Link
              href="/account"
              className="font-semibold text-navy underline decoration-gold decoration-2 underline-offset-3 transition hover:text-[#b47f18]"
            >
              {tc("seeYourBookings")}
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
