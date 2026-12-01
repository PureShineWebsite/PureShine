"use client";

import Link from "next/link";

// Quote form tak le jata hai aur service / staff type pehle se select kar deta hai.
// Isi page par form ho to wahi scroll hota hai, warna /contact khulta hai.
export default function RequestLink({ service, staffType, plan, className, children }) {
  const params = new URLSearchParams();
  if (service) params.set("service", service);
  if (staffType) params.set("staff", staffType);
  if (plan) params.set("plan", plan);
  const query = params.toString();

  const onClick = (event) => {
    const form = document.getElementById("quote");
    if (!form || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    window.dispatchEvent(new CustomEvent("quote:prefill", { detail: { service, staffType, plan } }));
    form.scrollIntoView({ block: "center" });
  };

  return (
    <Link href={query ? `/contact?${query}` : "/contact"} className={className} onClick={onClick}>
      {children}
    </Link>
  );
}
