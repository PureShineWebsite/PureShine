import Link from "next/link";
import { site } from "@/lib/site";
import Icon from "./Icon";
import { buttonSize, goldButton } from "./ui";

export default function CtaBanner() {
  return (
    <section className="wrap pt-36 pb-40 desk:pt-44 desk:pb-44">
      <div
        data-reveal="zoom"
        className="flex flex-col items-start gap-18 rounded-[1.2rem] border-b-4 border-gold bg-linear-to-br from-[#0c2352] to-navy-deep p-22 text-white desk:flex-row desk:items-center desk:justify-between desk:px-36 desk:py-32"
      >
        <div>
          <h2 className="title-section font-bold">
            Need cleaning staff for <span className="text-gold-light">your place?</span>
          </h2>
          <p className="copy mt-6 text-white/85">
            Tell us your requirement and request a woman or man cleaner today.
          </p>
        </div>
        <div className="flex flex-wrap gap-10">
          <Link href="/contact" className={`${goldButton} ${buttonSize}`}>
            Get a Quote
          </Link>
          <a
            href={`tel:${site.phone.replace(/\s/g, "")}`}
            className={`${buttonSize} inline-flex items-center gap-6 rounded-[.5rem] border border-white/60 font-semibold whitespace-nowrap transition hover:bg-white/10`}
          >
            <Icon name="phone" className="size-10" />
            {site.phone}
          </a>
        </div>
      </div>
    </section>
  );
}
