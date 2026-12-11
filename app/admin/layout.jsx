import { cairo, poppins } from "@/lib/fonts";
import { site } from "@/lib/site";
import "../globals.css";
import "./admin.css";

// Admin panel sirf English mein hai, isliye language routing (app/[locale]) se bahar apna <html>.
export const metadata = {
  title: { default: "Admin", template: `%s | ${site.brand}` },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }) {
  return (
    <html lang="en" className={`${poppins.variable} ${cairo.variable}`} data-scroll-behavior="smooth">
      <body className="font-sans antialiased" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
