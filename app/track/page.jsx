import { redirect } from "next/navigation";

// Track page hata diya: customer apni saari bookings "My Account" mein dekhta hai.
// Purane links (WhatsApp messages mein /track?ref=PS-1001) bhi wahin pahunchte hain.
export default async function TrackPage({ searchParams }) {
  const ref = String((await searchParams)?.ref ?? "").trim().toUpperCase();
  redirect(/^[A-Z0-9-]{1,20}$/.test(ref) ? `/account#${ref}` : "/account");
}
