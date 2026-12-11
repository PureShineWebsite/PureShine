import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import CtaBanner from "@/components/CtaBanner";
import HowItWorks from "@/components/HowItWorks";
import Icon from "@/components/Icon";
import { findImage } from "@/components/PhotoSlot";
import RequestLink from "@/components/RequestLink";
import ShowcaseHero from "@/components/ShowcaseHero";
import { buttonSize, goldButton } from "@/components/ui";
import { Link } from "@/i18n/navigation";
import { getCmsContent } from "@/lib/cms";
import { discountPercent, formatPrice, isPerUnit, priceOptions, priceTag } from "@/lib/pricing";
import { isMaintenance, serviceCategory, serviceGroups, site, staffTypes, technicianStaff } from "@/lib/site";

export const revalidate = 0;

const findService = async (params) => {
  const { slug, locale } = await params;
  const { services } = await getCmsContent(locale);
  return services.find((s) => s.slug === slug);
};

export async function generateMetadata({ params }) {
  const service = await findService(params);
  return service ? { title: service.title, description: service.intro } : {};
}

// "What's Included" ke har point ka icon (usi order mein jo lib/site.js mein hai)
const includeIcons = {
  "residential-cleaning": ["broom", "mop", "pot", "shower", "bed", "trash"],
  "office-cleaning": ["briefcase", "building", "pot", "shower", "mop", "trash"],
  "deep-cleaning": ["gear", "pot", "shower", "window", "sparkles", "home"],
  "commercial-facilities": ["building", "mop", "window", "shower", "trash", "clock"],
  laundry: ["clipboard", "laundry", "sparkles", "bed", "shower", "home"],
  electrician: ["target", "bolt", "sparkles", "gear", "bolt", "calendar"],
  plumber: ["target", "wrench", "shower", "wrench", "pot", "pot"],
  carpenter: ["gear", "hammer", "bed", "home", "hammer", "diamond"],
  painter: ["roller", "building", "clipboard", "check", "hammer", "sparkles"],
  "ac-technician": ["snowflake", "leaf", "gear", "building", "target", "calendar"],
};

// label / value: messages ke "servicePage" ki keys
const cleaningFacts = [
  { icon: "users", label: "staffType", value: "staffTypeCleaning" },
  { icon: "pin", label: "serviceArea", value: "acrossSaudi" },
  { icon: "calendar", label: "schedule", value: "flexibleOptions" },
  { icon: "whatsapp", label: "booking", value: "requestOnWhatsapp" },
];

const maintenanceFacts = [
  { icon: "gear", label: "staffType", value: "staffTypeMaintenance" },
  ...cleaningFacts.slice(1),
];

const staffIcons = { "Woman Cleaner": "woman", "Man Cleaner": "man", Both: "users" };

function Heading({ eyebrow, title, highlight }) {
  return (
    <div data-reveal="up">
      <p className="flex items-center gap-10 text-(length:--min-text) font-bold tracking-[0.2em] text-[#9a6c14] uppercase">
        <span className="h-3 w-24 rounded-full bg-gold-grad" />
        {eyebrow}
      </p>
      <h2 className="mt-8 text-[1.6rem] leading-[1.25] font-bold text-navy desk:text-[1.75rem]">
        {title}{" "}
        <span className="bg-linear-to-b from-[#e8b64a] to-[#b9821f] bg-clip-text text-transparent">{highlight}</span>
      </h2>
    </div>
  );
}

