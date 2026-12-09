import { hiringPlans, site } from "@/lib/site";
import Icon from "./Icon";
import RequestLink from "./RequestLink";
import { buttonSize, goldButton, GoldBadge, outlineButton, SectionTitle } from "./ui";

// Services page ke extra sections

const tasks = [
  { icon: "broom", label: "Dusting & Wiping", service: "Residential Cleaning" },
  { icon: "mop", label: "Floor Mopping", service: "Residential Cleaning" },
  { icon: "pot", label: "Kitchen Cleaning", service: "Residential Cleaning" },
  { icon: "shower", label: "Bathroom Sanitising", service: "Residential Cleaning" },
  { icon: "window", label: "Glass & Windows", service: "Deep Cleaning" },
  { icon: "gear", label: "Machine Scrubbing", service: "Deep Cleaning" },
  { icon: "building", label: "Lobbies & Corridors", service: "Commercial Facilities" },
  { icon: "trash", label: "Waste Collection", service: "Office Cleaning" },
];

const checklist = [
  "Type and size of your place",
  "Your city and area",
  "Preferred days and timing",
  "Woman cleaner, man cleaner or both",
  "Areas that need the most attention",
  "Equipment and supplies you already have",
];

const faqs = [
  {
    q: "Which service should I choose?",
    a: "Residential Cleaning is for homes, Office Cleaning for workplaces, Deep Cleaning for a detailed clean, and Commercial Facilities for malls, buildings and large spaces.",
  },
  {
    q: "How is deep cleaning different from regular cleaning?",
    a: "Regular cleaning keeps a place maintained. Deep cleaning is a detailed, top-to-bottom clean that includes hard floors and hard-to-reach areas.",
  },
  {
    q: "Can I ask for a task that is not listed?",
    a: "Mention it in your request and our team will confirm whether it can be covered.",
  },
  {
    q: "How is the price decided?",
    a: "Each service shows its packages and prices, and you see the total (including VAT) before you book. For services priced on quote, our team confirms the price with you first.",
  },
  {
    q: "Who provides equipment and supplies?",
    a: "Tell us what you already have, and confirm equipment and supplies with our team before the service starts.",
  },
];

export function HiringOptions() {
  return (
    <section className="wrap pt-44 desk:pt-52">
      <SectionTitle
        eyebrow="Hiring Options"
        title="Choose how you want to"
        highlight="hire"
        text="One visit or ongoing staff. Pick the option that fits your requirement."
      />
      <ul className="mt-26 grid gap-16 desk:grid-cols-3">
        {hiringPlans.map((plan, i) => (
          <li key={plan.title} data-reveal="up" style={{ "--delay": `${i * 130}ms` }}>
            <div className="group card-shadow relative flex h-full flex-col overflow-hidden rounded-[1.4rem] border border-b-4 border-gold/30 border-b-gold bg-linear-to-b from-white to-[#fff8ea] p-22 transition duration-300 hover:-translate-y-4 hover:shadow-2xl">
              <span className="absolute -top-30 -right-30 size-80 rounded-full bg-gold/12 transition duration-500 group-hover:scale-150" />
              <div className="relative flex items-center gap-14">
                <span className="flex size-48 shrink-0 items-center justify-center rounded-[1.1rem] bg-linear-to-br from-[#15336f] to-navy-deep text-gold-light shadow-lg transition duration-300 group-hover:-rotate-6">
                  <Icon name={plan.icon} className="size-26" />
                </span>
                <h3 className="title-card font-bold text-navy">{plan.title}</h3>
              </div>
              <p className="copy-sm relative mt-14 text-muted">{plan.text}</p>
              <ul className="relative mt-12 mb-18 grid">
                {plan.points.map((point) => (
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
                Choose This Option
              </RequestLink>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function CommonTasks() {
  return (
    <section className="mt-44 bg-linear-to-br from-[#0d2758] via-[#091b45] to-[#040d29] py-40 text-white desk:mt-52 desk:py-48">
      <div className="wrap">
        <div data-reveal="up" className="text-center">
          <GoldBadge icon="clipboard">What You Can Ask For</GoldBadge>
          <h2 className="mt-12 text-[1.75rem] leading-[1.2] font-bold desk:text-[2.15rem]">
            Common cleaning <span className="text-gold-light">tasks</span>
          </h2>
          <p className="copy mt-8 text-white/80">Select a task to start your request.</p>
        </div>
        <ul className="mt-24 grid grid-cols-2 gap-12 desk:grid-cols-4 desk:gap-16">
          {tasks.map((task, i) => (
            <li key={task.label} data-reveal="up" style={{ "--delay": `${(i % 4) * 100}ms` }}>
              <RequestLink
                service={task.service}
                className="group flex h-full flex-col items-center rounded-[1.2rem] border border-white/12 bg-white/6 px-10 py-18 text-center transition duration-300 hover:-translate-y-3 hover:border-gold hover:bg-white/10"
              >
                <span className="flex size-48 items-center justify-center rounded-full bg-gold/15 text-gold-light transition group-hover:bg-gold group-hover:text-navy-deep">
                  <Icon name={task.icon} className="size-26" />
                </span>
                <span className="title-card mt-12 font-bold">{task.label}</span>
                <span className="copy-sm mt-2 text-white/65">{task.service}</span>
              </RequestLink>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function ServiceFaq() {
  return (
    <section className="wrap pt-44 desk:pt-52">
      <SectionTitle eyebrow="FAQ" title="Questions about our" highlight="services" />

      <div className="mt-26 grid gap-22 desk:grid-cols-[1fr_1.4fr] desk:gap-30">
        {/* Request bhejne se pehle */}
        <div
          data-reveal="left"
          className="rounded-[1.4rem] bg-linear-to-br from-[#0c2b66] to-navy-deep p-22 text-white desk:self-start desk:p-28"
        >
          <h3 className="title-card font-bold">
            Before you <span className="text-gold-light">request</span>
          </h3>
          <p className="copy-sm mt-6 text-white/80">Keep these details ready for a quicker reply.</p>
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
              WhatsApp Us
            </a>
            <a
              href={`tel:${site.phone.replace(/\s/g, "")}`}
              className={`${outlineButton} ${buttonSize} gap-8! rounded-full! border-white/50! text-white! hover:bg-white/10!`}
            >
              <Icon name="phone" className="size-13" />
              Call Us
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
