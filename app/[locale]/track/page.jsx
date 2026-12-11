import { redirect } from "@/i18n/navigation";

// Track page hata diya: customer apni saari bookings "My Account" mein dekhta hai.
// Purane links (WhatsApp messages mein /track?ref=PS-1001) bhi wahin pahunchte hain.
export default async function TrackPage({ params, searchParams }) {
  const { locale } = await params;
  const ref = String((await searchParams)?.ref ?? "").trim().toUpperCase();
  redirect({ href: /^[A-Z0-9-]{1,20}$/.test(ref) ? `/account#${ref}` : "/account", locale });
}
