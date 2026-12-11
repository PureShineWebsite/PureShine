"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useId, useState } from "react";
import skyline from "@/public/images/why-skyline.png";
import { navLinks, serviceCategory, serviceGroups, services, site } from "@/lib/site";
import Icon from "./Icon";
import { Logo } from "./ui";

const tel = `tel:${site.phone.replace(/\s/g, "")}`;
const mapLink = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(site.address.join(", "))}`;

// label / title: messages ke "footer" mein
const quickActions = [
  { icon: "phone", label: "callUs", href: tel },
  { icon: "whatsapp", label: "whatsappUs", href: `https://wa.me/${site.whatsapp}`, external: true },
  { icon: "mail", label: "emailUs", href: `mailto:${site.email}` },
];

// ltr: phone / email / website RTL mein bhi ulte na dikhein
const contacts = [
  { icon: "pin", title: "address", lines: site.address, href: mapLink, external: true },
  { icon: "phone", title: "phone", lines: [site.phone], href: tel, ltr: true },
  { icon: "mail", title: "email", lines: [site.email], href: `mailto:${site.email}`, ltr: true },
  { icon: "globe", title: "website", lines: [site.website], href: `https://${site.website}`, external: true, ltr: true },
];

const external = { target: "_blank", rel: "noopener noreferrer" };

function Column({ title, delay, className = "", children }) {
  return (
    <div data-reveal="up" style={{ "--delay": `${delay}ms` }} className={`min-w-0 ${className}`}>
      <h2 className="title-card font-bold">
        {title}
        <span className="mt-6 block h-3 w-30 rounded-full bg-gold-grad" />
      </h2>
      {children}
    </div>
  );
}

// Mobile par heading tap karke khulne wala column (dropdown); desktop par hamesha khula
function CollapsibleColumn({ title, delay, className = "", children }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  return (
    <div
      data-reveal="up"
      style={{ "--delay": `${delay}ms` }}
      className={`min-w-0 border-b border-white/10 pb-14 desk:border-0 desk:pb-0 ${className}`}
    >
      <h2 className="title-card font-bold">
        {/* Mobile: button */}
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((v) => !v)}
          className="flex w-full items-center justify-between gap-10 text-left desk:hidden"
        >
          <span>{title}</span>
          <Icon
            name="chevron"
            className={`size-14 shrink-0 text-gold-light transition-transform duration-300 ${open ? "rotate-180" : ""}`}
          />
        </button>
        {/* Desktop: sirf heading */}
        <span className="hidden desk:block">
          {title}
          <span className="mt-6 block h-3 w-30 rounded-full bg-gold-grad" />
        </span>
      </h2>
      <div id={panelId} className={open ? "block" : "hidden desk:block"}>
        {children}
      </div>
    </div>
  );
}

