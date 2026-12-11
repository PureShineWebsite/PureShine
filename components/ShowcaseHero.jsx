import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import Icon from "./Icon";

const goldText = "bg-linear-to-b from-[#ffe39a] via-[#f4c85f] to-[#d6992f] bg-clip-text text-transparent";

// Inner pages ka bada banner: left mein text, right mein image.
// photo: background wali poori photo (kinare tak, left se fade). Warna transparent cutout.
// fullPhoto: photo kabhi na kate. Desktop par 4:3 box, banner ki height photo ke hisaab se.
// features: label string ya do line ke liye ["Pehli", "Doosri"]
export default function ShowcaseHero({
  crumb,
  title,
  highlight,
  text,
  features,
  image,
  imageAlt,
  imageSizes,
  imageClass = "",
  heightClass = "desk:min-h-240",
  actions,
  photo = false,
  fullPhoto = false,
  photoClass = "object-[72%_top] desk:object-[80%_top]",
  photoStyle,
  parent,
}) {
  const t = useTranslations("common");
  return (
    <section
      className={`relative isolate overflow-hidden text-white ${
        photo
          ? "bg-[#051c46]"
          : "bg-linear-to-b from-navy-deep via-[#0a2763] to-[#12408f] desk:bg-linear-to-r desk:from-navy-deep desk:from-30% desk:via-[#0c2f72] desk:to-[#2565c4]"
      }`}
    >
      <div
        className={`wrap relative z-10 flex flex-col justify-center pt-28 desk:pt-12 desk:pb-44 ${
          // 52vw chaudi 4:3 photo = 39vw unchi, upar se neeche gold lehar ki jagah
          fullPhoto ? "desk:min-h-[calc(39vw+4.8rem)]" : heightClass
        }`}
      >
        <div className={fullPhoto ? "desk:max-w-[46%]" : "desk:max-w-[52%]"}>
          <nav aria-label={t("breadcrumb")} className="rise">
            {/* Hamesha ek hi line mein. Teen level wale mein phone par text thoda chhota. */}
            <ol
              className={`copy-sm inline-flex max-w-full items-center rounded-full border border-gold px-14 py-4 font-semibold whitespace-nowrap ${
                parent ? "gap-x-8 max-sm:gap-x-5 max-sm:px-10 max-sm:text-[13px]!" : "gap-x-8"
              }`}
            >
              <li className="shrink-0">
                <Link href="/" className="flex items-center gap-6 hover:text-gold-light">
                  <Icon name="home" className="size-14 text-gold-light" />
                  {/* Teen level wale breadcrumb mein phone par sirf icon */}
                  <span className={parent ? "max-sm:sr-only" : ""}>{t("home")}</span>
                </Link>
              </li>
              {/* Bahut chhoti screen par beech wala level chhup jata hai */}
              {parent && (
                <li className="flex shrink-0 items-center gap-8 max-sm:gap-5 max-[359px]:hidden">
                  <Icon name="chevron" className="size-10 -rotate-90 text-white/60 rtl:rotate-90" />
                  <Link href={parent.href} className="hover:text-gold-light">
                    {parent.label}
                  </Link>
                </li>
              )}
              <li className="flex min-w-0 items-center gap-8 max-sm:gap-5">
                <Icon name="chevron" className="size-10 -rotate-90 text-white/60 rtl:rotate-90" />
                <span aria-current="page" className="truncate text-gold-light">
                  {crumb}
                </span>
              </li>
            </ol>
          </nav>

          <h1
            style={{ "--delay": "120ms" }}
            className="rise mt-14 text-[2.4rem] leading-[1.15] font-bold desk:mt-12 desk:text-[2.7rem]"
          >
            {title}{" "}
            <span className="relative inline-block pb-8">
              <span className={goldText}>{highlight}</span>
              {/* Gold underline */}
              <svg
                viewBox="0 0 300 14"
                preserveAspectRatio="none"
                className="rtl-mirror absolute -end-8 bottom-0 h-8 w-3/4"
                aria-hidden="true"
              >
                <path d="M0 13C70 3 190 0 300 9 190 4 80 6 0 13Z" fill="#f4c85f" stroke="#f4c85f" />
              </svg>
            </span>
          </h1>

          <p style={{ "--delay": "240ms" }} className="rise copy mt-10 max-w-300 text-white/90">
            {text}
          </p>

          <ul
            style={{ "--delay": "360ms" }}
            className="rise mt-18 flex flex-wrap items-center gap-x-8 gap-y-10 min-[72rem]:flex-nowrap min-[72rem]:whitespace-nowrap"
          >
            {features.map((f, i) => (
              <li key={f.icon} className="flex items-center gap-8">
                {i > 0 && <span className="hidden h-20 w-px bg-white/25 min-[72rem]:block" />}
                <span className="flex items-center gap-6 text-(length:--min-sub) font-medium">
                  <Icon name={f.icon} className="size-20 text-gold-light" />
                  {Array.isArray(f.label) ? (
                    <span className="leading-tight">
                      {f.label[0]}
                      <br />
                      {f.label[1]}
                    </span>
                  ) : (
                    f.label
                  )}
                </span>
              </li>
            ))}
          </ul>

          {actions && (
            <div style={{ "--delay": "480ms" }} className="rise mt-18 flex flex-wrap gap-12">
              {actions}
            </div>
          )}
        </div>
      </div>

      {/* Image: mobile par text ke neeche, desktop par right side */}
      <div
        className={`relative z-0 mt-18 w-full desk:absolute desk:mt-0 ${
          fullPhoto
            ? "aspect-4/3 max-desk:mb-30 desk:top-0 desk:end-0 desk:w-[52%] max-desk:[mask-image:linear-gradient(to_bottom,transparent,#000_8%)] desk:[mask-image:linear-gradient(to_right,transparent,#000_22%)] rtl:desk:[mask-image:linear-gradient(to_left,transparent,#000_22%)]"
            : photo
              ? "desk:aspect-auto desk:end-0 max-desk:[mask-image:linear-gradient(to_bottom,transparent,#000_22%)] desk:[mask-image:linear-gradient(to_right,transparent,#000_34%)] rtl:desk:[mask-image:linear-gradient(to_left,transparent,#000_34%)]"
              : "desk:aspect-auto desk:end-[max(3.2rem,calc((100%-100rem)/2+3.2rem))]"
        } ${imageClass}`}
      >
        <Image
          src={image}
          alt={imageAlt}
          fill
          loading="eager"
          fetchPriority="high"
          quality={90}
          sizes={imageSizes}
          unoptimized={typeof image === "string" && image.startsWith("http")}
          style={photoStyle}
          className={
            photo
              ? `hero-zoom object-cover ${photoClass}`
              : "hero-zoom object-contain object-bottom desk:object-right-bottom rtl:desk:object-left-bottom"
          }
        />
      </div>

      {/* Gold lehar */}
      <svg
        viewBox="0 0 1000 80"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-x-0 -bottom-px z-20 h-30 w-full desk:h-48"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="heroWaveGold" x1="0" x2="1">
            <stop offset="0" stopColor="#ffd97a" />
            <stop offset=".45" stopColor="#c8902f" />
            <stop offset="1" stopColor="#ffd97a" />
          </linearGradient>
        </defs>
        <path d="M0 34C110 58 250 64 420 64C560 64 650 70 760 70C880 70 950 54 1000 34V80H0Z" fill="var(--color-paper)" />
        <path d="M0 8C70 46 220 60 420 64 260 70 100 64 0 38Z" fill="url(#heroWaveGold)" />
        <path d="M580 65C640 66 700 67 760 66C870 64 945 46 1000 14V34C950 54 880 70 760 70C690 70 630 68 580 65Z" fill="url(#heroWaveGold)" />
      </svg>
    </section>
  );
}
