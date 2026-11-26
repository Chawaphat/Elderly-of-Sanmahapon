export interface Coords {
  lat: number;
  lng: number;
}

/** แปลงข้อความพิกัดเป็นตัวเลข — คืน null ถ้าว่างหรือไม่ถูกต้อง (lat -90..90, lng -180..180) */
export function parseCoords(lat: string, lng: string): Coords | null {
  if (!lat.trim() || !lng.trim()) return null;
  const la = Number(lat);
  const ln = Number(lng);
  if (!Number.isFinite(la) || !Number.isFinite(ln)) return null;
  if (la < -90 || la > 90 || ln < -180 || ln > 180) return null;
  return { lat: la, lng: ln };
}

/** ตรวจพิกัดจากฟอร์ม — คืนข้อความ error หรือ null ถ้าถูกต้อง/ไม่ได้กรอก */
export function validateCoords(lat: string, lng: string): string | null {
  const hasLat = lat.trim() !== "";
  const hasLng = lng.trim() !== "";
  if (!hasLat && !hasLng) return null;
  if (hasLat !== hasLng) return "กรุณากรอกทั้งละติจูดและลองจิจูด";
  const la = Number(lat);
  const ln = Number(lng);
  if (!Number.isFinite(la) || la < -90 || la > 90) {
    return "ละติจูดต้องเป็นตัวเลขระหว่าง -90 ถึง 90";
  }
  if (!Number.isFinite(ln) || ln < -180 || ln > 180) {
    return "ลองจิจูดต้องเป็นตัวเลขระหว่าง -180 ถึง 180";
  }
  return null;
}

export function googleMapsDirectionsUrl({ lat, lng }: Coords): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
}
