"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import banner1 from "@/public/images/hero-banner.png";
import banner2 from "@/public/images/hero-banner-2.png";
import banner3 from "@/public/images/hero-banner-3.png";

const AUTO_SLIDE_MS = 5000; // kitni der baad agla banner aaye
const SWIPE_MIN_PX = 50;

// Naya banner jodna ho to yahan ek entry aur daalo.
// position: phone par photo ka kaunsa hissa dikhe
// background: desktop par banner ke neeche ka rang (photo ki aakhri line se match)
// fade: photo neeche tak jati ho to use neeche ke rang mein ghulao
const defaultSlides = [
  {
    image: banner1,
    alt: "Female and male cleaners in uniform with the Riyadh skyline",
    position: "object-[88%_center]",
    background: "bg-[linear-gradient(90deg,#012553,#012554_10%,#052c5f_25%,#0b356f_50%,#083067_75%,#0a336a)]",
  },
  {
    image: banner2,
    alt: "Female and male cleaners with cleaning supplies in a living room overlooking Riyadh",
    position: "object-[92%_center]",
    background: "bg-[linear-gradient(90deg,#01214f,#001f51_10%,#002155_25%,#012358_50%,#002053_75%,#012154)]",
  },
  {
    image: banner3,
    alt: "Female and male cleaners with a cleaning trolley in a glass lobby overlooking Riyadh",
    position: "object-[96%_center]",
    fade: true,
    background: "bg-[linear-gradient(90deg,#002453,#002555_10%,#012454_25%,#023670_50%,#043873_65%,#041e4a_75%,#03245c)]",
  },
];

// Current banner beech mein (0), pichhla left (-1), agla right (1)
const offsetFrom = (i, current, count) => ((i - current + count + 1) % count) - 1;

