import { getTranslations, setRequestLocale } from "next-intl/server";
import cleaningKit from "@/public/images/services-hero-kit.png";
import CtaBanner from "@/components/CtaBanner";
import HowItWorks from "@/components/HowItWorks";
import Icon from "@/components/Icon";
import RequestLink from "@/components/RequestLink";
import { CommonTasks, HiringOptions, ServiceFaq } from "@/components/ServiceExtras";
import ServiceShowcase from "@/components/ServiceShowcase";
import ShowcaseHero from "@/components/ShowcaseHero";
import { buttonSize, goldButton, SectionHeading } from "@/components/ui";
import { getCmsContent } from "@/lib/cms";
import { serviceCategory, serviceGroups, site } from "@/lib/site";

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return { title: t("services"), description: t("servicesDescription", { brand: site.brand }) };
}

export const revalidate = 0;

export default async function ServicesPage({ params }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  const features = t.raw("servicesPage.features");
  const { services } = await getCmsContent(locale);

  return (
    <>
      <ShowcaseHero
        crumb={t("servicesPage.crumb")}
        title={t("servicesPage.title")}
        highlight={t("servicesPage.highlight")}
        text={t("servicesPage.text")}
        features={[
          { icon: "shield", label: features[0] },
          { icon: "calendar", label: features[1] },
          { icon: "leaf", label: features[2] },
          { icon: "headset", label: features[3] },
        ]}
        actions={
          <>
            <RequestLink className={`${goldButton} ${buttonSize} gap-8! rounded-full! px-22!`}>
              {t("common.bookService")}
            </RequestLink>
            <a
              href="#our-services"
              className={`${buttonSize} inline-flex items-center gap-8 rounded-full border border-white/60 px-22! font-semibold whitespace-nowrap transition hover:border-gold hover:bg-white/10`}
            >
              <Icon name="playCircle" className="size-17 text-gold-light" />
              {t("common.ourServices")}
            </a>
          </>
        }
        image={cleaningKit}
        imageAlt={t("servicesPage.kitAlt", { brand: site.brand })}
        imageSizes="(min-width: 980px) 38vw, 100vw"
        imageClass="aspect-[1302/1058] max-w-340 mx-auto desk:mx-0 desk:max-w-none desk:top-6 desk:bottom-14 desk:w-[38%]"
        heightClass="desk:min-h-280"
      />

      {serviceGroups.map((group, g) => {
        const items = services.filter((s) => serviceCategory(s) === group.key);
        if (!items.length) return null;
        const cleaning = group.key === "cleaning";
        return (
          <section
            key={group.key}
            id={g === 0 ? "our-services" : group.key}
            className="wrap scroll-mt-60 pt-32 desk:pt-44"
          >
            <SectionHeading
              center
              pill={t(`groups.${group.key}.label`)}
              title={t(cleaning ? "servicesPage.cleaningTitle" : "servicesPage.maintenanceTitle")}
              text={t(cleaning ? "servicesPage.cleaningText" : "servicesPage.maintenanceText")}
            />

            <div className="mt-24 grid gap-22 desk:gap-28">
              {items.map((s, i) => (
                <ServiceShowcase
                  key={s.slug}
                  service={s}
                  number={String(i + 1).padStart(2, "0")}
                  flipped={i % 2 === 1}
                />
              ))}
            </div>
          </section>
        );
      })}

      <HiringOptions />
      <CommonTasks services={services} />
      <HowItWorks />
      <ServiceFaq />
      <CtaBanner />
    </>
  );
}
