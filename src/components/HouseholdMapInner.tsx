"use client";

import { useEffect, useRef } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

const ZOOM = 16;

// OpenFreeMap "Liberty": แผนที่เวกเตอร์สีสันคล้าย Google Maps — ฟรี ไม่ต้องใช้ API key และคมชัดทุกความละเอียดจอ
const STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";

/** ให้ป้ายชื่อสถานที่ใช้ภาษาไทยก่อน ถ้าไม่มีค่อยใช้ชื่อเดิม */
function preferThaiLabels(map: maplibregl.Map) {
  for (const layer of map.getStyle().layers ?? []) {
    if (layer.type !== "symbol") continue;
    const textField = map.getLayoutProperty(layer.id, "text-field");
    if (textField == null) continue;
    map.setLayoutProperty(layer.id, "text-field", [
      "coalesce",
      ["get", "name:th"],
      ["get", "name"],
    ]);
  }
}

export default function HouseholdMapInner({ lat, lng }: { lat: number; lng: number }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markerRef = useRef<maplibregl.Marker | null>(null);
  const coordsRef = useRef({ lat, lng });
  coordsRef.current = { lat, lng };

  useEffect(() => {
    if (!containerRef.current) return;
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: STYLE_URL,
      center: [coordsRef.current.lng, coordsRef.current.lat],
      zoom: ZOOM,
      scrollZoom: false,
      cooperativeGestures: false,
      attributionControl: { compact: true },
    });
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    map.on("style.load", () => preferThaiLabels(map));

    markerRef.current = new maplibregl.Marker({ color: "#dc2626" })
      .setLngLat([coordsRef.current.lng, coordsRef.current.lat])
      .addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  // พิกัดเปลี่ยน (ตอนแก้ไขในฟอร์ม) → ย้ายหมุดและเลื่อนแผนที่ตาม
  useEffect(() => {
    markerRef.current?.setLngLat([lng, lat]);
    mapRef.current?.easeTo({ center: [lng, lat], duration: 400 });
  }, [lat, lng]);

  return <div ref={containerRef} className="h-full w-full" />;
}
