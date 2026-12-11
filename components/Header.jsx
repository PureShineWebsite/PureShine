"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { navLinks, serviceCategory, serviceGroups, services, site } from "@/lib/site";
import AreaPicker from "./AreaPicker";
import Icon from "./Icon";
import LanguageSwitch from "./LanguageSwitch";
import MobileMenu from "./MobileMenu";
import { goldButton, Logo } from "./ui";
import useCustomer from "./useCustomer";
import useTopBar from "./useTopBar";

const tel = `tel:${site.phone.replace(/\s/g, "")}`;

function DropdownItem({ service: s, pathname, onSelect }) {
  const current = pathname === `/services/${s.slug}`;
  return (
    <li>
      <Link
        href={`/services/${s.slug}`}
        onClick={onSelect}
        aria-current={current ? "page" : undefined}
        className={`group/item flex items-center gap-9 rounded-[.7rem] p-6 transition hover:bg-gold/12 ${current ? "bg-gold/15" : ""}`}
      >
        <span
          className={`flex size-30 shrink-0 items-center justify-center rounded-[.6rem] transition group-hover/item:bg-gold group-hover/item:text-navy-deep ${
            current ? "bg-gold text-navy-deep" : "bg-navy text-gold-light"
          }`}
        >
          <Icon name={s.icon} className="size-16" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[max(calc(var(--spacing)*7.8),13px)] font-semibold text-navy">{s.title}</span>
          {/* Kam height wali screen (laptop) par description chhupa do, taaki poora menu bina scroll dikhe */}
          <span className="line-clamp-2 text-(length:--min-text) leading-[1.4] text-muted [@media(max-height:820px)]:hidden">
            {s.text}
          </span>
        </span>
      </Link>
    </li>
  );
}

