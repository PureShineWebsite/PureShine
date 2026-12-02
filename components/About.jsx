import Link from "next/link";
import { site } from "@/lib/site";
import Icon from "./Icon";
import PhotoSlot from "./PhotoSlot";
import { buttonSize, goldButton, outlineButton } from "./ui";

const points = [
  { icon: "handshake", label: ["Experienced", "Team"] },
  { icon: "shield", label: ["Trusted", "Company"] },
  { icon: "award", label: ["Client", "Focused"] },
];

export default function About({ content }) {
  const title = content?.homepage_title || site.brand;
  const [first, ...rest] = title.split(" ");

  return (
    <section id="about" className="wrap pt-44 desk:pt-56">
      <div className="grid gap-44 desk:grid-cols-[1.05fr_1fr] desk:items-center desk:gap-48">
        <div data-reveal="left" className="relative">
          {/* Peeche ki sajawat: dots aur gold frame */}
          <span className="absolute -top-12 -right-8 size-80 bg-[radial-gradient(var(--color-gold)_1.6px,transparent_1.6px)] bg-size-[14px_14px] opacity-60" />
          <span className="absolute -bottom-10 -left-10 h-3/5 w-3/5 rounded-[1.8rem] border-4 border-gold/45" />

          {/* Gold corners photo mein hi hain; radius photo ke corners se match karta hai */}
          <div className="relative aspect-[1568/915] overflow-hidden rounded-[5.3%/9.1%] shadow-2xl">
            <PhotoSlot
              name="about-building"
              src={content?.section_image_url}
              alt={`${site.brand} office building`}
              sizes="(min-width: 980px) 52vw, 100vw"
            />
          </div>

          <div className="float card-shadow absolute right-10 -bottom-22 flex items-center gap-10 rounded-[1rem] border-l-4 border-gold bg-white py-10 pr-18 pl-12">
            <span className="flex size-34 shrink-0 items-center justify-center rounded-full bg-navy text-gold-light">
              <Icon name="shield" className="size-18" />
            </span>
            <span className="leading-tight">
              <strong className="title-card block font-bold text-navy">Trusted Company</strong>
              <span className="copy-sm block text-muted">Across Saudi Arabia</span>
            </span>
          </div>
        </div>

        <div data-reveal="right">
          <p className="flex items-center gap-10 text-(length:--min-text) font-bold tracking-[0.2em] text-[#9a6c14] uppercase">
            <span className="h-3 w-30 rounded-full bg-gold-grad" />
            About Us
          </p>
          <h2 className="mt-10 text-[2rem] leading-[1.15] font-bold text-navy desk:text-[2.3rem]">
            {first}{" "}
            <span className="bg-linear-to-b from-[#e8b64a] to-[#b9821f] bg-clip-text text-transparent">
              {rest.join(" ")}
            </span>
          </h2>
          <p className="copy mt-12 text-muted">
            {content?.homepage_body ||
              "A trusted workforce and cleaning services company in the Kingdom of Saudi Arabia, delivering reliable, professional, and well-managed cleaning staff for residential, commercial and business needs."}
          </p>

          <ul className="mt-20 grid grid-cols-3 gap-8 desk:gap-12">
            {points.map((p) => (
              <li
                key={p.icon}
                className="group card-shadow flex flex-col items-center rounded-[1rem] border border-navy/5 bg-white px-6 py-14 text-center transition duration-300 hover:-translate-y-4 hover:bg-navy"
              >
                <span className="flex size-40 items-center justify-center rounded-full bg-gold/15 text-gold transition duration-300 group-hover:bg-gold group-hover:text-navy-deep">
                  <Icon name={p.icon} className="size-22" />
                </span>
                <span className="copy-sm mt-8 leading-tight font-semibold text-navy transition group-hover:text-white">
                  {p.label[0]}
                  <br />
                  {p.label[1]}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-22 flex flex-wrap gap-10">
            <Link href="/about" className={`${goldButton} ${buttonSize}`}>
              More About Us
              <Icon name="arrow" className="size-10" />
            </Link>
            <a href={`tel:${site.phone.replace(/\s/g, "")}`} className={`${outlineButton} ${buttonSize}`}>
              <Icon name="phone" className="size-10" />
              {site.phone}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
