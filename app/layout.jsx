import { Poppins } from "next/font/google";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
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
  description: `${site.brand} – reliable and trained male and female cleaning staff for homes, offices and businesses across Saudi Arabia.`,
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={poppins.variable} data-scroll-behavior="smooth">
      <body className="font-sans antialiased">
        <Header />
        <main className="overflow-x-clip">{children}</main>
        <Footer />
        <ScrollReveal />
      </body>
    </html>
  );
}
