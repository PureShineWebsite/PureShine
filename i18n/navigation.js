import { createNavigation } from "next-intl/navigation";
import { routing } from "./routing";

// next/link aur next/navigation ki jagah yahi use karo: link apne aap current language wale path par jata hai
// (Arabic page par href="/book" -> /ar/book). usePathname bina language prefix ke path deta hai.
export const { Link, redirect, usePathname, useRouter, getPathname } = createNavigation(routing);
