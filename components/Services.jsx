import Link from "next/link";
import { services } from "@/lib/site";
import Icon from "./Icon";
import PhotoSlot from "./PhotoSlot";
import { buttonSize, goldButton, SectionTitle } from "./ui";

export default function Services({ items = services }) {
  const featuredServices = items.filter((service) => service.featured_on_homepage);
  if (!featuredServices.length) return null;

  return (
    <section id="services" className="wrap pt-44 desk:pt-52">
      <SectionTitle
        eyebrow="Our Services"
        title="Complete Cleaning"
        highlight="Solutions"
        text="Explore cleaning services for homes, offices and commercial spaces."
      />

      <ul className="mt-26 grid gap-16 sm:grid-cols-2 desk:grid-cols-4 desk:gap-18">
        {featuredServices.map((s, i) => (
          <li key={s.slug} data-reveal="up" style={{ "--delay": `${i * 120}ms` }}>
            <Link
              href={`/services/${s.slug}`}
              className="group card-shadow relative flex h-full flex-col overflow-hidden rounded-[1.4rem] border border-navy/5 bg-white transition duration-300 hover:-translate-y-5 hover:shadow-2xl"
            >
              <div className="relative aspect-4/3 overflow-hidden">
                <PhotoSlot
                  name={s.image}
                  src={s.cardImageUrl || s.card_image_url}
                  alt={s.title}
                  className="object-cover transition-transform duration-700 group-hover:scale-110"
                  sizes="(min-width: 980px) 24vw, (min-width: 640px) 50vw, 100vw"
                />
                <div className="absolute inset-0 bg-linear-to-t from-navy-deep/55 via-transparent to-transparent" />
                <span className="copy-sm absolute top-12 right-12 rounded-full bg-white/90 px-10 py-2 font-bold text-navy shadow-md">
                  0{i + 1}
                </span>
              </div>

              <div className="relative flex flex-1 flex-col px-18 pt-34 pb-16">
                {/* Photo par chadha hua icon */}
                <span className="absolute -top-24 left-18 flex size-48 items-center justify-center rounded-[1.1rem] bg-navy text-gold-light shadow-lg ring-4 ring-white transition duration-300 group-hover:-rotate-6 group-hover:bg-gold group-hover:text-navy-deep">
                  <Icon name={s.icon} className="size-24" />
                </span>
                <h3 className="title-card font-bold text-navy">{s.title}</h3>
                <p className="copy-sm mt-6 mb-16 text-muted">{s.text}</p>
                <span className="copy-sm mt-auto flex items-center justify-between border-t border-navy/10 pt-12 font-semibold text-navy">
                  Learn More
                  <span className="flex size-28 items-center justify-center rounded-full bg-gold/15 text-[#9a6c14] transition duration-300 group-hover:translate-x-2 group-hover:bg-gold group-hover:text-navy-deep">
                    <Icon name="arrow" className="size-13" />
                  </span>
                </span>
              </div>

              {/* Hover par neeche gold line */}
              <span className="absolute inset-x-0 bottom-0 h-3 origin-left scale-x-0 bg-gold-grad transition-transform duration-500 group-hover:scale-x-100" />
            </Link>
          </li>
        ))}
      </ul>

      <div data-reveal="up" className="mt-26 flex justify-center">
        <Link href="/services" className={`${goldButton} ${buttonSize} rounded-full!`}>
          View All Services
          <Icon name="arrow" className="size-10" />
        </Link>
      </div>
    </section>
  );
}
