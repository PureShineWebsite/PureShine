import Image from "next/image";
import palm from "@/public/images/why-palm.png";
import skyline from "@/public/images/why-skyline.png";
import Icon from "./Icon";
import { Pill } from "./ui";

const reasons = [
  { icon: "shield", label: ["Verified &", "Trained Staff"] },
  { icon: "diamond", label: ["High-Quality", "Service"] },
  { icon: "calendar", label: ["Flexible", "Hiring Options"] },
  { icon: "headset", label: ["Dedicated", "Support"] },
  { icon: "gear", label: ["For Homes,", "Offices & Businesses"] },
];

export default function WhyUs() {
  return (
    <section className="relative isolate mt-40 py-42 text-center text-white max-desk:bg-navy desk:min-h-210 desk:pt-42 desk:pb-30">
      {/* Mobile: sirf upar-neeche chhoti waves */}
      {["-top-px", "-bottom-px rotate-180"].map((position) => (
        <svg
          key={position}
          viewBox="0 0 716 24"
          preserveAspectRatio="none"
          className={`absolute inset-x-0 h-18 w-full text-paper desk:hidden ${position}`}
          aria-hidden="true"
        >
          <path fill="currentColor" d="M0 0H716V6C580-2 470 22 300 20S80 0 0 23Z" />
        </svg>
      ))}

      {/* Desktop: wavy navy background */}
      <svg
        viewBox="0 0 716 160"
        preserveAspectRatio="none"
        className="absolute inset-0 -z-10 hidden size-full desk:block"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="whyBg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#0c2352" />
            <stop offset="1" stopColor="#07163a" />
          </linearGradient>
        </defs>
        <path
          fill="url(#whyBg)"
          d="M0 8C50-6 130 22 250 20S470-4 570 8s110 6 146-4v143c-60 18-150-12-290-4S130 128 0 159Z"
        />
      </svg>

      {/* Palm (left) aur Riyadh skyline (right), lehar ke andar hi */}
      <div aria-hidden="true" className="wave-mask pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <Image
          src={palm}
          alt=""
          sizes="(min-width: 980px) 24vw, 45vw"
          className="absolute bottom-0 left-0 h-auto w-2/5 opacity-30 desk:h-[94%] desk:w-auto desk:opacity-45"
        />
        <Image
          src={skyline}
          alt=""
          sizes="(min-width: 980px) 44vw, 85vw"
          className="absolute right-0 bottom-6 h-auto w-4/5 opacity-20 desk:bottom-[4%] desk:h-[80%] desk:w-auto desk:opacity-35"
        />
      </div>

      <div className="wrap">
        <div data-reveal="up">
          <Pill variant="outline">Why Choose Us!</Pill>
          <h2 className="mt-8 text-[1.55rem] leading-tight font-bold desk:mt-5 desk:text-[1.7rem]">
            The Right Cleaning Workforce for Your Needs
          </h2>
        </div>
        <ul className="mt-20 grid grid-cols-2 gap-y-18 sm:grid-cols-3 desk:mx-24 desk:mt-22 desk:grid-cols-5 desk:divide-x desk:divide-white/20">
          {reasons.map((r, i) => (
            <li key={r.icon} data-reveal="up" style={{ "--delay": `${i * 110}ms` }} className="flex flex-col items-center px-6 transition-transform duration-300 hover:-translate-y-3 last:max-sm:col-span-2">
              <Icon name={r.icon} className="size-28 text-gold-light desk:size-25" />
              <span className="mt-7 drop-shadow-[0_1px_4px_rgb(0_0_0/0.75)] text-[length:max(1rem,var(--min-sub))] leading-[1.35] font-medium desk:mt-5 desk:text-[length:max(.88rem,var(--min-sub))]">
                {r.label[0]}
                <br />
                {r.label[1]}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
