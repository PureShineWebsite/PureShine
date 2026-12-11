import { useTranslations } from "next-intl";
import { hiringPlans, site } from "@/lib/site";
import Icon from "./Icon";
import RequestLink from "./RequestLink";
import { buttonSize, goldButton, GoldBadge, outlineButton, SectionTitle } from "./ui";

// Services page ke extra sections

// Task ka naam messages ke "serviceExtras.tasks" mein (isi order mein); service = slug
const tasks = [
  { icon: "broom", service: "residential-cleaning" },
  { icon: "mop", service: "residential-cleaning" },
  { icon: "pot", service: "residential-cleaning" },
  { icon: "shower", service: "residential-cleaning" },
  { icon: "window", service: "deep-cleaning" },
  { icon: "gear", service: "deep-cleaning" },
  { icon: "building", service: "commercial-facilities" },
  { icon: "trash", service: "office-cleaning" },
];

export function HiringOptions() {
  const t = useTranslations();
  // plan.title (English) URL mein jata hai; dikhne wala text messages ke "plans" se
  const plans = t.raw("plans");
  return (
    <section className="wrap pt-44 desk:pt-52">
      <SectionTitle
        eyebrow={t("serviceExtras.hiringEyebrow")}
        title={t("serviceExtras.hiringTitle")}
        highlight={t("serviceExtras.hiringHighlight")}
        text={t("serviceExtras.hiringText")}
      />
      <ul className="mt-26 grid gap-16 desk:grid-cols-3">
        {hiringPlans.map((plan, i) => (
          <li key={plan.title} data-reveal="up" style={{ "--delay": `${i * 130}ms` }}>
            <div className="group card-shadow relative flex h-full flex-col overflow-hidden rounded-[1.4rem] border border-b-4 border-gold/30 border-b-gold bg-linear-to-b from-white to-[#fff8ea] p-22 transition duration-300 hover:-translate-y-4 hover:shadow-2xl">
              <span className="absolute -end-30 -top-30 size-80 rounded-full bg-gold/12 transition duration-500 group-hover:scale-150" />
              <div className="relative flex items-center gap-14">
                <span className="flex size-48 shrink-0 items-center justify-center rounded-[1.1rem] bg-linear-to-br from-[#15336f] to-navy-deep text-gold-light shadow-lg transition duration-300 group-hover:-rotate-6">
                  <Icon name={plan.icon} className="size-26" />
                </span>
                <h3 className="title-card font-bold text-navy">{plans[i]?.title ?? plan.title}</h3>
              </div>
              <p className="copy-sm relative mt-14 text-muted">{plans[i]?.text ?? plan.text}</p>
              <ul className="relative mt-12 mb-18 grid">
                {(plans[i]?.points ?? plan.points).map((point) => (
                  <li key={point} className="copy-sm flex items-center gap-8 border-t border-navy/10 py-7 font-medium text-navy">
                    <span className="flex size-15 shrink-0 items-center justify-center rounded-full bg-gold-grad text-navy-deep">
                      <Icon name="tick" className="size-9" />
                    </span>
                    {point}
                  </li>
                ))}
              </ul>
              <RequestLink plan={plan.title} className={`${goldButton} ${buttonSize} relative mt-auto gap-8! rounded-full!`}>
                <Icon name="calendar" className="size-14" />
                {t("serviceExtras.chooseOption")}
              </RequestLink>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function CommonTasks({ services = [] }) {
  const t = useTranslations("serviceExtras");
  const labels = t.raw("tasks");
  const serviceTitle = (slug) => services.find((s) => s.slug === slug)?.title ?? "";
  return (
    <section className="mt-44 bg-linear-to-br from-[#0d2758] via-[#091b45] to-[#040d29] py-40 text-white desk:mt-52 desk:py-48">
      <div className="wrap">
        <div data-reveal="up" className="text-center">
          <GoldBadge icon="clipboard">{t("tasksBadge")}</GoldBadge>
          <h2 className="mt-12 text-[1.75rem] leading-[1.2] font-bold desk:text-[2.15rem]">
            {t("tasksTitle")} <span className="text-gold-light">{t("tasksHighlight")}</span>
          </h2>
          <p className="copy mt-8 text-white/80">{t("tasksText")}</p>
        </div>
        <ul className="mt-24 grid grid-cols-2 gap-12 desk:grid-cols-4 desk:gap-16">
          {tasks.map((task, i) => (
            <li key={labels[i]} data-reveal="up" style={{ "--delay": `${(i % 4) * 100}ms` }}>
              <RequestLink
                service={task.service}
                className="group flex h-full flex-col items-center rounded-[1.2rem] border border-white/12 bg-white/6 px-10 py-18 text-center transition duration-300 hover:-translate-y-3 hover:border-gold hover:bg-white/10"
              >
                <span className="flex size-48 items-center justify-center rounded-full bg-gold/15 text-gold-light transition group-hover:bg-gold group-hover:text-navy-deep">
                  <Icon name={task.icon} className="size-26" />
                </span>
                <span className="title-card mt-12 font-bold">{labels[i]}</span>
                <span className="copy-sm mt-2 text-white/65">{serviceTitle(task.service)}</span>
              </RequestLink>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function ServiceFaq() {
  const t = useTranslations();
  const checklist = t.raw("serviceExtras.checklist");
  const faqs = t.raw("serviceExtras.faqs");
  return (
    <section className="wrap pt-44 desk:pt-52">
      <SectionTitle eyebrow={t("common.faq")} title={t("serviceExtras.faqTitle")} highlight={t("serviceExtras.faqHighlight")} />

      <div className="mt-26 grid gap-22 desk:grid-cols-[1fr_1.4fr] desk:gap-30">
        {/* Request bhejne se pehle */}
        <div
          data-reveal="left"
          className="rounded-[1.4rem] bg-linear-to-br from-[#0c2b66] to-navy-deep p-22 text-white desk:self-start desk:p-28"
        >
          <h3 className="title-card font-bold">
            {t("serviceExtras.beforeYou")} <span className="text-gold-light">{t("serviceExtras.request")}</span>
          </h3>
          <p className="copy-sm mt-6 text-white/80">{t("serviceExtras.keepReady")}</p>
          <ul className="mt-14 grid">
            {checklist.map((item) => (
              <li key={item} className="copy-sm flex items-center gap-10 border-t border-white/12 py-8">
                <span className="flex size-16 shrink-0 items-center justify-center rounded-full bg-gold-grad text-navy-deep">
                  <Icon name="tick" className="size-9" />
                </span>
                {item}
              </li>
            ))}
          </ul>
          <div className="mt-16 grid gap-10 sm:grid-cols-2 desk:grid-cols-1 min-[72rem]:grid-cols-2">
            <a
              href={`https://wa.me/${site.whatsapp}`}
              target="_blank"
              rel="noopener noreferrer"
              className={`${goldButton} ${buttonSize} gap-8! rounded-full!`}
            >
              <Icon name="whatsapp" className="size-15" />
              {t("common.whatsappUs")}
            </a>
            <a
              href={`tel:${site.phone.replace(/\s/g, "")}`}
              className={`${outlineButton} ${buttonSize} gap-8! rounded-full! border-white/50! text-white! hover:bg-white/10!`}
            >
              <Icon name="phone" className="size-13" />
              {t("common.callUs")}
            </a>
          </div>
        </div>

        <div className="grid content-start gap-12">
          {faqs.map((f, i) => (
            <details
              key={f.q}
              name="service-faq"
              open={i === 0}
              data-reveal="up"
              style={{ "--delay": `${i * 80}ms` }}
              className="group card-shadow rounded-[1.1rem] border border-navy/5 bg-white transition open:border-gold/60 open:bg-[#fffaee]"
            >
              <summary className="copy flex cursor-pointer list-none items-center gap-12 px-16 py-12 font-semibold text-navy [&::-webkit-details-marker]:hidden">
                <span className="flex-1">{f.q}</span>
                <span className="flex size-24 shrink-0 items-center justify-center rounded-full bg-gold/15 text-[#9a6c14] transition duration-300 group-open:rotate-45">
                  <Icon name="plus" className="size-12" />
                </span>
              </summary>
              <p className="copy-sm px-16 pb-14 text-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
