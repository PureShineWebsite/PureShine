"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslations } from "next-intl";
import Icon from "./Icon";

// Apna dropdown (native <select> ki jagah): har browser mein ek jaisa dikhta hai,
// lamba text "..." ho jata hai aur chevron se nahi takrata.
// List body mein portal se khulti hai, isliye card ka overflow-hidden ise nahi kaatta.
// options: [{ value, label, short?, badge?, disabled? }]  (short = band button mein dikhne wala chhota label)

const LIST_MAX = 288; // px
const GAP = 6;

export default function Dropdown({
  name,
  value,
  options,
  onChange,
  placeholder,
  required = false,
  disabled = false,
  className = "",
}) {
  const t = useTranslations("fields");
  const id = useId();
  const buttonRef = useRef(null);
  const listRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [pos, setPos] = useState(null);

  const selected = options.find((o) => o.value === value);
  const enabled = options.map((o, i) => (o.disabled ? -1 : i)).filter((i) => i >= 0);

  const place = useCallback(() => {
    const r = buttonRef.current?.getBoundingClientRect();
    if (!r) return;
    // Upar fixed header ke neeche hi khule
    const header = document.querySelector("header")?.getBoundingClientRect();
    const topLimit = header && header.bottom > 0 ? header.bottom : 0;
    const below = window.innerHeight - r.bottom - GAP * 2;
    const above = r.top - topLimit - GAP * 2;
    const up = below < 200 && above > below;
    setPos({
      left: r.left,
      minWidth: r.width,
      // Lamba text ho to list field se chaudi ho sakti hai, par screen se bahar nahi
      maxWidth: Math.max(r.width, window.innerWidth - r.left - 12),
      maxHeight: Math.max(120, Math.min(LIST_MAX, up ? above : below)),
      ...(up ? { bottom: window.innerHeight - r.top + GAP } : { top: r.bottom + GAP }),
    });
  }, []);

  const show = () => {
    if (disabled) return;
    place();
    const current = options.findIndex((o) => o.value === value && !o.disabled);
    setActive(current >= 0 ? current : (enabled[0] ?? -1));
    setOpen(true);
  };

  const choose = (index) => {
    const option = options[index];
    if (!option || option.disabled) return;
    onChange({ target: { name, value: option.value } });
    setOpen(false);
    buttonRef.current?.focus();
  };

  // Bahar click, page scroll ya resize par band
  useEffect(() => {
    if (!open) return undefined;
    const outside = (e) => {
      // Apna label bhi "andar" gina jata hai: label click button ko hi toggle karta hai
      const own = buttonRef.current?.closest("label") ?? buttonRef.current;
      if (!own?.contains(e.target) && !listRef.current?.contains(e.target)) setOpen(false);
    };
    const scroll = (e) => {
      if (!listRef.current?.contains(e.target)) setOpen(false);
    };
    const close = () => setOpen(false);
    document.addEventListener("pointerdown", outside);
    window.addEventListener("scroll", scroll, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("pointerdown", outside);
      window.removeEventListener("scroll", scroll, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  // Keyboard se chuna hua option dikhta rahe
  useEffect(() => {
    if (open && active >= 0) document.getElementById(`${id}-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [open, active, id]);

  const move = (step) => {
    if (!enabled.length) return;
    const at = enabled.indexOf(active);
    const next = at < 0 ? 0 : (at + step + enabled.length) % enabled.length;
    setActive(enabled[next]);
  };

  const onKeyDown = (e) => {
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        show();
      }
      return;
    }
    const keys = {
      ArrowDown: () => move(1),
      ArrowUp: () => move(-1),
      Home: () => setActive(enabled[0] ?? -1),
      End: () => setActive(enabled.at(-1) ?? -1),
      Enter: () => choose(active),
      " ": () => choose(active),
      Escape: () => setOpen(false),
    };
    if (e.key === "Tab") setOpen(false);
    else if (keys[e.key]) {
      e.preventDefault();
      keys[e.key]();
    }
  };

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-activedescendant={open && active >= 0 ? `${id}-${active}` : undefined}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKeyDown}
        className={`flex min-w-0 cursor-pointer items-center gap-8 text-left disabled:cursor-not-allowed ${className}`}
      >
        <span className={`min-w-0 flex-1 truncate ${selected ? "" : "text-muted/70"}`}>
          {selected ? (selected.short ?? selected.label) : (placeholder ?? t("select"))}
        </span>
        <Icon
          name="chevron"
          className={`size-10 shrink-0 text-navy/70 transition-transform duration-200 motion-reduce:transition-none ${open ? "rotate-180" : ""}`}
        />
      </button>

      {/* Native form validation ke liye (required) */}
      <input
        tabIndex={-1}
        aria-hidden="true"
        name={name}
        required={required}
        value={value}
        onChange={() => {}}
        className="pointer-events-none absolute bottom-0 left-1/2 h-px w-px opacity-0"
      />

      {open &&
        pos &&
        createPortal(
          <ul
            ref={listRef}
            id={`${id}-list`}
            role="listbox"
            style={{ left: pos.left, minWidth: pos.minWidth, maxWidth: pos.maxWidth, top: pos.top, bottom: pos.bottom, maxHeight: pos.maxHeight }}
            className="fixed z-80 w-max overflow-y-auto overscroll-contain rounded-[.9rem] border border-gold/60 bg-white p-4 text-[length:max(.82rem,var(--min-sub))] font-medium text-navy shadow-[0_1.2rem_2.8rem_rgb(11_31_75/0.22)] [scrollbar-width:thin]"
          >
            {options.map((option, i) => {
              const isSelected = option.value === value;
              return (
                <li
                  key={option.value}
                  id={`${id}-${i}`}
                  role="option"
                  aria-selected={isSelected}
                  aria-disabled={option.disabled || undefined}
                  onPointerDown={(e) => e.preventDefault()}
                  onPointerEnter={() => !option.disabled && setActive(i)}
                  onClick={() => choose(i)}
                  className={`flex min-h-36 items-center gap-16 rounded-[.6rem] px-12 py-6 transition-colors desk:min-h-28 ${
                    option.disabled
                      ? "cursor-not-allowed opacity-45"
                      : isSelected
                        ? "cursor-pointer bg-navy text-white"
                        : `cursor-pointer ${i === active ? "bg-[#fff1cc]" : ""}`
                  } ${i > 0 ? "mt-2" : ""}`}
                >
                  <span className="min-w-0 flex-1 break-words">{option.label}</span>
                  {option.badge && <Badge inverted={isSelected}>{option.badge}</Badge>}
                  {isSelected && <Icon name="tick" className="size-10 shrink-0 text-gold-light" />}
                </li>
              );
            })}
          </ul>,
          document.body
        )}
    </>
  );
}

function Badge({ children, inverted = false }) {
  return (
    <span
      className={`shrink-0 rounded-full px-7 py-1 text-(length:--min-text) leading-snug font-semibold ${
        inverted ? "bg-white/15 text-gold-light" : "bg-gold/18 text-[#8a5f0f]"
      }`}
    >
      {children}
    </span>
  );
}
