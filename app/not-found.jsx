import Link from "next/link";
import Icon from "@/components/Icon";
import { buttonSize, goldButton } from "@/components/ui";

export const metadata = { title: "Page Not Found" };

export default function NotFound() {
  return (
    <section className="flex min-h-[70vh] flex-col items-center justify-center bg-linear-to-br from-[#0c2352] to-navy-deep px-20 py-40 text-center text-white">
      <p className="rise text-[5rem] leading-none font-bold text-gold-light">404</p>
      <h1 className="rise title-section mt-12 font-bold">Page not found</h1>
      <p className="rise copy mt-8 text-white/80">The page you are looking for does not exist.</p>
      <Link href="/" className={`${goldButton} ${buttonSize} rise mt-20`}>
        Back to Home
        <Icon name="arrow" className="size-10" />
      </Link>
    </section>
  );
}
