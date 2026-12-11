import Image from "next/image";
import Link from "next/link";
import map from "@/public/images/ksa-map.png";
import supportPhoto from "@/public/images/contact-hero.png";
import Icon from "@/components/Icon";
import InquiryForm from "@/components/InquiryForm";
import ShowcaseHero from "@/components/ShowcaseHero";
import { buttonSize, goldButton, GoldBadge } from "@/components/ui";
import { faqs, site } from "@/lib/site";

export const metadata = {
  title: "Contact Us",
  description: `Questions about ${site.brand} cleaning and maintenance services in Saudi Arabia? Call, WhatsApp, email or send us a message.`,
};

const tel = `tel:${site.phone.replace(/\s/g, "")}`;
const whatsappLink = `https://wa.me/${site.whatsapp}`;
const mapLink = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(site.address.join(", "))}`;
const external = { target: "_blank", rel: "noopener noreferrer" };

// Har card ka apna rang
const navyIcon = "bg-linear-to-br from-[#15336f] to-navy-deep text-gold-light";
const outlineGold = "border border-gold bg-gold/5 text-navy group-hover:bg-gold-grad";

const contacts = [
  {
    icon: "phoneCall",
    title: "Call Us",
    value: site.phone,
    action: "Call Now",
    href: tel,
    card: "from-[#fff6de] to-white",
    iconBox: "bg-linear-to-b from-[#ffe089] to-[#f2bd45] text-navy-deep",
    button: "bg-gold-grad text-navy-deep",
    mark: "text-gold/25",
  },
  {
    icon: "whatsapp",
    title: "WhatsApp",
    value: "Send us a message instantly on WhatsApp.",
    action: "Start Chat",
    actionIcon: "whatsapp",
    href: whatsappLink,
    external: true,
    card: "from-[#e9faef] to-white",
    iconBox: "bg-linear-to-b from-[#27c653] to-[#129a37] text-white",
    button: "border border-[#1da851] bg-white text-navy group-hover:bg-[#1da851] group-hover:text-white",
    mark: "text-[#1da851]/12",
  },
  {
    icon: "mail",
    title: "Email Us",
    value: site.email,
    valueClass: "desk:text-[length:max(.76rem,var(--min-text))]!", // lamba email ek line mein
    action: "Send Email",
    actionIcon: "mail",
    href: `mailto:${site.email}`,
    card: "from-[#eef2fc] to-white",
    iconBox: navyIcon,
    button: outlineGold,
    mark: "text-navy/8",
  },
  {
    icon: "pin",
    title: "Visit Us",
    value: site.address.join(", "),
    action: "View on Map",
    actionIcon: "map",
    href: mapLink,
    external: true,
    card: "from-[#eef2fc] to-white",
    iconBox: navyIcon,
    button: outlineGold,
    mark: "text-navy/8",
  },
];

const eyebrow =
  "flex items-center gap-10 text-(length:--min-text) font-bold tracking-[0.2em] text-[#9a6c14] uppercase";
const goldText = "bg-linear-to-b from-[#e8b64a] to-[#b9821f] bg-clip-text text-transparent";

export default function ContactPage() {
  return (
    <>
      <ShowcaseHero
        photo
        crumb="Contact"
        title="Get in"
        highlight="Touch"
        text="Have a question about our services, prices or availability? Call, chat or send us a message and our team will get back to you."
        features={[
          { icon: "headset", label: "Quick Response" },
          { icon: "shield", label: "Reliable Support" },
          { icon: "mail", label: "Email Support" },
        ]}
        image={supportPhoto}
        imageAlt={`${site.brand} support team member with a headset`}
        imageSizes="(min-width: 980px) 62vw, 100vw"
        imageClass="aspect-[4/3] sm:aspect-[1752/897] desk:top-0 desk:bottom-6 desk:w-[60%]"
        heightClass="desk:min-h-260"
      />

      {/* Contact cards */}
      <section className="wrap relative z-10 pt-6 desk:pt-8">
        <ul className="grid gap-14 sm:grid-cols-2 desk:grid-cols-4 desk:gap-16">
          {contacts.map((c, i) => (
            <li key={c.title} className="rise" style={{ "--delay": `${300 + i * 110}ms` }}>
              <a
                href={c.href}
                {...(c.external && external)}
                className={`group card-shadow relative isolate flex h-full flex-col overflow-hidden rounded-[1.4rem] border border-white bg-linear-to-br p-18 desk:p-14 transition duration-300 hover:-translate-y-4 hover:shadow-2xl ${c.card}`}
              >
                {/* Kone ka bada halka icon */}
                <Icon
                  name={c.icon}
                  className={`pointer-events-none absolute top-14 right-14 -z-10 size-54 transition duration-500 group-hover:scale-110 ${c.mark}`}
                />
                <span
                  className={`flex size-46 items-center justify-center rounded-[1rem] shadow-lg transition duration-300 group-hover:-rotate-6 ${c.iconBox}`}
                >
                  <Icon name={c.icon} className="size-26" />
                </span>
                <span className="mt-14 text-[1.35rem] font-bold text-navy desk:text-[max(1.15rem,var(--min-text))]">
                  {c.title}
                </span>
                <span className={`copy-sm mt-3 mb-16 text-ink/85 [overflow-wrap:anywhere] ${c.valueClass ?? ""}`}>
                  {c.value}
                </span>
                <span
                  className={`copy-sm mt-auto flex items-center justify-center gap-8 rounded-full px-12 py-6 font-semibold whitespace-nowrap desk:gap-5 desk:px-4 shadow-sm transition ${c.button}`}
                >
                  {c.actionIcon && <Icon name={c.actionIcon} className="size-15 desk:size-13" />}
                  {c.action}
                </span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      {/* Form aur service region ek hi card mein */}
      <section className="wrap pt-40 desk:pt-48">
        <div className="card-shadow grid overflow-hidden rounded-[1.6rem] border border-navy/5 bg-white desk:grid-cols-[1fr_1.35fr]">
          <div className="p-20 desk:p-36">
            <p className={eyebrow}>
              <span className="h-3 w-24 rounded-full bg-gold-grad" />
              Send a Message
            </p>
            <h2 className="mt-8 text-[1.75rem] leading-[1.2] font-bold text-navy desk:text-[2.1rem]">
              Ask Us <span className={goldText}>Anything</span>
            </h2>
            <p className="copy mt-8 mb-22 text-muted">
              Questions about services, prices or your city? Write to us and we will reply by phone, WhatsApp or
              email. To book a date and time, use the{" "}
              <Link href="/book" className="font-semibold text-navy underline decoration-gold decoration-2 underline-offset-3">
                booking page
              </Link>
              .
            </p>
            <InquiryForm />
          </div>

          {/* Desktop par left mein, mobile par form ke neeche */}
          <aside className="relative isolate flex flex-col items-center overflow-hidden bg-linear-to-br from-[#0c2b66] via-[#08204f] to-navy-deep px-20 py-28 text-center text-white desk:order-first desk:p-34">
            <span className="absolute -top-60 -left-60 -z-10 size-160 rounded-full bg-[#2b5fc4]/25 blur-3xl" />
            <span className="absolute -right-50 -bottom-50 -z-10 size-150 rounded-full bg-gold/20 blur-3xl" />

            <GoldBadge icon="pin">Our Service Region</GoldBadge>
            <h2 className="title-section mt-12 font-bold">
              Serving Across <span className="block text-gold-light">Saudi Arabia</span>
            </h2>
            <p className="copy mt-8 max-w-280 text-white/85">
              Cleaning workforce for homes, offices and businesses across the Kingdom.
            </p>

            <div className="flex flex-1 items-center py-22">
              <Image
                src={map}
                alt="Map of Saudi Arabia with service locations"
                quality={90}
                sizes="(min-width: 980px) 30vw, 90vw"
                className="float h-auto w-full max-w-270 drop-shadow-[0_1rem_1.6rem_rgb(0_8_30/0.5)]"
              />
            </div>

            <div className="w-full rounded-[1.1rem] border border-white/15 bg-white/6 p-16">
              <address className="copy-sm font-medium not-italic">
                {site.address[0]}
                <br />
                {site.address[1]}
              </address>
              <a
                href={mapLink}
                {...external}
                className="copy-sm mt-10 inline-flex items-center gap-6 font-semibold text-gold-light underline-offset-4 hover:underline"
              >
                <Icon name="pin" className="size-12" />
                Open in Google Maps
              </a>
              <p className="mt-12 border-t border-white/10 pt-10 text-(length:--min-text) text-white/60">
                C.R. {site.cr} &nbsp;|&nbsp; VAT # {site.vat}
              </p>
            </div>
          </aside>
        </div>
      </section>

      {/* FAQ: left mein heading aur help, right mein sawal */}
      <section className="wrap pt-44 pb-44 desk:pt-56 desk:pb-52">
        <div className="grid gap-26 desk:grid-cols-[1fr_1.5fr] desk:gap-40">
          <div data-reveal="left" className="desk:sticky desk:top-70 desk:self-start">
            <p className={eyebrow}>
              <span className="h-3 w-24 rounded-full bg-gold-grad" />
              FAQ
            </p>
            <h2 className="mt-8 text-[1.75rem] leading-[1.2] font-bold text-navy desk:text-[2.1rem]">
              Common <span className={goldText}>Questions</span>
            </h2>
            <p className="copy mt-8 text-muted">Quick answers before you send your message.</p>

            <div className="mt-20 rounded-[1.2rem] bg-linear-to-br from-[#0c2352] to-navy-deep p-22 text-white">
              <h3 className="title-card font-bold">Still have a question?</h3>
              <p className="copy-sm mt-6 text-white/80">Talk to us on WhatsApp or give us a call.</p>
              <div className="mt-16 flex flex-wrap gap-10">
                <a href={whatsappLink} {...external} className={`${goldButton} ${buttonSize} gap-7!`}>
                  <Icon name="whatsapp" className="size-14" />
                  WhatsApp
                </a>
                <a
                  href={tel}
                  className={`${buttonSize} inline-flex items-center gap-7 rounded-[.5rem] border border-white/50 font-semibold whitespace-nowrap transition hover:bg-white/10`}
                >
                  <Icon name="phone" className="size-12" />
                  Call Us
                </a>
              </div>
            </div>
          </div>

          <div className="grid content-start gap-12">
            {faqs.map((f, i) => (
              // name="faq": ek time par ek hi jawab khula rehta hai
              <details
                key={f.q}
                name="faq"
                open={i === 0}
                data-reveal="up"
                style={{ "--delay": `${i * 80}ms` }}
                className="group card-shadow rounded-[1.1rem] border border-navy/5 bg-white transition open:border-gold/60 open:bg-[#fffaee]"
              >
                <summary className="copy flex cursor-pointer list-none items-center gap-12 px-14 py-14 font-semibold text-navy desk:px-18 [&::-webkit-details-marker]:hidden">
                  <span className="copy-sm flex size-30 shrink-0 items-center justify-center rounded-[.7rem] bg-navy/6 font-bold text-navy transition group-open:bg-gold-grad group-open:text-navy-deep">
                    {i + 1}
                  </span>
                  <span className="flex-1">{f.q}</span>
                  <span className="flex size-26 shrink-0 items-center justify-center rounded-full bg-gold/15 text-[#9a6c14] transition duration-300 group-open:rotate-45">
                    <Icon name="plus" className="size-13" />
                  </span>
                </summary>
                <p className="copy-sm px-14 pb-16 text-muted desk:px-18 desk:pl-60">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
