import { existsSync } from "node:fs";
import path from "node:path";
import Image from "next/image";

const extensions = ["png", "webp", "jpg", "jpeg"];

// public/images/<name>.(png|webp|jpg|jpeg) mil gayi to uska path, warna null
export function findImage(name) {
  const ext = extensions.find((e) =>
    existsSync(path.join(process.cwd(), "public", "images", `${name}.${e}`))
  );
  return ext ? `/images/${name}.${ext}` : null;
}

// Photo ho to dikhao, warna placeholder jisme file ka naam likha ho.
// Parent ko "relative" hona chahiye.
export default function PhotoSlot({
  name,
  src: imageSrc,
  alt,
  sizes = "100vw",
  className = "object-cover",
  priority = false,
}) {
  const src = imageSrc || findImage(name);

  if (src) {
    return (
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
        unoptimized={typeof src === "string" && src.startsWith("http")}
        className={className}
      />
    );
  }

  return (
    <div
      role="img"
      aria-label={alt}
      className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-linear-to-br from-[#dfe6f4] to-[#b9c6e2] p-4 text-center text-navy/60"
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" className="size-24" aria-hidden="true">
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <circle cx="8.5" cy="9.5" r="1.8" />
        <path d="m4 18 5-5 3.500 3.500 3-3L20 18" />
      </svg>
      <span className="text-[length:max(.77rem,var(--min-text))] font-medium break-all">{name}.jpg</span>
    </div>
  );
}