// Header ki poori chaudai wala menu: Cleaning ek column, Maintenance do columns mein
function ServicesDropdown({ pathname, onSelect, services: serviceItems }) {
  const t = useTranslations();
  const groups = serviceGroups
    .map((group) => ({ ...group, items: serviceItems.filter((s) => serviceCategory(s) === group.key) }))
    .filter((group) => group.items.length);
  const twoGroups = groups.length > 1;

  return (
    // Header ke neeche poori chaudai mein. pt-8 se hover beech mein nahi tootta.
    // --spacing yahan screen ki height se bhi chhota hota hai: laptop (kam height / zoom) par
    // poora menu bina scroll ke fit ho, aur badi screen par pehle jaisa hi dikhe.
    <div className="[--spacing:min(0.1rem,0.28dvh)] invisible absolute inset-x-0 top-full z-20 translate-y-6 pt-8 opacity-0 transition-all duration-300 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100">
      <div className="wrap">
        <div
          className={`mx-auto flex max-h-[calc(100dvh-8rem)] flex-col overflow-hidden rounded-[1rem] bg-white text-ink shadow-2xl ring-1 ring-navy/10 ${
            twoGroups ? "max-w-[min(64rem,100%)] 2xl:max-w-[72rem]" : "max-w-[26rem]"
          }`}
        >
          <div className="h-3 shrink-0 bg-gold-grad" />
          <div
            className={`grid min-h-0 gap-x-14 gap-y-8 overflow-y-auto overscroll-contain p-10 ${
              twoGroups ? "grid-cols-[1fr_2fr]" : "grid-cols-1"
            }`}
          >
            {groups.map((group, g) => (
              <div key={group.key} className={`min-w-0 ${g > 0 ? "border-s border-navy/8 ps-14" : ""}`}>
                {twoGroups && (
                  <p className="px-6 pb-4 text-(length:--min-text) font-bold tracking-[0.15em] text-[#9a6c14] uppercase">
                    {t(`groups.${group.key}.label`)}
                  </p>
                )}
                <ul
                  className={`grid gap-2 ${
                    twoGroups && g > 0 && group.items.length > 4 ? "grid-cols-2 gap-x-6" : "grid-cols-1"
                  }`}
                >
                  {group.items.map((s) => (
                    <DropdownItem key={s.slug} service={s} pathname={pathname} onSelect={onSelect} />
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <Link
            href="/services"
            onClick={onSelect}
            className="flex shrink-0 items-center justify-center gap-6 bg-navy py-8 text-[max(calc(var(--spacing)*8),13.5px)] font-semibold text-white transition hover:bg-navy-deep hover:text-gold-light"
          >
            {t("header.viewAllServices")}
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function Header({ serviceItems = services }) {
  const t = useTranslations();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [dropdownClosed, setDropdownClosed] = useState(false);
  const [lastPath, setLastPath] = useState(pathname);
  const { status, customer } = useCustomer();
  const showTopBar = useTopBar();
  const signedIn = status === "customer";
  const accountHref = signedIn ? "/account" : `/login${pathname.startsWith("/login") || pathname.startsWith("/signup") ? "" : `?next=${encodeURIComponent(pathname)}`}`;

  // Back / forward se page badle to bhi menu band
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  // Scroll karne par header compact. Do alag limits taaki jhatka na lage.
  useEffect(() => {
    const onScroll = () => setScrolled((was) => window.scrollY > (was ? 20 : 70));
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const isActive = (href) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  // Dropdown se choose karte hi wo band ho jaye (mouse hatne par dobara chalega)
  const selectFromDropdown = (event) => {
    event.currentTarget.blur();
    setDropdownClosed(true);
  };

  return (
    <>
      {/* Patli top bar: location (postal code) left, phone + WhatsApp right. Scroll par upar chali jaati hai,
          sirf neeche wala header chipka rehta hai */}
      {showTopBar ? (
        <div className="relative z-[51] border-b border-white/8 bg-[#061538] text-white">
          <div className="wrap flex h-30 items-center justify-between gap-12 desk:h-26">
            <AreaPicker />
            <div className="hidden shrink-0 items-center gap-16 text-[max(.72rem,12px)] desk:flex">
              <a href={tel} className="flex items-center gap-6 font-semibold text-white/85 transition hover:text-gold-light">
                <Icon name="phone" className="size-12 text-gold-light" />
                <span dir="ltr">{site.phone}</span>
              </a>
              <a
                href={`https://wa.me/${site.whatsapp}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-6 font-semibold text-white/85 transition hover:text-gold-light"
              >
                <Icon name="whatsapp" className="size-12 text-[#3ddc84]" />
                {t("common.whatsapp")}
              </a>
              <Link href="/account" className="flex items-center gap-6 font-semibold text-white/85 transition hover:text-gold-light">
                <Icon name="clipboard" className="size-12 text-gold-light" />
                {t("header.myBookings")}
              </Link>
              <LanguageSwitch className="text-white/85 hover:text-gold-light" />
            </div>
          </div>
        </div>
      ) : (
        <AreaPicker button={false} />
      )}
      <header
        className={`sticky top-0 z-50 text-white transition-all duration-300 ${
          scrolled ? "bg-navy-deep/92 shadow-xl backdrop-blur-md" : "bg-navy-deep"
        }`}
      >
        <div
          className={`wrap flex h-56 items-center justify-between gap-8 max-[359px]:gap-4 transition-all duration-300 ${
            scrolled ? "desk:h-46" : "desk:h-54"
          }`}
        >
          <Link href="/" aria-label={t("common.homeLink", { brand: site.brand })} className="shrink-0 transition hover:scale-105">
            <Logo preload className={`h-48 transition-all duration-300 max-[359px]:h-40 ${scrolled ? "desk:h-40" : "desk:h-48"}`} />
          </Link>

          <nav aria-label={t("common.navMain")} className="hidden desk:block">
            <ul className="flex items-center gap-2 rounded-full border border-white/12 bg-white/6 p-3">
              {navLinks.map((link) => {
                const active = isActive(link.href);
                return (
                  <li
                    key={link.href}
                    className={link.dropdown ? "group" : "relative"}
                    onMouseLeave={link.dropdown ? () => setDropdownClosed(false) : undefined}
                  >
                    <Link
                      href={link.href}
                      onClick={link.dropdown ? selectFromDropdown : undefined}
                      aria-current={pathname === link.href ? "page" : undefined}
                      data-active={active || undefined}
                      className={`flex items-center gap-3 rounded-full px-11 py-5 text-[max(.8rem,13.5px)] font-semibold whitespace-nowrap transition ${
                        active
                          ? "bg-gold-grad text-navy-deep shadow-md"
                          : "text-white/90 hover:bg-white/10 hover:text-gold-light"
                      }`}
                    >
                      {t(`nav.${link.key}`)}
                      {link.dropdown && (
                        <Icon name="chevron" className="size-8 transition-transform duration-300 group-hover:rotate-180" />
                      )}
                    </Link>
                    {link.dropdown && !dropdownClosed && (
                      <ServicesDropdown pathname={pathname} onSelect={selectFromDropdown} services={serviceItems} />
                    )}
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* Location aur phone upar ki top bar mein; yahan sirf account, Book Now, menu (kabhi kat-te nahi) */}
          <div className="flex shrink-0 items-center gap-10 max-[359px]:gap-6">
            {/* Top bar band ho to desktop par phone yahan (sirf icon, taaki header bhare nahi) */}
            {!showTopBar && (
              <a
                href={tel}
                aria-label={t("header.callUsAria", { phone: site.phone })}
                title={site.phone}
                className="hidden size-28 items-center justify-center rounded-full border border-gold/60 text-gold-light transition hover:bg-gold hover:text-navy-deep desk:flex"
              >
                <Icon name="phone" className="size-13" />
              </a>
            )}
            {/* Top bar band ho to language toggle yahan (desktop) */}
            {!showTopBar && <LanguageSwitch className="hidden text-[max(.8rem,13.5px)] text-white/90 hover:text-gold-light desk:flex" />}
            {/* Customer account: login ho to naam, warna Sign in */}
            <Link
              href={accountHref}
              aria-label={signedIn ? t("header.myAccountAria", { name: customer.name }) : t("header.signIn")}
              aria-current={pathname === "/account" ? "page" : undefined}
              className={`group/acc flex items-center gap-6 transition ${status === "loading" ? "opacity-0" : "opacity-100"}`}
            >
              <span className="flex size-28 items-center justify-center rounded-full border border-gold/60 text-gold-light transition group-hover/acc:bg-gold group-hover/acc:text-navy-deep">
                <Icon name="user" className="size-13" />
              </span>
              <span className="hidden max-w-90 truncate text-[max(.8rem,13.5px)] font-semibold whitespace-nowrap transition group-hover/acc:text-gold-light desk:block">
                {signedIn ? customer.name.split(" ")[0] : t("header.signIn")}
              </span>
            </Link>
            <Link
              href="/book"
              className={`${goldButton} relative shrink-0 gap-5! whitespace-nowrap overflow-hidden rounded-full! px-12 py-7 max-[359px]:px-8 text-[max(.95rem,13.5px)] after:absolute after:inset-y-0 after:-left-1/2 after:w-1/3 after:-skew-x-12 after:bg-white/50 after:transition-all after:duration-700 hover:after:left-[130%] desk:py-6 desk:text-[max(.8rem,13.5px)]`}
            >
              {t("common.bookNow")}
            </Link>
            <button
              type="button"
              className="relative flex size-30 items-center justify-center rounded-[.7rem] border border-white/20 bg-white/5 desk:hidden"
              aria-label={open ? t("header.closeMenu") : t("header.openMenu")}
              aria-expanded={open}
              aria-controls="mobile-menu"
              onClick={() => setOpen(!open)}
            >
              {/* Teen line jo X ban jati hain */}
              {[
                open ? "rotate-45" : "-translate-y-5",
                open ? "opacity-0" : "",
                open ? "-rotate-45" : "translate-y-5",
              ].map((state, i) => (
                <span key={i} className={`absolute h-[2px] w-15 rounded-full bg-white transition-all duration-300 ${state}`} />
              ))}
            </button>
          </div>
        </div>

        {/* Neeche ki gold line */}
        <div className="absolute inset-x-0 bottom-0 h-px bg-linear-to-r from-transparent via-gold to-transparent" />
      </header>

      {/* header ke bahar rakha hai, warna backdrop-blur sidebar ko header ke andar band kar deta */}
      <MobileMenu open={open} pathname={pathname} onClose={() => setOpen(false)} services={serviceItems} />
    </>
  );
}
