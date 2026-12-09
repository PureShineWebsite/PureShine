import { redirect } from "next/navigation";
import AccountPanel from "@/components/AccountPanel";
import { currentCustomer, publicCustomer } from "@/lib/auth/session";
import { createSupabaseServiceClient } from "@/lib/supabase/service-server";

export const metadata = {
  title: "My Account",
  robots: { index: false },
};

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  // proxy.js pehle hi JWT check kar chuka; yahan database se customer (account delete ho gaya ho to bahar)
  const customer = await currentCustomer();
  if (!customer) redirect("/api/auth/logout?next=/login");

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
        <p className="rise text-(length:--min-sub) font-bold tracking-[0.25em] text-gold-light uppercase">My Account</p>
        <h1 className="rise title-section mt-8 font-bold">
          Hello, <span className="text-gold-light">{customer.full_name.split(" ")[0]}</span>
        </h1>
        <p className="rise copy mx-auto mt-8 max-w-320 text-white/80">
          Your saved details and all your bookings in one place.
        </p>
      </section>

      <section className="wrap relative z-10 -mt-44 pb-48">
        <AccountPanel
          customer={publicCustomer(customer)}
          bookingsFailed={Boolean(error)}
          bookings={(bookings ?? []).map((b) => ({
            reference: b.reference,
            service: b.service_required,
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
