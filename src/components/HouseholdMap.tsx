"use client";

import dynamic from "next/dynamic";
import { googleMapsDirectionsUrl, parseCoords } from "@/lib/geo";

// MapLibre ใช้ window/WebGL — โหลดฝั่ง client เท่านั้น
const HouseholdMapInner = dynamic(() => import("./HouseholdMapInner"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-canvas text-ink-faint">
      กำลังโหลดแผนที่…
    </div>
  ),
});

interface Props {
  latitude: string;
  longitude: string;
  /** แสดงปุ่ม "เปิดใน Google Maps" ใต้แผนที่ (หน้าดูข้อมูล) */
  showDirections?: boolean;
}

/** แผนที่ตำแหน่งบ้าน — ไม่แสดงตัวเลขพิกัดเป็นข้อความ; ไม่แสดงอะไรถ้าพิกัดไม่ถูกต้อง */
export default function HouseholdMap({ latitude, longitude, showDirections }: Props) {
  const coords = parseCoords(latitude, longitude);
  if (!coords) return null;

  return (
    <div>
      <div className="relative z-0 h-60 overflow-hidden rounded-xl ring-1 ring-line sm:h-72">
        <HouseholdMapInner lat={coords.lat} lng={coords.lng} />
      </div>
      {showDirections && (
        <a
          href={googleMapsDirectionsUrl(coords)}
          target="_blank"
          rel="noopener noreferrer"
          className="group mt-3 flex w-full items-center gap-3 rounded-xl bg-brand-soft px-4 py-3 ring-1 ring-brand/25 transition hover:bg-brand hover:text-white hover:ring-brand active:scale-[0.99]"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand text-white transition group-hover:bg-white group-hover:text-brand">
            <svg viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5" aria-hidden>
              <path d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z" />
            </svg>
          </span>
          <span className="min-w-0 flex-1 text-left">
            <span className="block font-semibold text-brand-dark group-hover:text-white">
              เปิดใน Google Maps
            </span>
            <span className="block text-sm text-ink-soft group-hover:text-white/85">
              นำทางไปบ้านหลังนี้
            </span>
          </span>
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-5 w-5 shrink-0 text-brand group-hover:text-white"
            aria-hidden
          >
            <path d="M7 17 17 7M8 7h9v9" />
          </svg>
        </a>
      )}
    </div>
  );
}
