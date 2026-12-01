import Link from "next/link";
import building from "@/public/images/about-hero-building.png";
import Commitment from "@/components/Commitment";
import CtaBanner from "@/components/CtaBanner";
import HowItWorks from "@/components/HowItWorks";
import Icon from "@/components/Icon";
import MissionVision from "@/components/MissionVision";
import PhotoSlot from "@/components/PhotoSlot";
import RequestLink from "@/components/RequestLink";
import ShowcaseHero from "@/components/ShowcaseHero";
import Stats from "@/components/Stats";
import { buttonSize, CheckList, goldButton, GoldBadge, outlineButton, SectionTitle } from "@/components/ui";
import WhatWeDo from "@/components/WhatWeDo";
import WhyUs from "@/components/WhyUs";
import { site } from "@/lib/site";

export const metadata = {
  title: "About Us",
  description: `About ${site.brand}, a workforce and cleaning services company in Saudi Arabia.`,
};

const audiences = [
  { icon: "home", title: "Homes & Villas", text: "Everyday upkeep and detailed cleaning for family homes and apartments." },
  { icon: "briefcase", title: "Offices", text: "Clean workstations, meeting rooms and shared areas for your team." },
  { icon: "building", title: "Commercial Buildings", text: "Entrances, corridors and common areas that stay presentable." },
  { icon: "users", title: "Malls & Large Spaces", text: "Cleaning workforce for busy places that need regular attention." },
];

const aboutFaqs = [
  {
    q: `What does ${site.brand} do?`,
    a: `${site.brand} provides female and male cleaning staff for homes, offices and businesses across Saudi Arabia.`,
  },
  {
    q: "Where are you located?",
    a: `Our address is ${site.address.join(", ")}.`,
  },
  {
    q: "Do you only work in one city?",
    a: "We provide cleaning workforce across Saudi Arabia. Mention your city in your request so we can confirm.",
  },
  {
    q: "How can I contact you?",
    a: "Call us, send a WhatsApp message, email us, or fill in the form on our Contact page.",
  },
];

const eyebrow =
  "flex items-center gap-10 text-(length:--min-text) font-bold tracking-[0.2em] text-[#9a6c14] uppercase";
const goldText = "bg-linear-to-b from-[#e8b64a] to-[#b9821f] bg-clip-text text-transparent";
const heading = "mt-8 text-[1.75rem] leading-[1.2] font-bold text-navy desk:text-[2.15rem]";

