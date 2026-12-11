import { useTranslations } from "next-intl";
import { cleaners } from "@/lib/site";
import Icon from "./Icon";
import PhotoSlot from "./PhotoSlot";
import RequestLink from "./RequestLink";
import { goldButton } from "./ui";

export default function Cleaners({ profiles = cleaners }) {
  const t = useTranslations();
  return (
    <section id="team" className="wrap pt-36 desk:pt-40">
      <div className="grid gap-18 desk:grid-cols-2 desk:gap-12">
        {profiles.map((c, i) => (
          <article
            key={c.key}
            data-reveal={i === 0 ? "left" : "right"}
            // Phone: photo upar, text neeche. Tablet aur upar: side by side.
            className="group card-shadow mx-auto flex w-full max-w-340 flex-col overflow-hidden rounded-[1.2rem] bg-white md:max-w-none md:flex-row md:min-h-175 desk:min-h-195"
          >
            <div className="relative aspect-square w-full shrink-0 overflow-hidden md:aspect-auto md:w-[40%] md:rounded-[1.2rem] desk:w-[44%]">
              <PhotoSlot
                name={c.image}
                src={c.home_image_url || c.homeImageUrl}
                alt={t("staff.atWork", { staff: t(`staff.${c.staffType ?? c.staff_type}`) })}
                sizes="(min-width: 980px) 22vw, (min-width: 768px) 40vw, 100vw"
                className={`object-cover transition-transform duration-700 group-hover:scale-105 ${c.position}`}
              />
            </div>
            <div className="flex flex-1 flex-col justify-center p-16 md:py-12 md:ps-14 md:pe-10">
              <div className="flex items-center gap-10">
                <Icon name={c.key} className="size-30 text-gold md:size-34" />
                <h3 className="text-[1.5rem] leading-[1.15] font-bold text-navy md:leading-[1.1]">
                  {t.rich("cleaners.title", { title: c.title, br: () => <br className="max-md:hidden" /> })}
                </h3>
              </div>
              <p className="mt-9 text-[length:max(1.07rem,var(--min-sub))] text-muted desk:text-[length:max(.94rem,var(--min-sub))] desk:leading-[1.45]">
                {c.text}
              </p>
              <RequestLink
                staffType={c.staffType ?? c.staff_type}
                className={`${goldButton} mt-14 gap-6! px-12 py-9 text-[length:max(.95rem,var(--min-text))] md:mt-10 md:gap-4! md:self-start md:py-7 md:text-[length:max(.83rem,var(--min-text))] desk:py-5 desk:text-[length:max(.77rem,var(--min-text))]`}
              >
                <Icon name="calendar" className="size-14 md:size-13" />
                {t("staff.request", { staff: t(`staff.${c.staffType ?? c.staff_type}`) })}
              </RequestLink>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
