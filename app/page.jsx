import About from "@/components/About";
import Cleaners from "@/components/Cleaners";
import Hero from "@/components/Hero";
import HowItWorks from "@/components/HowItWorks";
import QuoteSection from "@/components/QuoteSection";
import Region from "@/components/Region";
import Services from "@/components/Services";
import Stats from "@/components/Stats";
import WhyUs from "@/components/WhyUs";

export default function HomePage() {
  return (
    <>
      <Hero />
      <Stats overlap={false} />
      <About />
      <Cleaners />
      <WhyUs />
      <Services />
      <HowItWorks />
      <Region />
      <QuoteSection />
    </>
  );
}
