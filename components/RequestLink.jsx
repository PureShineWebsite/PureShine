"use client";

import Link from "next/link";

// Booking form tak le jata hai aur service / staff type pehle se select kar deta hai.
// Isi page par form ho to wahi scroll hota hai, warna /book khulta hai.
export default function RequestLink({ service, staffType, plan, option, className, children }) {
  const params = new URLSearchParams();
  if (service) params.set("service", service);
  if (staffType) params.set("staff", staffType);
  if (plan) params.set("plan", plan);
  if (option) params.set("option", option);
  const query = params.toString();

  const onClick = (event) => {
    const form = document.getElementById("quote");
    if (!form || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    window.dispatchEvent(new CustomEvent("quote:prefill", { detail: { service, staffType, plan, option } }));
    form.scrollIntoView({ block: "center" });
  };

  return (
    <Link href={query ? `/book?${query}` : "/book"} className={className} onClick={onClick}>
      {children}
    </Link>
  );
}
