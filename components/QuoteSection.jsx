import Icon from "./Icon";
import QuoteForm from "./QuoteForm";
import { GoldBadge } from "./ui";

const perks = [
  { icon: "shield", label: ["Verified Staff"] },
  { icon: "users", label: ["Trained &", "Professional"] },
  { icon: "bolt", label: ["Quick Response"] },
];

// Halka jhaadu
function Broom() {
  return (
    <svg
      viewBox="0 0 80 96"
      className="pointer-events-none absolute top-1/2 right-0 -z-10 hidden w-70 -translate-y-1/3 text-white/15 desk:block"
      aria-hidden="true"
    >
      <g fill="currentColor">
        <path d="M60 4a4 4 0 0 1 7 4L47 52l-7-3z" />
        <path d="m32 47 22 9c3 1 4 4 3 7l-3 7-35-15 3-4c3-4 6-5 10-4z" />
        <path d="m17 60 35 15-5 17H3c8-8 12-19 14-32z" />
      </g>
    </svg>
  );
}

export default function QuoteSection() {
  return (
    <section id="contact" className="wrap pt-24 pb-40 desk:pt-26">
      <div className="card-shadow relative isolate grid gap-26 overflow-hidden rounded-[1.6rem] bg-linear-to-br from-[#0c2b66] via-[#08204f] to-navy-deep px-18 py-24 text-white desk:grid-cols-[minmax(0,1fr)_minmax(0,34rem)] desk:items-center desk:gap-x-40 desk:gap-y-20 desk:py-28 desk:pr-24 desk:pl-34">
        <div data-reveal="left" className="relative">
          <Broom />
          <GoldBadge icon="phone">Get in Touch</GoldBadge>
          <h2 className="mt-12 text-[1.85rem] leading-[1.22] font-bold text-balance desk:text-[clamp(1.6rem,2.3vw,1.9rem)]">
            Book{" "}
            <span className="bg-linear-to-b from-[#ffe39a] via-[#f4c85f] to-[#d6992f] bg-clip-text text-transparent">
              Cleaning or Repairs
            </span>
            <br />
            at Your Time
          </h2>
          <p className="copy mt-10 max-w-250 text-white/85">
            Choose a service, pick a date and time slot, and we will confirm your booking. Cleaners,
            technicians and laundry staff across Saudi Arabia.
          </p>

          <ul className="mt-20 flex flex-wrap items-center gap-x-18 gap-y-12 desk:gap-x-0 desk:divide-x desk:divide-white/20">
            {perks.map((p) => (
              <li key={p.icon} className="flex items-center gap-8 desk:px-12 desk:first:pl-0">
                <Icon name={p.icon} className="size-28 text-gold-light" />
                <span className="copy-sm leading-tight font-semibold">
                  {p.label[0]}
                  {p.label[1] && (
                    <>
                      <br />
                      {p.label[1]}
                    </>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div data-reveal="right">
          <QuoteForm />
        </div>
      </div>
    </section>
  );
}
