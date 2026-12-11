"use client";

import Footer from "@/components/Footer";
import Header from "@/components/Header";
import useCmsServices from "@/components/useCmsServices";

// Website ka header + footer (admin panel ka apna layout hai: app/admin/layout.jsx)
export default function SiteChrome({ children }) {
  const serviceItems = useCmsServices();

  return (
    <>
      <Header serviceItems={serviceItems} />
      <main className="overflow-x-clip">{children}</main>
      <Footer serviceItems={serviceItems} />
    </>
  );
}
