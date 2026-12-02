"use client";

import { usePathname } from "next/navigation";
import Footer from "@/components/Footer";
import Header from "@/components/Header";

export default function SiteChrome({ children }) {
  const pathname = usePathname();
  const isAdminRoute = pathname === "/admin" || pathname.startsWith("/admin/");

  return (
    <>
      {!isAdminRoute && <Header />}
      {isAdminRoute ? children : <main className="overflow-x-clip">{children}</main>}
      {!isAdminRoute && <Footer />}
    </>
  );
}
