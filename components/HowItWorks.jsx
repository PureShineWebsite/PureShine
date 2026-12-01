import Icon from "./Icon";

const steps = [
  { icon: "clipboard", title: "Share Your Need", text: "Tell us your cleaning requirements." },
  { icon: "users", title: "Get a Suitable Staff", text: "We provide verified male or female cleaners." },
  { icon: "check", title: "Service & Support", text: "Start the service with ongoing support." },
];

export default function HowItWorks() {
  return (
    <section className="wrap pt-40 desk:pt-44">
      <div
        data-reveal="up"
        className="card-shadow flex flex-col items-center gap-20 rounded-[1.4rem] border border-gold/30 bg-linear-to-br from-[#fff3d1] via-[#fff9ea] to-[#fff3d1] p-16 desk:flex-row desk:gap-20 desk:p-18 desk:pl-24"
      >
        <div className="text-center desk:w-150 desk:shrink-0 desk:text-left">
          <p className="text-(length:--min-text) font-bold tracking-[0.18em] text-[#9a6c14] uppercase">
            3 Easy Steps
          </p>
          <h2 className="title-section mt-4 font-bold text-navy">How It Works</h2>
          <span className="mx-auto mt-8 block h-3 w-34 rounded-full bg-gold-grad desk:mx-0" />
        </div>

        {/* Teeno step barabar chaudai ke cards, beech mein arrow */}
        <ol className="flex w-full flex-col items-center gap-10 desk:flex-1 desk:flex-row desk:items-stretch desk:gap-8">
          {steps.map((s, i) => (
            <li key={s.title} className="contents">
              <div
                data-reveal="up"
                style={{ "--delay": `${150 + i * 180}ms` }}
                className="flex w-full max-w-300 desk:max-w-none desk:flex-1 desk:basis-0"
              >
                <div className="group flex w-full flex-col items-center rounded-[1.1rem] border border-gold/25 bg-white px-8 py-18 text-center shadow-sm transition duration-300 hover:-translate-y-3 hover:border-gold hover:shadow-lg">
                  <span className="relative flex size-46 items-center justify-center rounded-full bg-gold/15 text-[#b47f18] transition duration-300 group-hover:bg-gold group-hover:text-navy-deep">
                    <Icon name={s.icon} className="size-24" />
                    {/* Step number icon ke kone par */}
                    <span className="absolute -top-4 -right-6 flex size-20 items-center justify-center rounded-full bg-gold-grad text-(length:--min-text) font-bold text-navy-deep shadow-md ring-3 ring-white">
                      {i + 1}
                    </span>
                  </span>
                  <h3 className="title-card mt-10 font-bold text-navy">{s.title}</h3>
                  <p className="copy-sm mt-4 max-w-180 text-balance text-muted">{s.text}</p>
                </div>
              </div>

              {i < steps.length - 1 && (
                <span className="flex size-24 shrink-0 items-center justify-center self-center rounded-full bg-gold-grad text-navy-deep shadow-md">
                  <Icon name="arrow" className="size-13 rotate-90 desk:rotate-0" />
                </span>
              )}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
