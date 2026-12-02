import Link from "next/link";
import CleanerProfile from "@/components/CleanerProfile";
import CtaBanner from "@/components/CtaBanner";
import HowItWorks from "@/components/HowItWorks";
import Icon from "@/components/Icon";
import RequestLink from "@/components/RequestLink";
import ShowcaseHero from "@/components/ShowcaseHero";
import { buttonSize, goldButton, GoldBadge, outlineButton, SectionTitle } from "@/components/ui";
import { getCmsContent } from "@/lib/cms";
import { site } from "@/lib/site";

export const metadata = {
  title: "Our Team",
  description: `Male and female cleaning staff from ${site.brand} for homes, offices and businesses in Saudi Arabia.`,
};

const highlights = [
  { icon: "users", title: "Woman & Man Cleaners", text: "Choose one, or request both together.", staffType: "Both" },
  { icon: "calendar", title: "Flexible Hiring", text: "Tell us the schedule that works for you." },
  { icon: "headset", title: "Ongoing Support", text: "We stay in touch after your service starts." },
];

// Har cleaner card ki photo aur tasks
const profiles = {
  woman: {
    photo: "team-woman",
    position: "object-[45%_35%]",
    tasks: [
      { icon: "broom", label: "Dusting & wiping" },
      { icon: "mop", label: "Floor mopping" },
      { icon: "pot", label: "Kitchen cleaning" },
      { icon: "shower", label: "Bathroom cleaning" },
      { icon: "bed", label: "Tidying rooms" },
    ],
  },
  man: {
    photo: "man-cleaner",
    position: "object-[60%_25%]",
    tasks: [
      { icon: "window", label: "Glass & windows" },
      { icon: "mop", label: "Floor scrubbing" },
      { icon: "gear", label: "Machine cleaning" },
      { icon: "building", label: "Common areas" },
      { icon: "trash", label: "Waste handling" },
    ],
  },
};

const options = [
  {
    icon: "woman",
    title: "Woman Cleaner",
    staffType: "Woman Cleaner",
    points: ["Family homes and apartments", "Offices that prefer female staff", "Day-to-day tidying and upkeep"],
  },
  {
    icon: "users",
    title: "Both Together",
    staffType: "Both",
    featured: true,
    points: ["Larger homes and villas", "Busy offices and facilities", "Deep cleaning work"],
  },
  {
    icon: "man",
    title: "Man Cleaner",
    staffType: "Man Cleaner",
    points: ["Offices and business premises", "Commercial buildings", "Floor and glass work"],
  },
];

const standards = [
  { icon: "shield", title: "Verified Staff", text: "Verified team members for your home or business." },
  { icon: "award", title: "Trained Staff", text: "Staff trained to carry out cleaning work professionally." },
  { icon: "user", title: "Professional Look", text: "Uniformed and presentable on your premises." },
  { icon: "home", title: "Respect for Your Space", text: "Care for your rooms, belongings and daily routine." },
  { icon: "clipboard", title: "Clear Requirements", text: "Your needs are noted before the service starts." },
  { icon: "headset", title: "Dedicated Support", text: "Ongoing support after your service starts." },
];

const teamFaqs = [
  {
    q: "Can I request only a woman cleaner?",
    a: "Yes. Select Woman Cleaner as the staff type when you send your request.",
  },
  {
    q: "Can I request a woman and a man cleaner together?",
    a: "Yes. Select Both as the staff type and describe the work in your request.",
  },
  {
    q: "What should I mention in my request?",
    a: "The service you need, the staff type, your city, the size of the place and how often you need help.",
  },
  {
    q: "Can I choose the schedule?",
    a: "Hiring options are flexible. Mention your preferred days and timing so our team can confirm them.",
  },
  {
    q: "Who provides cleaning equipment and supplies?",
    a: "Tell us what you already have, and confirm equipment and supplies with our team before the service starts.",
  },
];

export const revalidate = 0;

