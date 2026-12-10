import Link from "next/link";
import Icon from "@/components/Icon";
import QuoteForm from "@/components/QuoteForm";
import { GoldBadge } from "@/components/ui";
import { site } from "@/lib/site";

export const metadata = {
  title: "Book a Service",
  description: `Book cleaning staff or a skilled technician with ${site.brand}. Choose a service, date and time slot in Saudi Arabia.`,
};

const steps = [
  { icon: "clipboard", title: "Choose a service", text: "Pick the service and staff type you need." },
  { icon: "calendar", title: "Pick date & time", text: "Choose a free time slot that suits you." },
  { icon: "check", title: "We confirm", text: "Our team confirms your booking on WhatsApp or by phone." },
];

const perks = [
  { icon: "shield", label: "Verified Staff" },
  { icon: "clock", label: "Flexible Time Slots" },
  { icon: "bolt", label: "Quick Confirmation" },
];

export default function BookPage() {
  return (
    <>
      <section className="bg-linear-to-br from-[#0c2352] to-navy-deep px-20 pt-36 pb-70 text-center text-white desk:pt-44 desk:pb-80">
        <p className="rise text-(length:--min-sub) font-bold tracking-[0.25em] text-gold-light uppercase">Online Booking</p>
        <h1 className="rise title-section mt-8 font-bold">
          Book a <span className="text-gold-light">Service</span>
        </h1>
        <p className="rise copy mx-auto mt-8 max-w-360 text-white/80">
          Cleaners, technicians and laundry staff for your home, office or business across Saudi Arabia.
        </p>
        <ul className="rise mt-16 flex flex-wrap items-center justify-center gap-x-20 gap-y-8">
          {perks.map((p) => (
            <li key={p.label} className="copy-sm flex items-center gap-6 font-semibold">
              <Icon name={p.icon} className="size-16 text-gold-light" />
              {p.label}
            </li>
          ))}
        </ul>
      </section>

      <section className="wrap relative z-10 -mt-44 pb-48">
        <div className="card-shadow grid overflow-hidden rounded-[1.6rem] border border-navy/5 bg-white desk:grid-cols-[1.35fr_1fr]">
          <div className="p-20 desk:p-36">
            <h2 className="text-[1.5rem] leading-[1.2] font-bold text-navy desk:text-[1.8rem]">Your booking details</h2>
            <p className="copy mt-6 mb-22 text-muted">
              Fill in the form below. Fields marked <span className="text-brand-red">*</span> are required.
            </p>
            <QuoteForm extended />
          </div>

          {/* Desktop par right mein, mobile par form ke neeche */}
          <aside className="relative isolate flex flex-col overflow-hidden bg-linear-to-br from-[#0c2b66] via-[#08204f] to-navy-deep px-20 py-28 text-white desk:p-34">
            <span className="absolute -top-60 -right-60 -z-10 size-160 rounded-full bg-[#2b5fc4]/25 blur-3xl" />
            <span className="absolute -bottom-50 -left-50 -z-10 size-150 rounded-full bg-gold/20 blur-3xl" />

            <GoldBadge icon="calendar">How Booking Works</GoldBadge>
            <ol className="mt-20 grid gap-18">
              {steps.map((s, i) => (
                <li key={s.title} className="flex gap-12">
                  <span className="relative flex size-40 shrink-0 items-center justify-center rounded-full bg-gold/15 text-gold-light ring-1 ring-gold/40">
                    <Icon name={s.icon} className="size-19" />
                    <span className="absolute -top-4 -right-4 flex size-17 items-center justify-center rounded-full bg-gold-grad text-(length:--min-text) font-bold text-navy-deep">
                      {i + 1}
                    </span>
                  </span>
                  <span>
                    <span className="copy block font-bold">{s.title}</span>
                    <span className="copy-sm mt-2 block text-white/75">{s.text}</span>
                  </span>
                </li>
              ))}
            </ol>

            <div className="mt-26 grid gap-12">
              <Link
                href="/account"
                className="flex items-center gap-10 rounded-[1rem] border border-white/15 bg-white/6 p-14 transition hover:border-gold"
              >
                <Icon name="clipboard" className="size-20 shrink-0 text-gold-light" />
                <span className="copy-sm">
                  <span className="block font-semibold">Already booked?</span>
                  <span className="text-white/70">See all your bookings and their status in My Account.</span>
                </span>
              </Link>
              <Link
                href="/contact"
                className="flex items-center gap-10 rounded-[1rem] border border-white/15 bg-white/6 p-14 transition hover:border-gold"
              >
                <Icon name="chat" className="size-20 shrink-0 text-gold-light" />
                <span className="copy-sm">
                  <span className="block font-semibold">Just have a question?</span>
                  <span className="text-white/70">Send us a message on the contact page.</span>
                </span>
              </Link>
              <a
                href={`https://wa.me/${site.whatsapp}`}
                target="_blank"
                rel="noopener noreferrer"
                className="copy-sm flex items-center justify-center gap-8 rounded-full bg-[#1da851] px-18 py-9 font-semibold text-white transition hover:bg-[#178a42]"
              >
                <Icon name="whatsapp" className="size-15" />
                Prefer WhatsApp? Book by chat
              </a>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
