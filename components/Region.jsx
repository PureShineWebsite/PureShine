import Image from "next/image";
import { useTranslations } from "next-intl";
import map from "@/public/images/ksa-map.png";
import { findImage } from "./PhotoSlot";
import { GoldBadge } from "./ui";

// Neeche ke kono ki gold lehar (side: left / right)
function CornerSwoosh({ side }) {
  return (
    <svg
      viewBox="0 0 300 60"
      preserveAspectRatio="none"
      className={`pointer-events-none absolute bottom-0 h-34 w-2/5 desk:h-50 desk:w-1/4 ${side === "left" ? "left-0" : "right-0 -scale-x-100"}`}
      aria-hidden="true"
    >
      <path d="M0 0C28 28 95 46 190 54L300 60H150C80 54 25 38 0 18Z" fill="#d9a43b" />
      <path d="M0 0C28 28 95 46 190 54" fill="none" stroke="#ffdf8f" strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export default function Region() {
  const t = useTranslations();
  const skyline = findImage("region-skyline");

  return (
    <section className="wrap pt-36 desk:pt-38">
      <div
        data-reveal="zoom"
        className="card-shadow relative isolate overflow-hidden rounded-[1.6rem] bg-navy text-white"
      >
        <div className="absolute inset-0 -z-10 desk:start-[34%]">
          <Image
            src={skyline ?? "/skyline.svg"}
            alt=""
            fill
            unoptimized={!skyline}
            sizes="(min-width: 980px) 66vw, 250vw"
            className="object-cover object-[85%_70%] rtl:-scale-x-100"
          />
          <div className="absolute inset-0 bg-linear-to-b from-navy/95 via-navy/60 to-navy/15 desk:bg-linear-to-r desk:from-navy desk:via-navy/35 desk:via-30% desk:to-transparent rtl:desk:bg-linear-to-l" />
        </div>

        <CornerSwoosh side="left" />
        <CornerSwoosh side="right" />

        <div className="relative flex flex-col gap-20 px-20 pt-24 pb-40 desk:min-h-200 desk:flex-row desk:items-center desk:gap-12 desk:py-18 desk:ps-34">
          <div className="desk:w-220 desk:shrink-0">
            <GoldBadge icon="pin">{t("common.ourServiceRegion")}</GoldBadge>
            <h2 className="mt-12 text-[2.1rem] leading-[1.15] font-bold desk:text-[2.35rem]">
              {t("common.servingAcross")}
              <span className="relative block w-fit pb-8">
                <span className="bg-linear-to-b from-[#ffe39a] via-[#f4c85f] to-[#d6992f] bg-clip-text text-transparent">
                  {t("common.saudiArabia")}
                </span>
                {/* Gold underline */}
                <svg
                  viewBox="0 0 300 14"
                  preserveAspectRatio="none"
                  className="rtl-mirror absolute -end-10 bottom-0 h-8 w-3/4"
                  aria-hidden="true"
                >
                  <path d="M0 13C70 3 190 0 300 9 190 4 80 6 0 13Z" fill="#f4c85f" stroke="#f4c85f" />
                </svg>
              </span>
            </h2>
            <p className="copy mt-8 max-w-230 text-white/90">
              {t("region.text")}
            </p>
          </div>

          <Image
            src={map}
            alt={t("common.ksaMapAlt")}
            quality={90}
            sizes="(min-width: 980px) 24vw, 90vw"
            className="float h-auto w-full max-w-280 self-center drop-shadow-[0_1rem_1.6rem_rgb(0_8_30/0.5)] desk:w-205"
          />
        </div>
      </div>
    </section>
  );
}