function LinkList({ items }) {
  return (
    <ul className="mt-12 grid gap-9 desk:mt-14 desk:gap-7">
      {items.map((item) => (
        <li key={item.href}>
          <Link
            href={item.href}
            className="group copy-sm inline-flex items-center gap-8 text-white/75 transition hover:text-gold-light"
          >
            {/* Hover par gold dot lamba ho jata hai */}
            <span className="h-5 w-5 shrink-0 rounded-full bg-gold transition-all duration-300 group-hover:w-12" />
            {item.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function Footer({ serviceItems = services }) {
  const t = useTranslations();
  return (
    <footer className="relative isolate overflow-hidden bg-linear-to-br from-[#0d2758] via-[#091b45] to-[#040d29] text-white">
      <div className="h-4 bg-gold-grad" />

      {/* Halki Riyadh skyline */}
      <Image
        src={skyline}
        alt=""
        sizes="(min-width: 980px) 40vw, 90vw"
        className="pointer-events-none absolute end-0 bottom-0 -z-10 h-auto w-full opacity-12 rtl:-scale-x-100 desk:w-2/5"
      />

      <div className="wrap grid grid-cols-1 gap-y-14 py-32 desk:grid-cols-[1.2fr_0.75fr_1.55fr_1.25fr] desk:gap-30 desk:py-36">
        {/* Brand */}
        <div data-reveal="up" className="mb-14 desk:mb-0">
          <Link href="/" aria-label={t("common.homeLink", { brand: site.brand })} className="inline-block transition hover:scale-105">
            <Logo className="h-90 desk:h-96" />
          </Link>
          <p className="copy-sm mt-14 max-w-260 text-white/75">
            {t("footer.blurb")}
          </p>
          <ul className="mt-18 flex gap-10">
            {quickActions.map((a) => (
              <li key={a.icon}>
                <a
                  href={a.href}
                  aria-label={t(`footer.${a.label}`)}
                  title={t(`footer.${a.label}`)}
                  {...(a.external && external)}
                  className="flex size-38 items-center justify-center rounded-full border border-white/20 bg-white/5 text-gold-light transition duration-300 hover:-translate-y-3 hover:border-gold hover:bg-gold hover:text-navy-deep desk:size-32"
                >
                  <Icon name={a.icon} className="size-17 desk:size-15" />
                </a>
              </li>
            ))}
          </ul>
        </div>

        <CollapsibleColumn title={t("footer.quickLinks")} delay={100}>
          <LinkList
            items={[
              ...navLinks.map((link) => ({ label: t(`nav.${link.key}`), href: link.href })),
              { label: t("footer.bookService"), href: "/book" },
              { label: t("footer.myBookings"), href: "/account" },
            ]}
          />
        </CollapsibleColumn>

        {/* Cleaning aur Maintenance saath-saath, taaki footer lamba na ho */}
        <CollapsibleColumn title={t("footer.ourServices")} delay={200}>
          <div className="grid gap-x-20 sm:grid-cols-2">
            {serviceGroups.map((group) => {
              const items = serviceItems.filter((s) => serviceCategory(s) === group.key);
              if (!items.length) return null;
              return (
                <div key={group.key} className="min-w-0">
                  <p className="mt-14 text-(length:--min-text) font-bold tracking-[0.15em] text-gold-light/80 uppercase">
                    {t(`groups.${group.key}.short`)}
                  </p>
                  <LinkList items={items.map((s) => ({ label: s.title, href: `/services/${s.slug}` }))} />
                </div>
              );
            })}
          </div>
        </CollapsibleColumn>

        <Column title={t("footer.getInTouch")} delay={300} className="mt-14 desk:mt-0">
          <ul className="mt-14 grid gap-12 sm:grid-cols-2 desk:grid-cols-1">
            {contacts.map((c) => (
              <li key={c.title}>
                <a href={c.href} {...(c.external && external)} className="group flex items-start gap-10">
                  <span className="flex size-30 shrink-0 items-center justify-center rounded-[.8rem] bg-white/8 text-gold-light transition group-hover:bg-gold group-hover:text-navy-deep">
                    <Icon name={c.icon} className="size-15" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-(length:--min-text) text-white/55">{t(`footer.${c.title}`)}</span>
                    <span className="copy-sm block font-medium [overflow-wrap:anywhere] transition group-hover:text-gold-light">
                      {c.lines.map((line) => (
                        <span key={line} className="block" dir={c.ltr ? "ltr" : undefined}>
                          {line}
                        </span>
                      ))}
                    </span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </Column>
      </div>

      {/* Neeche ki patti */}
      <div className="border-t border-white/10 bg-[#030a21]/70">
        <div className="wrap flex flex-col items-center gap-12 py-16 text-center desk:flex-row desk:justify-between desk:py-12 desk:text-left">
          <p className="copy-sm text-white/70">
            © {site.year} <span className="font-semibold text-gold-light">{site.brand}</span>. {t("footer.rights")}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-10">
            <span className="copy-sm flex items-center gap-6 rounded-full border border-white/15 px-12 py-3 text-white/70">
              <Icon name="document" className="size-11 text-gold-light" />
              {t("footer.cr", { cr: site.cr })}
            </span>
            <span className="copy-sm flex items-center gap-6 rounded-full border border-white/15 px-12 py-3 text-white/70">
              <Icon name="database" className="size-11 text-gold-light" />
              {t("footer.vat", { vat: site.vat })}
            </span>
            <a
              href="#top"
              aria-label={t("footer.backToTop")}
              title={t("footer.backToTop")}
              className="flex size-30 items-center justify-center rounded-full bg-gold-grad text-navy-deep shadow-md transition hover:-translate-y-3 desk:size-26"
            >
              <Icon name="chevron" className="size-14 rotate-180" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
