"use client";

import { usePathname } from "next/navigation";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import useCmsServices from "@/components/useCmsServices";

export default function SiteChrome({ children }) {
  const pathname = usePathname();
  const isAdminRoute = pathname === "/admin" || pathname.startsWith("/admin/");
  const serviceItems = useCmsServices(!isAdminRoute);

  return (
    <>
      {!isAdminRoute && <Header serviceItems={serviceItems} />}
      {isAdminRoute ? children : <main className="overflow-x-clip">{children}</main>}
      {!isAdminRoute && <Footer serviceItems={serviceItems} />}
    </>
  );
}