// Home ka banner: photos swipe hokar badalti hain, text wahi rehta hai.
export default function HeroSlider({ decoration, footer, children, slides: cmsSlides }) {
  const t = useTranslations("hero");
  const slides = cmsSlides?.length
    ? cmsSlides.map((slide) => ({
        ...slide,
        // Default English alt -> customer ki language mein (admin ka apna alt waisa hi)
        alt: t.raw("slideAlts")[defaultSlides.findIndex((d) => d.alt === slide.alt)] ?? slide.alt,
        image: slide.image_url,
        positionClass: slide.position?.startsWith("object-") ? slide.position : "",
        objectPosition: slide.position?.startsWith("object-") ? undefined : slide.position,
        background: slide.background || "bg-[#072f66]",
      }))
    : defaultSlides.map((slide, i) => ({ ...slide, alt: t.raw("slideAlts")[i] ?? slide.alt }));
  // previous: jo banner abhi bahar ja raha hai (animation sirf current aur previous par)
  const [{ index, previous }, setSlide] = useState({ index: 0, previous: null });
  const [paused, setPaused] = useState(false);
  const start = useRef(null);

  const goTo = (next) => {
    const target = (next + slides.length) % slides.length;
    if (target !== index) setSlide({ index: target, previous: index });
  };

  // Admin ne slides kam kar di (live refresh) to pehle banner par wapas aao
  useEffect(() => {
    if (index >= slides.length) setSlide({ index: 0, previous: null });
  }, [index, slides.length]);

  // Apne aap agla banner ("reduce motion" on ho to nahi)
  useEffect(() => {
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setTimeout(
      () => setSlide({ index: (index + 1) % slides.length, previous: index }),
      AUTO_SLIDE_MS
    );
    return () => clearTimeout(timer);
  }, [index, paused]);

  // Ungli ya mouse se left / right swipe
  const onPointerDown = (e) => {
    start.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e) => {
    if (!start.current) return;
    const dx = e.clientX - start.current.x;
    const dy = e.clientY - start.current.y;
    start.current = null;
    if (Math.abs(dx) >= SWIPE_MIN_PX && Math.abs(dx) > Math.abs(dy)) goTo(index + (dx < 0 ? 1 : -1));
  };

  return (
    <section id="home" className="relative isolate overflow-hidden bg-[#072f66] text-white desk:pb-[2.4%]">
      {slides.map((slide, i) => (
        <div
          key={`${i}-${typeof slide.image === "string" ? slide.image : slide.image.src}`}
          aria-hidden="true"
          className={`absolute inset-0 -z-10 hidden transition-opacity duration-700 desk:block ${slide.background} ${
            i === index ? "opacity-100" : "opacity-0"
          }`}
        />
      ))}
      {decoration}

      {/* Desktop: banner poora dikhta hai aur text uske upar. Mobile: text, phir photo. */}
      <div
        className="relative [touch-action:pan-y_pinch-zoom]"
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (start.current = null)}
      >
        {children}

        <div
          role="region"
          aria-roledescription="carousel"
          aria-label={t("bannerPhotos")}
          className="relative aspect-10/9 overflow-hidden select-none sm:aspect-video desk:aspect-[1898/829]"
        >
          {/* Har banner alag chalta hai, isliye aakhri ke baad pehla bhi aage se hi aata hai */}
          {slides.map((slide, i) => (
            <div
              key={`${i}-${typeof slide.image === "string" ? slide.image : slide.image.src}`}
              aria-hidden={i !== index}
              className={`absolute inset-0 overflow-hidden ${
                i === index || i === previous
                  ? "transition-transform duration-700 ease-out motion-reduce:transition-none"
                  : ""
              }`}
              style={{ transform: `translateX(${offsetFrom(i, index, slides.length) * 100}%)` }}
            >
              <div className={`absolute inset-0 ${i === 0 ? "hero-zoom" : ""}`}>
                <Image
                  src={slide.image}
                  alt={slide.alt}
                  fill
                  draggable={false}
                  loading="eager"
                  fetchPriority={i === 0 ? "high" : "low"}
                  quality={90}
                  placeholder={typeof slide.image === "string" ? undefined : "blur"}
                  sizes="(min-width: 980px) 100vw, 230vw"
                  unoptimized={typeof slide.image === "string" && slide.image.startsWith("http")}
                  style={slide.objectPosition ? { objectPosition: slide.objectPosition } : undefined}
                  className={`object-cover ${
                    slide.positionClass ||
                    (slide.position?.startsWith("object-") ? slide.position : "")
                  } desk:object-center`}
                />
              </div>
              {slide.fade && (
                <div
                  className={`absolute inset-x-0 bottom-0 hidden h-[16%] [mask-image:linear-gradient(to_bottom,transparent,#000_92%)] desk:block ${slide.background}`}
                />
              )}
            </div>
          ))}

          {/* Mobile par photo ko upar-neeche ke navy se blend karo */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[16%] bg-linear-to-b from-[#013670] to-transparent desk:hidden" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[12%] bg-linear-to-t from-[#072f66] to-transparent desk:hidden" />

          {/* Banner badalne ke dots */}
          <div
            className="absolute bottom-8 left-1/2 z-20 flex -translate-x-1/2 items-center rounded-full bg-navy-deep/60 px-5 backdrop-blur-sm desk:bottom-[13%]"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={() => setPaused(false)}
          >
            {slides.map((slide, i) => (
              <button
                key={`${i}-${typeof slide.image === "string" ? slide.image : slide.image.src}`}
                type="button"
                aria-label={t("showBanner", { n: i + 1 })}
                aria-current={i === index ? "true" : undefined}
                onClick={() => goTo(i)}
                className="group cursor-pointer px-4 py-7"
              >
                <span
                  className={`block h-7 rounded-full transition-all duration-300 ${
                    i === index ? "w-24 bg-gold-light" : "w-7 bg-white/60 group-hover:bg-white"
                  }`}
                />
              </button>
            ))}
          </div>
        </div>
      </div>

      {footer}
    </section>
  );
}
