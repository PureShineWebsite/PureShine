import { redirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { localizePath } from "@/i18n/routing";
import AccountPanel from "@/components/AccountPanel";
import { currentCustomer, publicCustomer } from "@/lib/auth/session";
import { getCmsContent } from "@/lib/cms";
import { serviceTitleFor } from "@/lib/localize";
import { createSupabaseServiceClient } from "@/lib/supabase/service-server";

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return { title: t("account"), robots: { index: false } };
}

export const dynamic = "force-dynamic";

export default async function AccountPage({ params }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("account");
  // proxy.js pehle hi JWT check kar chuka; yahan database se customer (account delete ho gaya ho to bahar)
  const customer = await currentCustomer();
  if (!customer) redirect(`/api/auth/logout?next=${localizePath("/login", locale)}`);
  // Booking mein service ka English naam save hai: Arabic page par Arabic naam
  const services = locale === "en" ? [] : (await getCmsContent(locale).catch(() => ({ services: [] }))).services;

  const { data: bookings, error } = await createSupabaseServiceClient()
    .from("contact_inquiries")
    .select(
      "reference, service_required, staff_type, booking_date, time_slot, status, address, created_at, price_option, quantity, total_amount, workers(full_name)"
    )
    .eq("customer_id", customer.id)
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) console.error("Could not load customer bookings:", error.message);

  return (
    <>
      <section className="bg-linear-to-br from-[#0c2352] to-navy-deep px-20 pt-36 pb-70 text-center text-white desk:pt-44 desk:pb-80">
        <p className="rise text-(length:--min-sub) font-bold tracking-[0.25em] text-gold-light uppercase">{t("eyebrow")}</p>
        <h1 className="rise title-section mt-8 font-bold">
          {t.rich("hello", { name: () => <span className="text-gold-light">{customer.full_name.split(" ")[0]}</span> })}
        </h1>
        <p className="rise copy mx-auto mt-8 max-w-320 text-white/80">
          {t("text")}
        </p>
      </section>

      <section className="wrap relative z-10 -mt-44 pb-48">
        <AccountPanel
          customer={publicCustomer(customer)}
          bookingsFailed={Boolean(error)}
          bookings={(bookings ?? []).map((b) => ({
            reference: b.reference,
            service: serviceTitleFor(b.service_required, services, locale),
            staffType: b.staff_type,
            date: b.booking_date,
            slot: b.time_slot,
            status: b.status,
            address: b.address,
            option: b.price_option ?? "",
            quantity: b.quantity ?? 1,
            total: b.total_amount,
            // Worker ka sirf pehla naam (track page jaisa)
            worker: b.workers?.full_name?.split(" ")[0] ?? "",
          }))}
        />
      </section>
    </>
  );
}
