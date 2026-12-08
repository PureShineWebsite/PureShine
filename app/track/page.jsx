import TrackBooking from "@/components/TrackBooking";
import { site } from "@/lib/site";

export const metadata = {
  title: "Track Your Booking",
  description: `Check the status of your ${site.brand} booking with your booking number and phone number.`,
};

export default function TrackPage() {
  return (
    <>
      <section className="bg-linear-to-br from-[#0c2352] to-navy-deep px-20 pt-36 pb-70 text-center text-white desk:pt-44 desk:pb-80">
        <p className="rise text-(length:--min-sub) font-bold tracking-[0.25em] text-gold-light uppercase">Your Booking</p>
        <h1 className="rise title-section mt-8 font-bold">
          Track Your <span className="text-gold-light">Booking</span>
        </h1>
        <p className="rise copy mx-auto mt-8 max-w-320 text-white/80">
          Enter the booking number you received (for example PS-1001) and the phone number you used.
        </p>
      </section>

      <section className="wrap relative z-10 -mt-44 pb-48">
        <div className="card-shadow mx-auto max-w-420 rounded-[1.6rem] border border-navy/5 bg-white p-20 desk:p-28">
          <TrackBooking />
        </div>
      </section>
    </>
  );
}
