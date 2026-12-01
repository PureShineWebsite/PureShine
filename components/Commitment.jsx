import Image from "next/image";
import cleaner from "@/public/images/about-commitment-cleaner.png";
import { site } from "@/lib/site";
import Icon from "./Icon";
import RequestLink from "./RequestLink";
import { goldButton } from "./ui";

const points = [
  { icon: "clipboard", text: "Understand your requirements before we start" },
  { icon: "users", text: "Suggest suitable woman or man cleaners" },
  { icon: "calendar", text: "Offer flexible hiring options" },
  { icon: "chat", text: "Keep communication simple and clear" },
  { icon: "users", text: "Uniformed and professional staff" },
  { icon: "headset", text: "Support after your service begins" },
];

export default function Commitment() {
  return (
    <section className="wrap pt-36 desk:pt-44">
      <div className="grid overflow-hidden rounded-[1.6rem] bg-white shadow-[0_1.2rem_3.2rem_rgb(20_36_80/0.14)] desk:grid-cols-[1fr_1fr]">
        {/* Left: points */}
        <div data-reveal="up" className="relative isolate px-20 pt-24 pb-30 desk:py-28 desk:pr-12 desk:pl-30">
          {/* Neeche-left ki cream + gold lehar */}
          <svg
            viewBox="0 0 200 60"
            preserveAspectRatio="none"
            className="pointer-events-none absolute bottom-0 left-0 -z-10 h-40 w-2/3"
            aria-hidden="true"
          >
            <path d="M0 0C30 36 90 46 200 60H0Z" fill="#fdf0d2" />
            <path d="M0 18C22 44 60 54 110 60H0Z" fill="#e5b04a" />
          </svg>

          <p className="flex items-center gap-10 text-(length:--min-sub) font-bold tracking-[0.18em] text-navy uppercase">
            <span className="h-3 w-26 rounded-full bg-gold-grad" />
            Our Commitment
          </p>
          <h2 className="mt-10 text-[1.55rem] leading-[1.25] font-bold text-navy desk:text-[1.9rem]">
            What we aim to do for
            <span className="relative block w-fit pb-7">
              <span className="bg-linear-to-b from-[#f2b92f] to-[#d68f10] bg-clip-text text-transparent">
                every client
              </span>
              <svg
                viewBox="0 0 300 14"
                preserveAspectRatio="none"
                className="absolute -right-10 bottom-0 h-6 w-3/5"
                aria-hidden="true"
              >
                <path d="M0 13C70 3 190 0 300 9 190 4 80 6 0 13Z" fill="#e5a422" stroke="#e5a422" />
              </svg>
            </span>
          </h2>
          <p className="copy mt-6 max-w-320 text-muted">
            A good cleaning service starts with listening. These are the points we focus on with each
            request.
          </p>

          <ul className="mt-18 grid gap-x-12 gap-y-14 sm:grid-cols-2 desk:grid-cols-1 min-[72rem]:grid-cols-2">
            {points.map((p, i) => (
              <li
                key={p.text}
                className={`group flex items-center gap-10 ${i % 2 ? "sm:border-l sm:border-navy/10 sm:pl-12 desk:border-l-0 desk:pl-0 min-[72rem]:border-l min-[72rem]:pl-12" : ""}`}
              >
                <span className="flex size-34 shrink-0 items-center justify-center rounded-[.8rem] bg-linear-to-b from-[#fff4d8] to-[#ffe7ae] text-[#b47f18] shadow-sm transition duration-300 group-hover:bg-none group-hover:bg-navy group-hover:text-gold-light">
                  <Icon name={p.icon} className="size-19" />
                </span>
                <span className="copy-sm leading-snug font-semibold text-navy">{p.text}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Right: navy panel aur cleaner */}
        <div
          data-reveal="right"
          className="relative isolate flex flex-col overflow-hidden bg-linear-to-br from-[#14377a] via-[#0a2359] to-navy-deep text-white desk:min-h-300"
        >
          <span className="absolute top-10 -right-30 -z-10 size-180 rounded-full bg-[#4d7fd6]/30 blur-3xl" />

          {/* Safed curve jo left hisse se jodta hai */}
          <svg
            viewBox="0 0 40 300"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-y-0 left-0 hidden h-full w-34 desk:block"
            aria-hidden="true"
          >
            <path d="M0 0H36C10 50 4 110 18 160S28 260 0 300Z" fill="#fff" />
            <path d="M36 0C10 50 4 110 18 160S28 260 0 300" fill="none" stroke="#e5b04a" strokeWidth="4" vectorEffect="non-scaling-stroke" />
          </svg>

          <div className="relative z-10 flex flex-col items-center px-20 pt-26 text-center desk:w-[57%] desk:flex-1 desk:items-start desk:justify-center desk:py-24 desk:pr-0 desk:pl-40 desk:text-left">
            <span className="relative flex size-70 items-center justify-center rounded-full border-2 border-gold text-gold-light shadow-[0_0_2.4rem_rgb(244_200_95/0.45)]">
              <Icon name="handshake" className="size-38" />
            </span>
            <h3 className="mt-16 text-[1.55rem] leading-[1.25] font-bold desk:text-[1.7rem]">
              Tell us what
              <span className="block bg-linear-to-b from-[#ffe39a] via-[#f4c85f] to-[#d6992f] bg-clip-text text-transparent">
                you need
              </span>
            </h3>
            <p className="copy-sm mt-8 max-w-210 text-white/90">
              Share your requirement and choose a woman cleaner, a man cleaner or both.
            </p>
            <RequestLink
              className={`${goldButton} copy-sm mt-16 gap-8! rounded-full! px-18 py-8 desk:gap-6! desk:px-12 shadow-[0_0_1.8rem_rgb(244_200_95/0.45)]!`}
            >
              <Icon name="calendar" className="size-15" />
              Request a Cleaner
              <Icon name="arrow" className="size-13" />
            </RequestLink>
          </div>

          {/* Mobile: neeche, desktop: right side */}
          <div className="relative mx-auto mt-14 aspect-[1005/1485] w-3/4 max-w-220 desk:absolute desk:right-0 desk:bottom-0 desk:mt-0 desk:aspect-auto desk:h-[92%] desk:w-[43%] desk:max-w-none">
            <Image
              src={cleaner}
              alt={`${site.brand} cleaner in uniform`}
              fill
              quality={90}
              sizes="(min-width: 980px) 22vw, 75vw"
              className="object-contain object-bottom desk:object-right-bottom"
            />
          </div>

          {/* Neeche ki chamakti gold lehar */}
          <svg
            viewBox="0 0 300 60"
            preserveAspectRatio="none"
            className="pointer-events-none absolute right-0 bottom-0 z-10 h-34 w-3/4"
            aria-hidden="true"
          >
            <path d="M0 60C90 56 220 40 300 6V20C230 46 110 62 0 60Z" fill="#e5b04a" />
            <path d="M0 60C90 56 220 40 300 6" fill="none" stroke="#ffe39a" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          </svg>
        </div>
      </div>
    </section>
  );
}
