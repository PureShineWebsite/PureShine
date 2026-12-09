import Link from "next/link";
import { site } from "@/lib/site";
import HeroSlider from "./HeroSlider";
import Icon from "./Icon";
import RequestLink from "./RequestLink";
import { goldButton } from "./ui";

const features = [
  { icon: "shield", title: "Verified Staff", text: "Trained & Background Checked" },
  { icon: "users", title: "Male & Female Cleaners", text: "Professional Cleaning Workforce" },
  { icon: "clock", title: "Flexible Options", text: "One-time, Daily or Monthly" },
  { icon: "award", title: "Trusted Company", text: "Reliable & Quality Service" },
];

// Phone par dono button ek hi line mein (max-sm wali classes)
const heroButton =
  "h-40 px-18 text-[length:max(.95rem,var(--min-text))] max-sm:flex-auto max-sm:gap-5! max-sm:px-6! max-sm:text-[13px]! desk:h-[2.9rem] desk:px-[1.5rem] desk:text-[length:max(.86rem,var(--min-text))]";

// Upar-left kone ki gold lehar
function CornerArc() {
  return (
    <svg
      viewBox="0 0 200 110"
      className="pointer-events-none absolute top-0 left-0 z-10 hidden w-[11%] desk:block"
      aria-hidden="true"
    >
    <defs>
      <linearGradient id="arcGold" x1="0" y1="1" x2="1" y2="0">
        <stop offset="0" stopColor="#ffdf8f" />
        <stop offset=".55" stopColor="#d9a43b" />
        <stop offset="1" stopColor="#d9a43b" stopOpacity="0" />
      </linearGradient>
    </defs>
    <path d="M0 78C30 36 86 8 196 0 100 22 46 52 0 104Z" fill="url(#arcGold)" />
  </svg>
);
}

export default function Hero({ banner }) {
const headline = banner?.headline || "Professional\nCleaning Workforce in\nSaudi Arabia";
const headlineLines = headline.split("\n");
return (
  <HeroSlider
    slides={banner?.slides}
    decoration={<CornerArc />}
    footer={
      // Glass feature bar
      <div className="wrap relative z-10 pb-24 desk:-mt-[4.7%] desk:pb-0">
        <ul
          style={{ "--delay": "500ms" }}
          className="rise grid gap-y-14 rounded-[1.2rem] border border-[#8fb8ff]/35 bg-linear-to-b from-[#143a80]/70 to-[#07204f]/80 px-16 py-18 shadow-[0_0.8rem_2.4rem_rgb(0_8_30/0.45),inset_0_0_2rem_rgb(120_170_255/0.14)] backdrop-blur-md min-[30rem]:grid-cols-2 min-[30rem]:gap-x-10 desk:mx-6 desk:grid-cols-[repeat(4,auto)] desk:justify-between desk:gap-x-0 desk:px-28 desk:py-14"
        >
          {features.map((f, i) => (
            <li key={f.title} className="flex items-center gap-12">
              {i > 0 && <span className="mr-8 hidden h-36 w-px bg-white/20 desk:block min-[80rem]:mr-24" />}
              <Icon name={f.icon} className="size-30 text-gold-light drop-shadow-[0_0_0.6rem_rgb(244_200_95/0.45)] desk:size-32" />
              <span>
                <strong className="block text-[length:max(.95rem,var(--min-text))] font-semibold desk:text-[length:max(.84rem,var(--min-text))]">
                  {f.title}
                </strong>
                <span className="block text-[length:max(.94rem,var(--min-sub))] text-white/80 desk:text-[length:max(.78rem,var(--min-sub))]">
                  {f.text}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    }
  >
      <div className="relative z-10 bg-linear-to-b from-[#012553] to-[#013670] desk:absolute desk:inset-x-0 desk:top-0 desk:flex desk:h-[89%] desk:items-center desk:bg-none">
        <div className="wrap pt-30 pb-10 desk:py-0">
          <div className="desk:pl-14">
            <p className="rise inline-flex items-center gap-7 rounded-full border border-gold bg-gold/5 px-14 py-5 text-[length:max(.9rem,var(--min-text))] font-semibold text-gold-light shadow-[0_0_1.4rem_rgb(244_200_95/0.22)] desk:text-[length:max(.82rem,var(--min-text))]">
              {site.brand}
            </p>

            <h1
              style={{ "--delay": "120ms" }}
              className="rise mt-14 text-[2.5rem] leading-[1.12] font-bold drop-shadow-[0_0.3rem_0.8rem_rgb(0_0_0/0.35)] desk:mt-12 desk:text-[2.55rem] desk:leading-[1.08]"
            >
              {headlineLines.map((line, index) =>
                index === headlineLines.length - 1 ? (
                  <span key={`${line}-${index}`} className="relative block w-fit pb-10">
                    <span className="bg-linear-to-b from-[#ffe39a] via-[#f4c85f] to-[#d6992f] bg-clip-text text-[3.05rem] leading-[1.15] text-transparent desk:text-[3.2rem]">
                      {line}
                    </span>
                    <svg
                      viewBox="0 0 300 14"
                      preserveAspectRatio="none"
                      className="absolute bottom-0 left-[7%] h-8 w-[78%]"
                      aria-hidden="true"
                    >
                      <path d="M0 13C70 3 190 0 300 9 190 4 80 6 0 13Z" fill="#f4c85f" stroke="#f4c85f" strokeWidth="1" />
                    </svg>
                  </span>
                ) : (
                  <span key={`${line}-${index}`} className="block">{line}</span>
                )
              )}
            </h1>

            <p
              style={{ "--delay": "240ms" }}
              className="rise mt-10 max-w-310 text-[length:max(1.18rem,var(--min-sub))] leading-[1.6] text-white/92 desk:mt-12 desk:text-[length:max(1.04rem,var(--min-sub))]"
            >
              {banner?.description ||
                "Reliable and trained male and female cleaning staff for homes, offices, and businesses across the Kingdom."}
            </p>

            <div style={{ "--delay": "360ms" }} className="rise mt-18 flex gap-8 max-[359px]:flex-col sm:flex-wrap sm:gap-12 desk:mt-18">
              <RequestLink
                className={`${goldButton} ${heroButton} gap-9! rounded-[.65rem]! shadow-[0_0_2rem_rgb(244_200_95/0.45)]!`}
              >
                <Icon name="calendar" className="size-17 max-sm:size-13 max-[359px]:hidden" />
                Request a Cleaner
              </RequestLink>
              <Link
                href="/services"
                className={`${heroButton} inline-flex items-center justify-center gap-10 rounded-[.65rem] border border-white/45 bg-white/5 font-semibold whitespace-nowrap backdrop-blur-sm transition hover:-translate-y-px hover:border-gold hover:bg-white/10`}
              >
                <Icon name="playCircle" className="size-18 max-sm:size-14 max-[359px]:hidden" />
                Our Services
              </Link>
            </div>
          </div>
        </div>
      </div>
    </HeroSlider>
  );
}
