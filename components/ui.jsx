import Image from "next/image";
import logo from "@/public/images/logo.png";
import { site } from "@/lib/site";
import Icon from "./Icon";

export const goldButton =
  "inline-flex items-center justify-center gap-6 whitespace-nowrap rounded-[.5rem] bg-gold-grad font-semibold text-navy-deep shadow-md transition hover:brightness-105 hover:-translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold";

// Inner pages ke buttons (goldButton ya outlineButton ke saath lagao)
export const buttonSize = "copy-sm px-18 py-8 desk:py-6";

export const outlineButton =
  "inline-flex items-center justify-center gap-6 whitespace-nowrap rounded-[.5rem] border border-navy/30 font-semibold text-navy transition hover:bg-navy hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy";

export function Pill({ children, variant = "soft", className = "" }) {
  const styles = {
    soft: "bg-[#f8e3ae] text-navy",
    outline: "border border-gold text-gold-light",
  };
  return (
    <span
      className={`inline-block rounded-full px-10 py-2 text-[length:max(.77rem,var(--min-text))] font-semibold desk:py-[.15rem] ${styles[variant]} ${className}`}
    >
      {children}
    </span>
  );
}

export function SectionHeading({ pill, title, text, center = false }) {
  return (
    <div data-reveal="up" className={center ? "mx-auto max-w-460 text-center" : ""}>
      <Pill>{pill}</Pill>
      <h2 className="title-section mt-8 font-bold text-navy">{title}</h2>
      {text && <p className="copy mt-8 text-muted">{text}</p>}
    </div>
  );
}

// Beech mein aligned section heading, gold highlight ke saath
export function SectionTitle({ eyebrow, title, highlight, text }) {
  const line = <span className="h-3 w-24 rounded-full bg-gold-grad" />;
  return (
    <div data-reveal="up" className="flex flex-col items-center text-center">
      <p className="flex items-center gap-10 text-(length:--min-text) font-bold tracking-[0.2em] text-[#9a6c14] uppercase">
        {line}
        {eyebrow}
        {line}
      </p>
      <h2 className="mt-8 text-[1.75rem] leading-[1.2] font-bold text-navy desk:text-[2.15rem]">
        {title}{" "}
        <span className="bg-linear-to-b from-[#e8b64a] to-[#b9821f] bg-clip-text text-transparent">
          {highlight}
        </span>
      </h2>
      {text && <p className="copy mt-8 max-w-420 text-muted">{text}</p>}
    </div>
  );
}

// Navy background par gold border wala chhota label
export function GoldBadge({ icon, children }) {
  return (
    <p className="copy-sm inline-flex items-center gap-7 rounded-full border border-gold bg-gold/5 px-14 py-4 font-semibold text-gold-light">
      <Icon name={icon} className="size-13" />
      {children}
    </p>
  );
}

export function CheckList({ items, className = "" }) {
  return (
    <ul className={`grid gap-8 ${className}`}>
      {items.map((item) => (
        <li key={item} className="copy-sm flex items-start gap-8 font-medium">
          <span className="mt-1 flex size-15 shrink-0 items-center justify-center rounded-full bg-gold-grad text-navy-deep">
            <Icon name="tick" className="size-9" />
          </span>
          {item}
        </li>
      ))}
    </ul>
  );
}

// Logo red hai aur white background par bana hai, isliye navy par white badge mein dikhate hain
export function Logo({ className = "", preload = false }) {
  return (
    <Image
      src={logo}
      alt={site.brand}
      preload={preload}
      quality={90}
      sizes="(min-width: 980px) 120px, 100px"
      className={`w-auto shrink-0 rounded-lg bg-white p-4 shadow-sm ${className}`}
    />
  );
}
