/**
 * base URL ของเว็บ — ใช้ประกอบลิงก์ใน QR Code
 * ลำดับความสำคัญ: ENV > origin ของเบราว์เซอร์ > localhost
 */
export function getSiteUrl(): string {
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  if (fromEnv) return fromEnv;
  if (typeof window !== "undefined") return window.location.origin;
  return "http://localhost:3000";
}

/** ลิงก์หน้าข้อมูลผู้สูงอายุ (ปลายทางของ QR) */
export function elderlyPublicUrl(id: string): string {
  return `${getSiteUrl()}/elderly/${id}`;
}