export default async function TeamPage() {
  const content = await getCmsContent();
  const { teamPage, services } = content;
  const introWords = teamPage.intro_heading.split(" ");
  const introTitle = introWords.slice(0, -1).join(" ");
  const introHighlight = introWords.slice(-1).join("");

  return (
    <>
      <ShowcaseHero
        crumb="Our Team"
        title={teamPage.title}
        highlight={teamPage.highlight}
        text={teamPage.description}
        features={[
          { icon: "shield", label: "Trained & Verified" },
          { icon: "users", label: "Male & Female Staff" },
          { icon: "award", label: "Reliable & Professional" },
        ]}
        image={teamPage.hero_image_url}
        imageAlt={`${site.brand} cleaning team in uniform`}
        imageSizes="(min-width: 980px) 42vw, 100vw"
        imageClass="aspect-[1500/1043] desk:top-6 desk:bottom-0 desk:w-[42%]"
        heightClass="desk:min-h-260"
      />

      {/* Intro: team ke baare mein */}
      <section className="wrap pt-24 desk:pt-28">
        <div className="grid items-start gap-30 desk:grid-cols-2 desk:gap-48">
          <div data-reveal="left" className="desk:pt-10">
            <p className="flex items-center gap-10 text-(length:--min-text) font-bold tracking-[0.2em] text-[#9a6c14] uppercase">
              <span className="h-3 w-24 rounded-full bg-gold-grad" />
              Who We Are
            </p>
            <h2 className="mt-8 text-[1.75rem] leading-[1.2] font-bold text-navy desk:text-[2.15rem]">
              {introTitle}{" "}
              <span className="bg-linear-to-b from-[#e8b64a] to-[#b9821f] bg-clip-text text-transparent">
                {introHighlight}
              </span>
            </h2>
            {teamPage.intro_paragraphs.map((paragraph) => (
              <p key={paragraph} className="copy mt-8 text-muted">
                {paragraph}
              </p>
            ))}
          </div>

          <ul data-reveal="right" className="grid gap-14">
            {highlights.map((h) => (
              <li key={h.title}>
                <RequestLink
                  staffType={h.staffType}
                  className="group card-shadow flex items-center gap-16 rounded-[1.2rem] border-l-4 border-gold bg-white p-16 transition duration-300 hover:-translate-y-2 hover:shadow-xl"
                >
                  <span className="flex size-48 shrink-0 items-center justify-center rounded-[1rem] bg-linear-to-br from-[#15336f] to-navy-deep text-gold-light">
                    <Icon name={h.icon} className="size-26" />
                  </span>
                  <span className="flex-1">
                    <span className="title-card block font-bold text-navy">{h.title}</span>
                    <span className="copy-sm block text-muted">{h.text}</span>
                  </span>
                  <span className="flex size-32 shrink-0 items-center justify-center rounded-full border border-gold text-[#b47f18] transition group-hover:bg-gold group-hover:text-navy-deep">
                    <Icon name="arrow" className="size-14" />
                  </span>
                </RequestLink>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Dono profiles detail mein */}
      <section className="wrap pt-44 desk:pt-56">
        <SectionTitle
          eyebrow="Our Team"
          title="Get to know our"
          highlight="Cleaners"
          text="See where each option helps and the tasks you can ask for."
        />

        <div className="mt-22 grid gap-22 desk:gap-26">
          {content.team.map((c, i) => (
            <CleanerProfile
              key={c.key}
              cleaner={c}
              photo={profiles[c.key]?.photo}
              photoSrc={c.imageUrl || c.image_url}
              position={profiles[c.key]?.position}
              tasks={profiles[c.key]?.tasks || []}
              flipped={i % 2 === 1}
            />
          ))}
        </div>
      </section>

      {/* Kaunsa option chunein */}
      <section className="wrap pt-44 desk:pt-56">
        <SectionTitle eyebrow="Choose Your Option" title="Which one is right for" highlight="you?" />

        <ul className="mt-30 grid items-stretch gap-18 desk:grid-cols-3">
          {options.map((o, i) => (
            <li key={o.title} data-reveal="up" style={{ "--delay": `${i * 130}ms` }}>
              <div
                className={`card-shadow flex h-full flex-col items-center rounded-[1.4rem] p-24 text-center transition duration-300 hover:-translate-y-4 ${
                  o.featured
                    ? "border-2 border-gold bg-linear-to-br from-[#0c2b66] to-navy-deep text-white"
                    : "border border-navy/5 bg-white"
                }`}
              >
                <span
                  className={`flex size-60 items-center justify-center rounded-full ${o.featured ? "bg-gold-grad text-navy-deep" : "bg-gold/15 text-[#b47f18]"}`}
                >
                  <Icon name={o.icon} className="size-32" />
                </span>
                <h3 className={`title-card mt-14 font-bold ${o.featured ? "text-gold-light" : "text-navy"}`}>{o.title}</h3>
                <ul className="mt-14 mb-22 grid w-full">
                  {o.points.map((point) => (
                    <li
                      key={point}
                      className={`copy-sm border-t py-9 ${o.featured ? "border-white/15 text-white/85" : "border-navy/10 text-muted"}`}
                    >
                      {point}
                    </li>
                  ))}
                </ul>
                <RequestLink
                  staffType={o.staffType}
                  className={`${o.featured ? goldButton : outlineButton} ${buttonSize} mt-auto w-full rounded-full!`}
                >
                  Request {o.staffType}
                </RequestLink>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Standards */}
      <section className="mt-44 bg-linear-to-br from-[#0d2758] via-[#091b45] to-[#040d29] py-44 text-white desk:mt-56 desk:py-52">
        <div className="wrap">
          <div data-reveal="up" className="text-center">
            <GoldBadge icon="shield">Our Standards</GoldBadge>
            <h2 className="mt-12 text-[1.75rem] leading-[1.2] font-bold desk:text-[2.15rem]">
              What you can <span className="text-gold-light">expect</span>
            </h2>
          </div>
          <ul className="mt-26 grid gap-14 sm:grid-cols-2 desk:grid-cols-3 desk:gap-18">
            {standards.map((s, i) => (
              <li key={s.title} data-reveal="up" style={{ "--delay": `${(i % 3) * 120}ms` }}>
                <div className="group flex h-full items-start gap-14 rounded-[1.2rem] border border-white/12 bg-white/6 p-20 transition duration-300 hover:-translate-y-3 hover:border-gold hover:bg-white/10">
                  <span className="flex size-44 shrink-0 items-center justify-center rounded-[1rem] bg-gold/15 text-gold-light transition group-hover:bg-gold group-hover:text-navy-deep">
                    <Icon name={s.icon} className="size-24" />
                  </span>
                  <span>
                    <h3 className="title-card font-bold">{s.title}</h3>
                    <p className="copy-sm mt-4 text-white/75">{s.text}</p>
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Team kin kaamon mein madad karti hai */}
      <section className="wrap pt-44 desk:pt-56">
        <SectionTitle eyebrow="Where We Work" title="Our team can help with" highlight="these services" />
        <ul className="mt-26 grid grid-cols-2 gap-12 desk:grid-cols-4 desk:gap-18">
          {services.map((s, i) => (
            <li key={s.slug} data-reveal="up" style={{ "--delay": `${i * 110}ms` }}>
              <Link
                href={`/services/${s.slug}`}
                className="group card-shadow flex h-full flex-col items-center rounded-[1.2rem] border border-navy/5 bg-white px-12 py-22 text-center transition duration-300 hover:-translate-y-4 hover:border-gold hover:shadow-xl"
              >
                <span className="flex size-52 items-center justify-center rounded-full bg-gold/15 text-[#b47f18] transition duration-300 group-hover:bg-navy group-hover:text-gold-light">
                  <Icon name={s.icon} className="size-28" />
                </span>
                <span className="title-card mt-14 font-bold text-navy">{s.title}</span>
                <span className="copy-sm mt-6 text-muted">{s.text}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <HowItWorks />

      {/* Team FAQ */}
      <section className="wrap pt-44 desk:pt-56">
        <SectionTitle eyebrow="FAQ" title="Questions about our" highlight="team" />
        <div className="mx-auto mt-26 grid max-w-520 gap-12">
          {teamFaqs.map((f, i) => (
            <details
              key={f.q}
              name="team-faq"
              open={i === 0}
              data-reveal="up"
              style={{ "--delay": `${i * 80}ms` }}
              className="group card-shadow rounded-[1.1rem] border border-navy/5 bg-white transition open:border-gold/60 open:bg-[#fffaee]"
            >
              <summary className="copy flex cursor-pointer list-none items-center gap-12 px-16 py-14 font-semibold text-navy [&::-webkit-details-marker]:hidden">
                <span className="flex-1">{f.q}</span>
                <span className="flex size-26 shrink-0 items-center justify-center rounded-full bg-gold/15 text-[#9a6c14] transition duration-300 group-open:rotate-45">
                  <Icon name="plus" className="size-13" />
                </span>
              </summary>
              <p className="copy-sm px-16 pb-16 text-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <CtaBanner />
    </>
  );
}
