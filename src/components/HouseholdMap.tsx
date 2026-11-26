"use client";

import dynamic from "next/dynamic";
import { googleMapsDirectionsUrl, parseCoords } from "@/lib/geo";
import { ButtonLink } from "./ui";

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
        <ButtonLink
          href={googleMapsDirectionsUrl(coords)}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 w-full"
        >
          <span aria-hidden>🧭</span> เปิดใน Google Maps
        </ButtonLink>
      )}
    </div>
  );
}
