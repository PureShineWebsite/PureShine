import { poppins } from "@/lib/fonts";
import "./globals.css";

// Language routing se bahar ka galat path (jaise /admin/kuch-bhi). Root layout sirf children deta hai,
// isliye yahan apna <html>.
export const metadata = { title: "Page Not Found" };

export default function RootNotFound() {
  return (
    <html lang="en" className={poppins.variable}>
      <body className="font-sans antialiased">
        <section className="flex min-h-screen flex-col items-center justify-center bg-linear-to-br from-[#0c2352] to-navy-deep px-20 py-40 text-center text-white">
          <p className="text-[5rem] leading-none font-bold text-gold-light">404</p>
          <h1 className="title-section mt-12 font-bold">Page not found</h1>
          <p className="copy mt-8 text-white/80">The page you are looking for does not exist.</p>
          <a href="/" className="copy-sm mt-20 rounded-[.5rem] bg-gold-grad px-18 py-8 font-semibold text-navy-deep">
            Back to Home
          </a>
        </section>
      </body>
    </html>
  );
}
