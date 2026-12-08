import { Poppins } from "next/font/google";
import CmsRealtimeRefresh from "@/components/CmsRealtimeRefresh";
import SiteChrome from "@/components/SiteChrome";
import ScrollReveal from "@/components/ScrollReveal";
import { site } from "@/lib/site";
import "./globals.css";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-poppins",
});

export const metadata = {
  title: {
    default: `${site.brand} | Professional Cleaning Workforce in Saudi Arabia`,
    template: `%s | ${site.brand}`,
  },
  description: `${site.brand} – reliable male and female cleaning staff, plus laundry, electrician, plumber, carpenter, painter and AC technician services for homes, offices and businesses across Saudi Arabia.`,
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={poppins.variable} data-scroll-behavior="smooth">
      <body className="font-sans antialiased" suppressHydrationWarning>
        <SiteChrome>{children}</SiteChrome>
        <CmsRealtimeRefresh />
        <ScrollReveal />
      </body>
    </html>
  );
}