export default async function ServicePage({ params }) {
  const { slug, locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("servicePage");
  const tc = await getTranslations();
  const content = await getCmsContent(locale);
  const service = content.services.find((item) => item.slug === slug);
  if (!service) notFound();

  const [first, ...rest] = service.title.split(" ");
  const icons = includeIcons[service.slug] ?? [];
  const maintenance = isMaintenance(service);
  const tag = priceTag(service);
  const packages = priceOptions(service);
  // Aakhri fact: price (packages hon to), warna booking ka tareeka
  const facts = [
    ...(maintenance ? maintenanceFacts : cleaningFacts).slice(0, 3).map((f) => ({ ...f, label: t(f.label), value: t(f.value) })),
    tag
      ? {
          icon: "diamond",
          label: tag.startsAt ? tc("price.startsAt") : tc("price.price"),
          value: `${formatPrice(tag.price, locale)}${tag.unit ? ` ${tag.unit}` : ""}`,
        }
      : { icon: "whatsapp", label: tc("price.price"), value: tc("price.onQuote") },
  ];
  const features = t.raw(maintenance ? "featuresMaintenance" : "featuresCleaning");
  const serviceImage = service.heroImageUrl || service.hero_image_url || findImage(service.image);

  return (
    <>
      <ShowcaseHero
        photo
        fullPhoto
        parent={{ label: tc("nav.services"), href: "/services" }}
        crumb={service.title}
        title={first}
        highlight={rest.join(" ")}
        text={service.text}
        features={[
          { icon: maintenance ? "gear" : "users", label: features[0] },
          { icon: "calendar", label: features[1] },
          { icon: "headset", label: features[2] },
        ]}
        actions={
          <>
            <RequestLink service={service.slug} className={`${goldButton} ${buttonSize} gap-8! rounded-full! px-22!`}>
              <Icon name="calendar" className="size-14" />
              {tc("common.requestService")}
            </RequestLink>
            <a
              href={`https://wa.me/${site.whatsapp}`}
              target="_blank"
              rel="noopener noreferrer"
              className={`${buttonSize} inline-flex items-center gap-8 rounded-full border border-white/60 px-22! font-semibold whitespace-nowrap transition hover:border-gold hover:bg-white/10`}
            >
              <Icon name="whatsapp" className="size-15 text-gold-light" />
              {tc("common.whatsapp")}
            </a>
          </>
        }
        image={serviceImage ?? "/skyline.svg"}
        imageAlt={service.title}
        imageSizes="(min-width: 980px) 52vw, 100vw"
        photoStyle={service.photoPosition ? { objectPosition: service.photoPosition } : undefined}
      />

      {/* Ek nazar mein */}
      <section className="wrap relative z-10 pt-8 desk:pt-10">
        <ul className="grid grid-cols-2 gap-10 desk:grid-cols-4 desk:gap-16">
          {facts.map((f, i) => (
            <li key={f.label} className="rise" style={{ "--delay": `${300 + i * 100}ms` }}>
              <div className="group card-shadow flex h-full flex-col items-center gap-10 rounded-[1.2rem] border border-b-4 border-navy/5 border-b-gold bg-white px-10 py-16 text-center transition duration-300 hover:-translate-y-3 hover:shadow-xl desk:flex-row desk:gap-12 desk:px-14 desk:text-left">
                <span className="flex size-40 shrink-0 items-center justify-center rounded-[1rem] bg-linear-to-br from-[#15336f] to-navy-deep text-gold-light shadow-md transition duration-300 group-hover:-rotate-6">
                  <Icon name={f.icon} className="size-22" />
                </span>
                <span className="min-w-0 leading-tight">
                  <span className="block text-(length:--min-text) font-medium text-muted">{f.label}</span>
                  <strong className="copy-sm mt-2 block leading-snug! font-bold text-navy">{f.value}</strong>
                </span>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="wrap pt-40 desk:pt-48">
        <div className="grid gap-36 desk:grid-cols-[1.9fr_1fr] desk:gap-30">
          <div>
            <Heading eyebrow={t("overview")} title={t("aboutThis")} highlight={t("service")} />
            <p data-reveal="up" className="copy mt-12 text-muted">
              {service.intro}
            </p>

            {packages.length > 0 && (
              <div className="mt-32">
                <Heading eyebrow={t("prices")} title={t("packagesAnd")} highlight={t("pricesHighlight")} />
                <ul className="mt-18 grid gap-12 sm:grid-cols-2">
                  {packages.map((o, i) => {
                    const off = discountPercent(o);
                    return (
                      <li key={o.id} data-reveal="up" style={{ "--delay": `${(i % 2) * 110}ms` }}>
                        <div className="card-shadow flex h-full flex-col gap-8 rounded-[1.1rem] border border-navy/5 bg-white p-16 transition duration-300 hover:border-gold hover:shadow-xl">
                          <div className="flex items-start justify-between gap-10">
                            <h3 className="copy font-bold text-navy">{o.name}</h3>
                            {off > 0 && (
                              <span className="shrink-0 rounded-full bg-[#e6f6ec] px-8 py-1 text-(length:--min-text) font-bold text-[#1a7f3c]">
                                {tc("price.off", { off })}
                              </span>
                            )}
                          </div>
                          <p className="flex flex-wrap items-baseline gap-x-8">
                            <strong className="title-card text-navy">{formatPrice(o.price, locale)}</strong>
                            {isPerUnit(o) && <span className="copy-sm text-muted">{o.unit}</span>}
                            {o.mrp && <s className="copy-sm text-muted">{formatPrice(o.mrp, locale)}</s>}
                          </p>
                          {(o.duration || o.note) && (
                            <p className="copy-sm text-muted">{[o.duration, o.note].filter(Boolean).join(" · ")}</p>
                          )}
                          <RequestLink
                            service={service.slug}
                            option={o.id}
                            className={`${goldButton} copy-sm mt-auto self-start rounded-full! px-18 py-6`}
                          >
                            {t("bookThis")}
                          </RequestLink>
                        </div>
                      </li>
                    );
                  })}
                </ul>
                <p data-reveal="up" className="copy-sm mt-12 text-muted">{t("vatNote")}</p>
              </div>
            )}

            <div className="mt-32">
              <Heading eyebrow={t("tasks")} title={t("whats")} highlight={t("included")} />
              <ul className="mt-18 grid gap-12 sm:grid-cols-2">
                {service.includes.map((item, i) => (
                  <li key={item} data-reveal="up" style={{ "--delay": `${(i % 2) * 110}ms` }}>
                    <div className="group card-shadow relative flex h-full items-center gap-14 overflow-hidden rounded-[1.1rem] border border-navy/5 bg-white p-16 transition duration-300 hover:-translate-y-2 hover:border-gold hover:shadow-xl">
                      <span className="flex size-44 shrink-0 items-center justify-center rounded-[1rem] bg-gold/15 text-[#b47f18] transition duration-300 group-hover:bg-navy group-hover:text-gold-light">
                        <Icon name={icons[i] ?? "check"} className="size-24" />
                      </span>
                      <span className="copy-sm relative z-10 flex-1 font-semibold text-navy">{item}</span>
                      {/* Peeche halka number */}
                      <span className="pointer-events-none absolute end-10 bottom-4 text-[2rem] leading-none font-bold text-navy/5">
                        0{i + 1}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
              <p data-reveal="up" className="copy-sm mt-14 flex items-start gap-10 rounded-[1rem] bg-[#fff6e0] p-14 font-medium text-navy">
                <Icon name="clipboard" className="mt-1 size-18 text-[#b47f18]" />
                {t("exactTasks")}
              </p>
            </div>

            <div className="mt-32">
              <Heading eyebrow={t("suitablePlaces")} title={t("ideal")} highlight={t("for")} />
              <ul className="mt-18 grid grid-cols-2 gap-12 min-[72rem]:grid-cols-4">
                {service.idealFor.map((place, i) => (
                  <li key={place} data-reveal="zoom" style={{ "--delay": `${i * 90}ms` }}>
                    <div className="group flex h-full flex-col items-center gap-10 rounded-[1.1rem] border border-gold/35 bg-linear-to-b from-white to-[#fff6e0] px-8 py-16 text-center transition duration-300 hover:-translate-y-3 hover:border-gold hover:shadow-lg">
                      <span className="flex size-40 items-center justify-center rounded-full bg-navy text-gold-light transition group-hover:bg-gold group-hover:text-navy-deep">
                        <Icon name={service.icon} className="size-20" />
                      </span>
                      <span className="copy-sm leading-snug! font-semibold text-navy">{place}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <aside className="flex flex-col gap-18 desk:sticky desk:top-66 desk:self-start">
            <div data-reveal="right" className="relative overflow-hidden rounded-[1.4rem] bg-linear-to-br from-[#0c2b66] to-navy-deep p-20 text-white shadow-xl">
              <span className="absolute inset-x-0 top-0 h-5 bg-gold-grad" />
              <span className="absolute -end-40 -top-40 size-120 rounded-full bg-gold/12 blur-2xl" />
              <h2 className="title-card relative mt-4 font-bold">
                {t("requestThis")} <span className="text-gold-light">{t("service")}</span>
              </h2>
              <p className="copy-sm relative mt-4 text-white/80">
                {maintenance ? t("maintenanceHint") : t("cleaningHint")}
              </p>

              <div className="relative mt-14 grid gap-10">
                {(maintenance ? [technicianStaff] : staffTypes).map((staff) => (
                  <RequestLink
                    key={staff}
                    service={service.slug}
                    staffType={maintenance ? undefined : staff}
                    className="group flex items-center gap-10 rounded-[1rem] border border-white/15 bg-white/6 p-10 transition duration-300 hover:border-gold hover:bg-white/12"
                  >
                    <span className="flex size-36 shrink-0 items-center justify-center rounded-[.8rem] bg-gold-grad text-navy-deep">
                      <Icon name={maintenance ? service.icon : staffIcons[staff]} className="size-20" />
                    </span>
                    <span className="copy-sm min-w-0 flex-1 leading-snug! font-semibold desk:whitespace-nowrap">
                      {maintenance ? t("requestNamed", { service: service.title }) : staff === "Both" ? tc("staff.womanAndMan") : tc(`staff.${staff}`)}
                    </span>
                    <span className="rounded-full border border-gold/60 px-8 py-2 text-(length:--min-text) font-semibold desk:hidden min-[72rem]:inline-block text-gold-light transition group-hover:bg-gold group-hover:text-navy-deep">
                      {t("select")}
                    </span>
                  </RequestLink>
                ))}
              </div>

              <div className="relative mt-16 grid gap-8 border-t border-white/12 pt-16">
                <a
                  href={`https://wa.me/${site.whatsapp}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="copy-sm flex items-center justify-center gap-8 rounded-full bg-[#1da851] py-7 font-semibold transition hover:bg-[#178a42]"
                >
                  <Icon name="whatsapp" className="size-15" />
                  {tc("common.whatsappUs")}
                </a>
                <a
                  href={`tel:${site.phone.replace(/\s/g, "")}`}
                  className="copy-sm flex items-center justify-center gap-8 rounded-full border border-white/40 py-7 font-semibold transition hover:border-gold hover:text-gold-light"
                >
                  <Icon name="phone" className="size-13" />
                  <span dir="ltr">{site.phone}</span>
                </a>
              </div>
            </div>

            <nav data-reveal="right" aria-label={tc("nav.services")} className="card-shadow rounded-[1.4rem] border border-navy/5 bg-white p-14">
              <h2 className="title-card px-6 pt-4 pb-12 font-bold text-navy">{t("allServices")}</h2>
              {serviceGroups.map((group) => {
                const groupItems = content.services.filter((s) => serviceCategory(s) === group.key);
                if (!groupItems.length) return null;
                return (
                  <div key={group.key} className="mt-4 first-of-type:mt-0">
                    <p className="px-6 pt-8 pb-6 text-(length:--min-text) font-bold tracking-[0.15em] text-[#9a6c14] uppercase">
                      {tc(`groups.${group.key}.short`)}
                    </p>
                    <ul className="grid gap-6">
                      {groupItems.map((s) => {
                        const current = s.slug === service.slug;
                        return (
                          <li key={s.slug}>
                            <Link
                              href={`/services/${s.slug}`}
                              aria-current={current ? "page" : undefined}
                              className={`group flex items-center gap-10 rounded-[.9rem] p-6 transition ${
                                current ? "bg-navy text-white shadow-md" : "text-navy hover:bg-gold/12"
                              }`}
                            >
                              <span
                                className={`flex size-32 shrink-0 items-center justify-center rounded-[.7rem] transition ${
                                  current ? "bg-gold-grad text-navy-deep" : "bg-gold/15 text-[#b47f18] group-hover:bg-gold group-hover:text-navy-deep"
                                }`}
                              >
                                <Icon name={s.icon} className="size-17" />
                              </span>
                              <span className="copy-sm flex-1 leading-snug! font-semibold">{s.title}</span>
                              <Icon name="chevron" className="size-11 -rotate-90 opacity-60 rtl:rotate-90" />
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })}
            </nav>
          </aside>
        </div>
      </section>

      <HowItWorks />
      <CtaBanner />
    </>
  );
}
