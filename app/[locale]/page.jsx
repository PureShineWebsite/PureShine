import About from "@/components/About";
import Cleaners from "@/components/Cleaners";
import Hero from "@/components/Hero";
import HowItWorks from "@/components/HowItWorks";
import BookingCta from "@/components/BookingCta";
import Region from "@/components/Region";
import Services from "@/components/Services";
import Stats from "@/components/Stats";
import WhyUs from "@/components/WhyUs";
import { setRequestLocale } from "next-intl/server";
import { getCmsContent } from "@/lib/cms";

export const revalidate = 0;

export default async function HomePage({ params }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const content = await getCmsContent(locale);

  return (
    <>
      <Hero banner={content.banner} />
      <Stats overlap={false} items={content.stats} />
      <About content={content.about} />
      <Cleaners profiles={content.team} />
      <WhyUs />
      <Services items={content.services} />
      <HowItWorks />
      <Region />
      <BookingCta />
    </>
  );
}
