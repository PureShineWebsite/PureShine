import Icon from "./Icon";

// Card ke neeche-right mein halki sajawat
const art = {
  spray: (
    <>
      <path d="M34 40h20l6 13v28a5 5 0 0 1-5 5H33a5 5 0 0 1-5-5V53zM38 40v-9h12v9M36 31V19h22l9 7H55v5M37 31c-1 6-5 9-10 9" />
    </>
  ),
  skyline: (
    <path d="M2 86h106M8 86V70h10v16M22 86V60h9v26M27 60v-9M35 86V50l5-9 5 9v36M49 86V64h10v22M63 86V40l4-12 4 12v46M77 86l3-80h21l3 80M84 6c0 20 3 29 6.500 29S97 26 97 6" />
  ),
  shield: <path d="M42 8 12 19v24c0 21 13 33 30 41 17-8 30-20 30-41V19zM29 45l10 10 18-20" />,
};

const values = [
  {
    icon: "mission",
    art: "spray",
    title: "Our Mission",
    text: "To provide reliable, professional and well-managed cleaning staff for homes, offices and businesses.",
  },
  {
    icon: "eye",
    art: "skyline",
    title: "Our Vision",
    text: "To be a cleaning workforce partner that people across Saudi Arabia trust and return to.",
  },
  {
    icon: "heart",
    art: "shield",
    title: "Our Values",
    text: "Reliability, professionalism and a clear focus on what each client needs.",
  },
];

export default function MissionVision() {
  const dash = <span className="h-3 w-30 rounded-full bg-gold-grad" />;

  return (
    <section className="relative isolate mt-36 overflow-hidden bg-linear-to-br from-[#eef1fa] via-white to-[#f3f5fc] pt-28 pb-56 desk:mt-40 desk:pt-28 desk:pb-62">
      {/* Halki safed leharein */}
      <svg
        viewBox="0 0 1000 400"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 -z-10 size-full"
        aria-hidden="true"
      >
        <path d="M0 90C180 10 330 120 520 60S860 0 1000 70V0H0Z" fill="#fff" opacity=".8" />
        <path d="M0 400V260C200 330 380 230 600 300S880 340 1000 250V400Z" fill="#e7ecf8" opacity=".6" />
      </svg>

      <div className="wrap">
        <div data-reveal="up" className="flex flex-col items-center text-center">
          <p className="flex items-center gap-12 text-(length:--min-sub) font-bold tracking-[0.25em] text-navy uppercase">
            {dash}
            What Drives Us
            {dash}
          </p>
          <h2 className="mt-6 text-[1.55rem] leading-[1.2] font-bold text-navy desk:text-[2rem]">
            Mission, Vision &{" "}
            <span className="relative inline-block pb-7">
              <span className="bg-linear-to-b from-[#e8b64a] to-[#b9821f] bg-clip-text text-transparent">Values</span>
              <svg
                viewBox="0 0 300 14"
                preserveAspectRatio="none"
                className="absolute -right-4 bottom-0 h-6 w-[108%]"
                aria-hidden="true"
              >
                <path d="M0 13C70 3 190 0 300 9 190 4 80 6 0 13Z" fill="#d9a43b" stroke="#d9a43b" />
              </svg>
            </span>
          </h2>
        </div>

        <ul className="mt-20 grid gap-14 desk:grid-cols-3 desk:gap-16">
          {values.map((v, i) => (
            <li key={v.title} data-reveal="up" style={{ "--delay": `${i * 140}ms` }}>
              <div className="group relative h-full overflow-hidden rounded-[1.3rem] border border-b-4 border-gold/40 border-b-gold bg-linear-to-b from-white to-[#fff8ea] px-16 pt-18 pb-38 text-center shadow-[0_1.2rem_3rem_rgb(20_36_80/0.13)] transition duration-300 hover:-translate-y-4 hover:shadow-[0_1.8rem_4rem_rgb(20_36_80/0.2)]">
                {/* Upar-left navy kona, gold kinare ke saath */}
                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  className="pointer-events-none absolute top-0 left-0 h-70 w-1/3"
                  aria-hidden="true"
                >
                  <path d="M0 0H100C66 6 42 22 26 46 14 64 6 82 0 100Z" fill="#0b1f4b" />
                  <path
                    d="M100 0C66 6 42 22 26 46 14 64 6 82 0 100"
                    fill="none"
                    stroke="#e5b04a"
                    strokeWidth="3"
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>

                <span className="relative mx-auto flex size-56 items-center justify-center rounded-full border-2 border-gold bg-linear-to-br from-[#15336f] to-navy-deep text-gold-light shadow-[0_0.6rem_1.8rem_rgb(217_164_59/0.45)] transition duration-500 group-hover:scale-110">
                  <Icon name={v.icon} className="size-28" />
                </span>
                <h3 className="relative mt-12 text-[1.2rem] font-bold text-navy desk:text-[1.1rem]">{v.title}</h3>
                <span className="mx-auto mt-6 block h-[2px] w-26 rounded-full bg-gold-grad" />
                <p className="copy-sm relative z-10 mx-auto mt-10 max-w-240 text-navy/85">{v.text}</p>

                <svg
                  viewBox="0 0 110 92"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="pointer-events-none absolute right-10 bottom-6 h-32 w-38 text-gold/45"
                  aria-hidden="true"
                >
                  {/* spray aur shield chhote hain, unhe right side khiskao */}
                  <g transform={v.art === "skyline" ? undefined : "translate(30 0)"}>{art[v.art]}</g>
                </svg>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* Neeche navy lehar, gold kinare ke saath */}
      <svg
        viewBox="0 0 1000 70"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-x-0 -bottom-px h-34 w-full desk:h-42"
        aria-hidden="true"
      >
        <path d="M0 8C130 34 280 46 500 44S870 32 1000 4V70H0Z" fill="#0b1f4b" />
        <path
          d="M0 8C130 34 280 46 500 44S870 32 1000 4"
          fill="none"
          stroke="#e5b04a"
          strokeWidth="4"
          vectorEffect="non-scaling-stroke"
        />
        <path d="M0 70V58C180 74 330 60 520 64S840 76 1000 56V70Z" fill="var(--color-paper)" />
      </svg>
    </section>
  );
}
