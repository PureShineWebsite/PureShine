import { useTranslations } from "next-intl";
import { site } from "@/lib/site";
import Icon from "./Icon";
import PhotoSlot from "./PhotoSlot";
import RequestLink from "./RequestLink";
import { buttonSize, CheckList, goldButton, outlineButton } from "./ui";

// Label messages ke "cleanerProfile.badges" mein
const badgeIcons = ["shield", "users", "calendar"];

function SubHeading({ children }) {
  return <h4 className="title-card mt-10 border-s-4 border-gold ps-10 font-bold text-navy">{children}</h4>;
}

// Our Team page par ek cleaner ka bada card. flipped: photo right side mein
export default function CleanerProfile({ cleaner, photo, photoSrc, position, tasks, flipped = false }) {
  const t = useTranslations();
  const badges = t.raw("cleanerProfile.badges").map((label, i) => ({ label, icon: badgeIcons[i] }));
  const staffType = cleaner.staffType ?? cleaner.staff_type;
  const staffLabel = t.has(`staff.${staffType}`) ? t(`staff.${staffType}`) : staffType;
  return (
    <article
      className={`group card-shadow grid overflow-hidden rounded-[1.6rem] border border-navy/5 bg-white ${
        flipped ? "desk:grid-cols-[1fr_0.62fr]" : "desk:grid-cols-[0.62fr_1fr]"
      }`}
    >
      <div
        data-reveal={flipped ? "right" : "left"}
        className={`relative aspect-square overflow-hidden desk:aspect-auto ${flipped ? "desk:order-2" : ""}`}
      >
        <PhotoSlot
          name={photo}
          src={photoSrc}
          alt={t("staff.atWork", { staff: staffLabel })}
          sizes="(min-width: 980px) 55vw, 100vw"
          className={`object-cover transition-transform duration-700 group-hover:scale-105 ${position}`}
        />

        {/* Photo ka curve wala kinara, gold line ke saath */}
        <svg
          viewBox="0 0 40 300"
          preserveAspectRatio="none"
          className={`rtl-mirror pointer-events-none absolute inset-y-0 hidden h-full w-40 desk:block ${
            flipped ? "start-0 -scale-x-100" : "end-0"
          }`}
          aria-hidden="true"
        >
          <path d="M40 0H8C28 40 38 90 36 140S16 250 6 300H40Z" fill="#fff" />
          <path
            d="M8 0C28 40 38 90 36 140S16 250 6 300"
            fill="none"
            stroke="#e5b04a"
            strokeWidth="5"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </div>

      <div data-reveal="up" className="relative isolate flex flex-col justify-center p-18 desk:py-16 desk:ps-24 desk:pe-24">
        {/* Neeche kone ki halki cream lehar */}
        <svg
          viewBox="0 0 200 80"
          preserveAspectRatio="none"
          className={`rtl-mirror pointer-events-none absolute end-0 bottom-0 -z-10 h-60 w-1/2 ${flipped ? "desk:end-auto desk:start-0 desk:-scale-x-100" : ""}`}
          aria-hidden="true"
        >
          <path d="M200 0C170 50 100 74 0 80H200Z" fill="#fdf3da" />
        </svg>

        <p className="copy-sm inline-flex items-center gap-7 self-start rounded-full border border-gold/40 bg-gold/10 px-12 py-1 font-semibold text-navy">
          <Icon name={cleaner.key} className="size-15 text-[#b47f18]" />
          {t("cleanerProfile.ourTeam")}
        </p>

        <h3 className="mt-6 text-[1.7rem] leading-[1.2] font-bold text-navy desk:text-[1.65rem]">
          {cleaner.title}{" "}
          <span className="relative inline-block pb-5">
            <span className="bg-linear-to-b from-[#f2b92f] to-[#c98a12] bg-clip-text text-transparent">{t("cleanerProfile.cleaners")}</span>
            <svg
              viewBox="0 0 300 14"
              preserveAspectRatio="none"
              className="rtl-mirror absolute -end-4 bottom-0 h-5 w-3/5"
              aria-hidden="true"
            >
              <path d="M0 13C70 3 190 0 300 9 190 4 80 6 0 13Z" fill="#e5a422" stroke="#e5a422" />
            </svg>
          </span>
        </h3>
        <p className="copy-sm mt-2 text-muted">{cleaner.text}</p>

        <ul className="mt-10 grid gap-8 rounded-[.9rem] bg-linear-to-r from-[#fff6e0] to-[#fffaf0] p-8 sm:grid-cols-3 sm:gap-0 sm:divide-x sm:divide-gold/40 rtl:sm:divide-x-reverse">
          {badges.map((b) => (
            <li
              key={b.icon}
              className="flex items-center gap-10 sm:flex-col sm:justify-center sm:gap-6 sm:px-4 sm:text-center min-[80rem]:flex-row min-[80rem]:gap-10 min-[80rem]:text-left"
            >
              <Icon name={b.icon} className="size-22 text-[#c28a1f]" />
              <span className="copy-sm leading-tight font-semibold whitespace-nowrap text-navy">
                {b.label[0]}
                <br />
                {b.label[1]}
              </span>
            </li>
          ))}
        </ul>

        <SubHeading>{t("cleanerProfile.whereHelp")}</SubHeading>
        <CheckList className="mt-7 gap-x-12 gap-y-4! sm:grid-cols-2" items={cleaner.points} />

        <SubHeading>{t("cleanerProfile.commonTasks")}</SubHeading>
        <ul className="mt-7 flex flex-wrap gap-6">
          {tasks.map((task) => (
            <li
              key={task.label}
              className="copy-sm flex items-center gap-7 rounded-full border border-gold/45 bg-linear-to-b from-white to-[#fff6e0] px-10 py-1 font-medium text-navy transition hover:border-gold hover:shadow-md"
            >
              <Icon name={task.icon} className="size-14 text-[#c28a1f]" />
              {task.label}
            </li>
          ))}
        </ul>

        <div className="mt-14 flex flex-wrap gap-10">
          <RequestLink staffType={staffType} className={`${goldButton} ${buttonSize} gap-8! px-18! desk:py-4!`}>
            <Icon name="calendar" className="size-15" />
            {t("staff.request", { staff: staffLabel })}
          </RequestLink>
          <a
            href={`https://wa.me/${site.whatsapp}`}
            target="_blank"
            rel="noopener noreferrer"
            className={`${outlineButton} ${buttonSize} gap-8! bg-white px-18! desk:py-4!`}
          >
            <Icon name="whatsapp" className="size-16" />
            {t("common.whatsapp")}
          </a>
        </div>
      </div>
    </article>
  );
}
