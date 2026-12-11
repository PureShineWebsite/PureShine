import { notFound } from "next/navigation";

// Galat path (/ar/kuch-bhi) par usi language ka 404 page (app/[locale]/not-found.jsx)
export default function CatchAll() {
  notFound();
}
