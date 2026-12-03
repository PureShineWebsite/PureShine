"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { navLinks, services, site } from "@/lib/site";
import Icon from "./Icon";
import MobileMenu from "./MobileMenu";
import { goldButton, Logo } from "./ui";

const tel = `tel:${site.phone.replace(/\s/g, "")}`;

function ServicesDropdown({ pathname, onSelect, services: serviceItems }) {
  return (
    // pt-12 se hover beech mein nahi tootta
    <div className="invisible absolute top-full left-1/2 z-20 w-250 -translate-x-1/2 translate-y-6 pt-12 opacity-0 transition-all duration-300 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100">
      <div className="overflow-hidden rounded-[1rem] bg-white text-ink shadow-2xl ring-1 ring-navy/10">
        <div className="h-3 bg-gold-grad" />
        <ul className="grid grid-cols-1 gap-2 p-7">
          {serviceItems.map((s) => {
            const current = pathname === `/services/${s.slug}`;
            return (
              <li key={s.slug}>
                <Link
                  href={`/services/${s.slug}`}
                  onClick={onSelect}
                  aria-current={current ? "page" : undefined}
                  className={`group/item flex items-center gap-10 rounded-[.7rem] p-7 transition hover:bg-gold/12 ${current ? "bg-gold/15" : ""}`}
                >
                  <span
                    className={`flex size-34 shrink-0 items-center justify-center rounded-[.7rem] transition group-hover/item:bg-gold group-hover/item:text-navy-deep ${
                      current ? "bg-gold text-navy-deep" : "bg-navy text-gold-light"
                    }`}
                  >
                    <Icon name={s.icon} className="size-18" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[max(.83rem,13.5px)] font-semibold text-navy">{s.title}</span>
                    <span className="block text-(length:--min-text) leading-[1.4] text-muted">{s.text}</span>
                  </span>
                  <Icon
                    name="arrow"
                    className="size-11 -translate-x-4 text-gold opacity-0 transition group-hover/item:translate-x-0 group-hover/item:opacity-100"
                  />
                </Link>
              </li>
            );
          })}
        </ul>
        <Link
          href="/services"
          onClick={onSelect}
          className="flex items-center justify-center gap-6 bg-navy py-9 text-[max(.8rem,13.5px)] font-semibold text-white transition hover:bg-navy-deep hover:text-gold-light"
        >
          View all services
          <Icon name="arrow" className="size-10" />
        </Link>
      </div>
    </div>
  );
}

export default function Header({ serviceItems = services }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [dropdownClosed, setDropdownClosed] = useState(false);
  const [lastPath, setLastPath] = useState(pathname);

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
          <Link href="/" aria-label={`${site.brand} home`} className="shrink-0 transition hover:scale-105">
            <Logo preload className={`h-40 transition-all duration-300 max-[359px]:h-32 ${scrolled ? "desk:h-36" : "desk:h-44"}`} />
          </Link>

          <nav aria-label="Main" className="hidden desk:block">
            <ul className="flex items-center gap-2 rounded-full border border-white/12 bg-white/6 p-3">
              {navLinks.map((link) => {
                const active = isActive(link.href);
                return (
                  <li
                    key={link.href}
                    className={link.dropdown ? "group relative" : "relative"}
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
                      {link.label}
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

          <div className="flex items-center gap-10 max-[359px]:gap-6">
            <a href={tel} aria-label={`Call ${site.phone}`} className="group/call hidden items-center gap-8 desk:flex">
              <span className="flex size-28 items-center justify-center rounded-full border border-gold/60 text-gold-light transition group-hover/call:bg-gold group-hover/call:text-navy-deep">
                <Icon name="phone" className="size-13" />
              </span>
              <span className="hidden leading-tight whitespace-nowrap min-[80rem]:block">
                <span className="block text-(length:--min-text) text-white/60">Call us</span>
                <span className="block text-[max(.8rem,13.5px)] font-semibold transition group-hover/call:text-gold-light">
                  {site.phone}
                </span>
              </span>
            </a>
            <Link
              href="/contact"
              className={`${goldButton} relative gap-5! overflow-hidden rounded-full! px-12 py-7 max-[359px]:px-8 text-[max(.95rem,13.5px)] after:absolute after:inset-y-0 after:-left-1/2 after:w-1/3 after:-skew-x-12 after:bg-white/50 after:transition-all after:duration-700 hover:after:left-[130%] desk:py-6 desk:text-[max(.8rem,13.5px)]`}
            >
              Get a Quote
            </Link>
            <button
              type="button"
              className="relative flex size-30 items-center justify-center rounded-[.7rem] border border-white/20 bg-white/5 desk:hidden"
              aria-label={open ? "Close menu" : "Open menu"}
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
