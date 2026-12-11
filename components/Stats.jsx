import Icon from "./Icon";

const defaultStats = [
  { icon: "building", top: "10+", bottom: "Years of Service" },
  { icon: "users", top: "Trusted by", bottom: "Businesses" },
  { icon: "pin", top: "Across", bottom: "Saudi Arabia" },
  { icon: "star", top: "Reliable &", bottom: "Professional" },
];

// overlap: cards upar wale banner par thode chadhe hue dikhein
export default function Stats({ overlap = true, items = defaultStats }) {
  return (
    <div className={`wrap relative z-20 ${overlap ? "-mt-34 desk:-mt-33" : "pt-24 desk:pt-30"}`}>
      <ul className="grid grid-cols-2 gap-10 desk:grid-cols-4 desk:gap-16">
        {items.map((s, i) => (
          <li key={s.id ?? s.bottom_text ?? s.bottom} data-reveal="up" style={{ "--delay": `${i * 110}ms` }}>
            <div className="group card-shadow relative flex h-full flex-col items-center gap-10 overflow-hidden rounded-[1.2rem] border border-navy/5 bg-white px-10 py-16 text-center transition duration-300 hover:-translate-y-4 hover:shadow-xl desk:flex-row desk:gap-12 desk:px-14 desk:py-20 desk:text-left">
              {/* Neeche-right ki halki gold lehar */}
              <svg
                viewBox="0 0 100 30"
                preserveAspectRatio="none"
                className="pointer-events-none absolute end-0 bottom-0 h-26 w-3/5 text-gold/20 rtl:-scale-x-100 transition-colors duration-500 group-hover:text-gold/40"
                aria-hidden="true"
              >
                <path fill="currentColor" d="M100 0C80 18 45 27 0 30H100Z" />
              </svg>
              <span className="relative flex size-40 shrink-0 items-center justify-center rounded-[1rem] bg-linear-to-br from-[#15336f] to-navy-deep text-gold-light shadow-md transition duration-300 group-hover:rotate-6 desk:size-38">
                <Icon name={s.icon} className="size-22" />
              </span>
              <span className="relative leading-tight">
                <strong className="block text-[1.25rem] font-bold whitespace-nowrap text-navy desk:text-[max(1.1rem,var(--min-text))]">
                  {s.top_text ?? s.top}
                </strong>
                <span className="copy-sm mt-2 block font-medium text-muted">{s.bottom_text ?? s.bottom}</span>
              </span>
              {/* Hover par neeche gold line */}
              <span className="absolute inset-x-0 bottom-0 h-3 origin-left scale-x-0 bg-gold-grad transition-transform duration-500 group-hover:scale-x-100" />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