export default function AboutPage() {
  return (
    <>
      <ShowcaseHero
        crumb="About Us"
        title="About"
        highlight={site.brand}
        text="A trusted workforce and cleaning services company in the Kingdom of Saudi Arabia."
        features={[
          { icon: "shield", label: "Professional Staff" },
          { icon: "award", label: "Reliable Service" },
          { icon: "leaf", label: "Hygienic & Safe" },
        ]}
        image={building}
        imageAlt={`${site.brand} head office building`}
        imageSizes="(min-width: 980px) 46vw, 100vw"
        imageClass="aspect-[1758/830] desk:top-10 desk:bottom-14 desk:w-[46%]"
      />
      {/* Stats cards lehar ke thoda paas */}
      <div className="relative z-20 -mt-14 desk:-mt-20">
        <Stats overlap={false} />
      </div>

      {/* Hum kaun hain */}
      <section className="wrap pt-40 desk:pt-52">
        <div className="grid gap-44 desk:grid-cols-2 desk:items-center desk:gap-48">
          <div data-reveal="left" className="relative">
            <span className="absolute -top-12 -right-8 size-80 bg-[radial-gradient(var(--color-gold)_1.6px,transparent_1.6px)] bg-size-[14px_14px] opacity-60" />
            <span className="absolute -bottom-10 -left-10 h-3/5 w-3/5 rounded-[1.8rem] border-4 border-gold/45" />
            <div className="relative aspect-[1568/915] overflow-hidden rounded-[5.3%/9.1%] shadow-2xl">
              <PhotoSlot name="about-building" alt={`${site.brand} office building`} sizes="(min-width: 980px) 50vw, 100vw" />
            </div>
            <div className="float card-shadow absolute right-10 -bottom-22 flex items-center gap-10 rounded-[1rem] border-l-4 border-gold bg-white py-10 pr-18 pl-12">
              <span className="flex size-34 shrink-0 items-center justify-center rounded-full bg-navy text-gold-light">
                <Icon name="pin" className="size-18" />
              </span>
              <span className="leading-tight">
                <strong className="title-card block font-bold text-navy">Across Saudi Arabia</strong>
                <span className="copy-sm block text-muted">Homes, offices & businesses</span>
              </span>
            </div>
          </div>

          <div data-reveal="right">
            <p className={eyebrow}>
              <span className="h-3 w-24 rounded-full bg-gold-grad" />
              Who We Are
            </p>
            <h2 className={heading}>
              Cleaning staff you can <span className={`${goldText} whitespace-nowrap`}>rely on</span>
            </h2>
            <p className="copy mt-12 text-muted">
              {site.brand} delivers reliable, professional and well-managed cleaning staff for
              residential, commercial and business needs.
            </p>
            <p className="copy mt-8 text-muted">
              Whether you need help at home, in your office or across a large facility, you can
              request a woman cleaner, a man cleaner or both, with flexible hiring options.
            </p>
            <p className="copy mt-8 text-muted">
              Our approach is simple: you share what you need, we arrange suitable staff, and we
              support you once the service starts.
            </p>
            <CheckList
              className="mt-18 sm:grid-cols-2"
              items={["Experienced team", "Trusted company", "Client focused", "Male and female cleaners"]}
            />
            <div className="mt-22 flex flex-wrap gap-10">
              <RequestLink className={`${goldButton} ${buttonSize}`}>
                <Icon name="calendar" className="size-13" />
                Request a Cleaner
              </RequestLink>
              <Link href="/team" className={`${outlineButton} ${buttonSize}`}>
                <Icon name="users" className="size-14" />
                Meet Our Team
              </Link>
            </div>
          </div>
        </div>
      </section>

      <MissionVision />

      <WhatWeDo />

      {/* Hum kiske liye kaam karte hain */}
      <section className="mt-44 bg-linear-to-br from-[#0d2758] via-[#091b45] to-[#040d29] py-44 text-white desk:mt-56 desk:py-52">
        <div className="wrap">
          <div data-reveal="up" className="text-center">
            <GoldBadge icon="users">Who We Serve</GoldBadge>
            <h2 className="mt-12 text-[1.75rem] leading-[1.2] font-bold desk:text-[2.15rem]">
              Built around <span className="text-gold-light">your space</span>
            </h2>
          </div>
          <ul className="mt-26 grid gap-14 sm:grid-cols-2 desk:grid-cols-4 desk:gap-18">
            {audiences.map((a, i) => (
              <li key={a.title} data-reveal="up" style={{ "--delay": `${i * 110}ms` }}>
                <div className="group flex h-full flex-col items-center rounded-[1.2rem] border border-white/12 bg-white/6 p-22 text-center transition duration-300 hover:-translate-y-4 hover:border-gold hover:bg-white/10">
                  <span className="flex size-52 items-center justify-center rounded-full bg-gold/15 text-gold-light transition group-hover:bg-gold group-hover:text-navy-deep">
                    <Icon name={a.icon} className="size-28" />
                  </span>
                  <h3 className="title-card mt-14 font-bold">{a.title}</h3>
                  <p className="copy-sm mt-6 text-white/75">{a.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <Commitment />

      <WhyUs />
      <HowItWorks />

      {/* FAQ */}
      <section className="wrap pt-44 desk:pt-56">
        <SectionTitle eyebrow="FAQ" title="More about" highlight={site.brand} />
        <div className="mx-auto mt-22 grid max-w-420 gap-10">
          {aboutFaqs.map((f, i) => (
            <details
              key={f.q}
              name="about-faq"
              open={i === 0}
              data-reveal="up"
              style={{ "--delay": `${i * 80}ms` }}
              className="group card-shadow rounded-[1.1rem] border border-navy/5 bg-white transition open:border-gold/60 open:bg-[#fffaee]"
            >
              <summary className="copy flex cursor-pointer list-none items-center gap-12 px-16 py-10 font-semibold text-navy [&::-webkit-details-marker]:hidden">
                <span className="flex-1">{f.q}</span>
                <span className="flex size-22 shrink-0 items-center justify-center rounded-full bg-gold/15 text-[#9a6c14] transition duration-300 group-open:rotate-45">
                  <Icon name="plus" className="size-11" />
                </span>
              </summary>
              <p className="copy-sm px-16 pb-12 text-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <CtaBanner />
    </>
  );
}
