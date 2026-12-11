import { getTranslations, setRequestLocale } from "next-intl/server";
import CleanerProfile from "@/components/CleanerProfile";
import CtaBanner from "@/components/CtaBanner";
import HowItWorks from "@/components/HowItWorks";
import Icon from "@/components/Icon";
import RequestLink from "@/components/RequestLink";
import ShowcaseHero from "@/components/ShowcaseHero";
import { buttonSize, goldButton, GoldBadge, outlineButton, SectionTitle } from "@/components/ui";
import { getCmsContent } from "@/lib/cms";
import { Link } from "@/i18n/navigation";
import { site } from "@/lib/site";

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return { title: t("team"), description: t("teamDescription", { brand: site.brand }) };
}

// Text messages ke "teamPage" mein (isi order mein)
const highlightMeta = [{ icon: "users", staffType: "Both" }, { icon: "calendar" }, { icon: "headset" }];

// Har cleaner card ki photo aur tasks (task ka naam messages ke "teamPage.tasks" mein)
const profiles = {
  woman: {
    photo: "team-woman",
    position: "object-[45%_35%]",
    taskIcons: ["broom", "mop", "pot", "shower", "bed"],
  },
  man: {
    photo: "man-cleaner",
    position: "object-[60%_25%]",
    taskIcons: ["window", "mop", "gear", "building", "trash"],
  },
};

const optionMeta = [
  { icon: "woman", staffType: "Woman Cleaner" },
  { icon: "users", staffType: "Both", featured: true },
  { icon: "man", staffType: "Man Cleaner" },
];

const standardIcons = ["shield", "award", "user", "home", "clipboard", "headset"];

export const revalidate = 0;

export default async function TeamPage({ params }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("teamPage");
  const tc = await getTranslations();
  const highlights = t.raw("highlights").map((h, i) => ({ ...h, ...highlightMeta[i] }));
  const options = t.raw("options").map((o, i) => ({ ...o, ...optionMeta[i] }));
  const standards = t.raw("standards").map((s, i) => ({ ...s, icon: standardIcons[i] }));
  const teamFaqs = t.raw("faqs");
  const taskLabels = t.raw("tasks");
  const tasksFor = (key) =>
    (profiles[key]?.taskIcons ?? []).map((icon, i) => ({ icon, label: taskLabels[key]?.[i] ?? "" }));
  const features = t.raw("features");
  const content = await getCmsContent(locale);
  const { teamPage, services } = content;
  const introWords = teamPage.intro_heading.split(" ");
  const introTitle = introWords.slice(0, -1).join(" ");
  const introHighlight = introWords.slice(-1).join("");

  return (
    <>
      <ShowcaseHero
        crumb={t("crumb")}
        title={teamPage.title}
        highlight={teamPage.highlight}
        text={teamPage.description}
        features={[
          { icon: "shield", label: features[0] },
          { icon: "users", label: features[1] },
          { icon: "award", label: features[2] },
        ]}
        image={teamPage.hero_image_url}
        imageAlt={t("heroAlt", { brand: site.brand })}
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
              {t("whoWeAre")}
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
                  className="group card-shadow flex items-center gap-16 rounded-[1.2rem] border-s-4 border-gold bg-white p-16 transition duration-300 hover:-translate-y-2 hover:shadow-xl"
                >
                  <span className="flex size-48 shrink-0 items-center justify-center rounded-[1rem] bg-linear-to-br from-[#15336f] to-navy-deep text-gold-light">
                    <Icon name={h.icon} className="size-26" />
                  </span>
                  <span className="flex-1">
                    <span className="title-card block font-bold text-navy">{h.title}</span>
                    <span className="copy-sm block text-muted">{h.text}</span>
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
          eyebrow={t("profilesEyebrow")}
          title={t("profilesTitle")}
          highlight={t("profilesHighlight")}
          text={t("profilesText")}
        />

        <div className="mt-22 grid gap-22 desk:gap-26">
          {content.team.map((c, i) => (
            <CleanerProfile
              key={c.key}
              cleaner={c}
              photo={profiles[c.key]?.photo}
              photoSrc={c.imageUrl || c.image_url}
              position={profiles[c.key]?.position}
              tasks={tasksFor(c.key)}
              flipped={i % 2 === 1}
            />
          ))}
        </div>
      </section>

      {/* Kaunsa option chunein */}
      <section className="wrap pt-44 desk:pt-56">
        <SectionTitle eyebrow={t("optionsEyebrow")} title={t("optionsTitle")} highlight={t("optionsHighlight")} />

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
                  {tc("staff.request", { staff: tc(`staff.${o.staffType}`) })}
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
            <GoldBadge icon="shield">{t("standardsBadge")}</GoldBadge>
            <h2 className="mt-12 text-[1.75rem] leading-[1.2] font-bold desk:text-[2.15rem]">
              {t("whatYouCan")} <span className="text-gold-light">{t("expect")}</span>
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
        <SectionTitle eyebrow={t("whereEyebrow")} title={t("whereTitle")} highlight={t("whereHighlight")} />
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
        <SectionTitle eyebrow={tc("common.faq")} title={t("faqTitle")} highlight={t("faqHighlight")} />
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
