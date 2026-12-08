"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { navLinks, serviceCategory, serviceGroups, site } from "@/lib/site";
import Icon from "./Icon";
import { Logo } from "./ui";
import useCustomer from "./useCustomer";

// Mobile sidebar: right side se slide hokar khulta hai
export default function MobileMenu({ open, pathname, onClose, services = [] }) {
  const [servicesOpen, setServicesOpen] = useState(pathname.startsWith("/services"));
  const closeButton = useRef(null);
  const { status, customer } = useCustomer();
  const signedIn = status === "customer";

  useEffect(() => {
    if (open) closeButton.current?.focus({ preventScroll: true });
  }, [open]);

  // Sidebar khula ho to peeche ka page scroll na ho; Escape ya desktop size par band
  useEffect(() => {
    if (!open) return;
    const desktop = window.matchMedia("(min-width: 61.25rem)");
    const onKey = (e) => e.key === "Escape" && onClose();
    const onResize = (e) => e.matches && onClose();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    desktop.addEventListener("change", onResize);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
      desktop.removeEventListener("change", onResize);
    };
  }, [open, onClose]);

  const isActive = (href) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <div
      id="mobile-menu"
      inert={!open}
      // Band hote waqt animation poora hone ke baad chhupta hai
      className={`fixed inset-0 z-[60] overflow-hidden text-white desk:hidden ${
        open ? "visible" : "invisible [transition:visibility_0s_.3s]"
      }`}
    >
      {/* Bahar tap karne par band */}
      <button
        type="button"
        tabIndex={-1}
        aria-label="Close menu overlay"
        onClick={onClose}
        className={`absolute inset-0 size-full cursor-default bg-black/60 backdrop-blur-xs transition-opacity duration-300 motion-reduce:transition-none ${
          open ? "opacity-100" : "opacity-0"
        }`}
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        className={`absolute inset-y-0 right-0 flex w-[85%] max-w-260 flex-col border-l-2 border-gold bg-linear-to-b from-[#0c2352] to-navy-deep shadow-2xl transition-transform duration-300 ease-out motion-reduce:transition-none ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between gap-10 border-b border-white/10 px-16 py-14">
          <Link href="/" aria-label={`${site.brand} home`} onClick={onClose}>
            <Logo className="h-48" />
          </Link>
          <button
            ref={closeButton}
            type="button"
            aria-label="Close menu"
            onClick={onClose}
            className="flex size-30 shrink-0 items-center justify-center rounded-[.7rem] border border-white/20 bg-white/5 transition hover:border-gold hover:text-gold-light"
          >
            <Icon name="close" className="size-16" />
          </button>
        </div>

        <nav aria-label="Mobile" className="flex-1 overflow-y-auto overscroll-contain px-12 py-14">
          <ul className="grid gap-4">
            {navLinks.map((link, i) => {
              const active = isActive(link.href);
              return (
                <li
                  key={link.href}
                  // Link ek-ek karke andar aate hain
                  style={{ transitionDelay: open ? `${120 + i * 50}ms` : "0ms" }}
                  className={`transition duration-300 motion-reduce:transition-none ${
                    open ? "translate-x-0 opacity-100" : "translate-x-24 opacity-0"
                  }`}
                >
                  <div
                    className={`flex items-center rounded-[.8rem] border-l-3 transition ${
                      active ? "border-gold bg-white/10" : "border-transparent"
                    }`}
                  >
                    <Link
                      href={link.href}
                      onClick={onClose}
                      aria-current={pathname === link.href ? "page" : undefined}
                      className="flex flex-1 items-center gap-10 px-10 py-9 text-[1.05rem] font-semibold"
                    >
                      <Icon name={link.icon} className={`size-17 ${active ? "text-gold-light" : "text-white/60"}`} />
                      {link.label}
                    </Link>
                    {link.dropdown && (
                      <button
                        type="button"
                        aria-label="Show services"
                        aria-expanded={servicesOpen}
                        onClick={() => setServicesOpen(!servicesOpen)}
                        className="px-14 py-10 text-gold-light"
                      >
                        <Icon
                          name="chevron"
                          className={`size-14 transition-transform duration-300 ${servicesOpen ? "rotate-180" : ""}`}
                        />
                      </button>
                    )}
                  </div>
                  {link.dropdown && servicesOpen && (
                    <ul className="mt-4 ml-18 grid gap-2 border-l border-white/15 pl-8">
                      {serviceGroups.flatMap((group) => {
                        const items = services.filter((s) => serviceCategory(s) === group.key);
                        if (!items.length) return [];
                        return [
                          <li
                            key={`group-${group.key}`}
                            className="px-8 pt-8 pb-2 text-[.72rem] font-bold tracking-[0.15em] text-gold-light/80 uppercase"
                          >
                            {group.short}
                          </li>,
                          ...items.map((s) => {
                            const current = pathname === `/services/${s.slug}`;
                            return (
                              <li key={s.slug}>
                                <Link
                                  href={`/services/${s.slug}`}
                                  onClick={onClose}
                                  aria-current={current ? "page" : undefined}
                                  className={`flex items-center gap-8 rounded-[.6rem] px-8 py-7 text-[.95rem] font-medium ${
                                    current ? "bg-gold/15 text-gold-light" : "text-white/85"
                                  }`}
                                >
                                  <Icon name={s.icon} className="size-14 text-gold" />
                                  {s.title}
                                </Link>
                              </li>
                            );
                          }),
                        ];
                      })}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Neeche fixed buttons */}
        <div className="grid grid-cols-2 gap-10 border-t border-white/10 px-14 py-14">
          <Link
            href={signedIn ? "/account" : "/login"}
            onClick={onClose}
            aria-current={pathname === "/account" ? "page" : undefined}
            className="col-span-2 flex items-center justify-center gap-8 rounded-[.8rem] border border-gold/40 bg-white/5 px-12 py-9 text-[.95rem] font-semibold transition hover:border-gold"
          >
            <Icon name="user" className="size-15 text-gold-light" />
            {signedIn ? (
              <span className="truncate">
                <span className="font-medium text-white/70">My account · </span>
                {customer.name.split(" ")[0]}
              </span>
            ) : (
              "Sign in / Create account"
            )}
          </Link>
          <Link
            href="/track"
            onClick={onClose}
            aria-current={pathname === "/track" ? "page" : undefined}
            className="col-span-2 flex items-center justify-center gap-8 rounded-[.8rem] border border-gold/40 bg-white/5 px-12 py-9 text-[.95rem] font-semibold transition hover:border-gold"
          >
            <Icon name="clipboard" className="size-15 text-gold-light" />
            <span>
              <span className="font-medium text-white/70">Already booked? </span>
              Track booking
            </span>
          </Link>
          <a
            href={`tel:${site.phone.replace(/\s/g, "")}`}
            className="flex items-center justify-center gap-6 rounded-full border border-white/30 py-9 text-[.95rem] font-semibold"
          >
            <Icon name="phone" className="size-13 text-gold-light" />
            Call Us
          </a>
          <a
            href={`https://wa.me/${site.whatsapp}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-7 rounded-full bg-[#1da851] py-9 text-[.95rem] font-semibold text-white shadow-md transition hover:bg-[#178a42]"
          >
            <Icon name="whatsapp" className="size-16" />
            WhatsApp
          </a>
        </div>
      </aside>
    </div>
  );
}
