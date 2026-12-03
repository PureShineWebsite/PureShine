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
import { site } from "@/lib/site";

export const metadata = {
  title: "Our Services",
  description: `Residential, office, deep and commercial cleaning services from ${site.brand} in Saudi Arabia.`,
};

export const revalidate = 0;

export default async function ServicesPage() {
  const { services } = await getCmsContent();

  return (
    <>
      <ShowcaseHero
        crumb="Services"
        title="Complete Cleaning"
        highlight="Solutions"
        text="Choose the service you need and we will match you with suitable cleaning staff."
        features={[
          { icon: "shield", label: ["Trained &", "Verified Staff"] },
          { icon: "calendar", label: ["Flexible", "Scheduling"] },
          { icon: "leaf", label: ["Safe &", "Eco-Friendly"] },
          { icon: "headset", label: ["Dedicated", "Support"] },
        ]}
        actions={
          <>
            <RequestLink className={`${goldButton} ${buttonSize} gap-8! rounded-full! px-22!`}>
              Get a Free Quote
            </RequestLink>
            <a
              href="#our-services"
              className={`${buttonSize} inline-flex items-center gap-8 rounded-full border border-white/60 px-22! font-semibold whitespace-nowrap transition hover:border-gold hover:bg-white/10`}
            >
              <Icon name="playCircle" className="size-17 text-gold-light" />
              Our Services
            </a>
          </>
        }
        image={cleaningKit}
        imageAlt={`${site.brand} cleaning bucket, spray, cloths and mop`}
        imageSizes="(min-width: 980px) 38vw, 100vw"
        imageClass="aspect-[1302/1058] max-w-340 mx-auto desk:mx-0 desk:max-w-none desk:top-6 desk:bottom-14 desk:w-[38%]"
        heightClass="desk:min-h-280"
      />

      <section id="our-services" className="wrap pt-32 desk:pt-44">
        <SectionHeading
          center
          pill="Our Services"
          title="What can we clean for you?"
          text="Explore cleaning services for homes, offices and commercial spaces."
        />

        <div className="mt-24 grid gap-22 desk:gap-28">
          {services.map((s, i) => (
            <ServiceShowcase key={s.slug} service={s} number={`0${i + 1}`} flipped={i % 2 === 1} />
          ))}
        </div>
      </section>

      <HiringOptions />
      <CommonTasks />
      <HowItWorks />
      <ServiceFaq />
      <CtaBanner />
    </>
  );
}
