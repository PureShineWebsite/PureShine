"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

// [data-reveal] wale elements scroll karte hue animate hote hain.
// Jo pehle se screen par hain unhe chhupaya nahi jata (flash nahi hota).
export default function ScrollReveal() {
  const pathname = usePathname(); // har naye page par dobara chalta hai

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const { isIntersecting, target } of entries) {
          if (!isIntersecting) continue;
          target.dataset.state = "in";
          observer.unobserve(target);
        }
      },
      { threshold: 0.12 }
    );

    const items = document.querySelectorAll("[data-reveal]");
    for (const item of items) {
      if (item.getBoundingClientRect().top < window.innerHeight) continue;
      item.dataset.state = "pending";
      observer.observe(item);
    }

    return () => {
      observer.disconnect();
      items.forEach((item) => delete item.dataset.state);
    };
  }, [pathname]);

  return null;
}
