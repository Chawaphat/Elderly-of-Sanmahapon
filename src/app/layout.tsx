import type { Metadata } from "next";
import { Sarabun } from "next/font/google";
import "./globals.css";
import { getSiteUrl } from "@/lib/site";

const sarabun = Sarabun({
  subsets: ["thai", "latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-sarabun",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: "ระบบข้อมูลผู้สูงอายุ ต.สันมหาพน",
  description:
    "ระบบจัดเก็บข้อมูลผู้สูงอายุรายบุคคล พร้อม QR Code สำหรับเข้าถึงข้อมูลอย่างรวดเร็ว",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="th" className={sarabun.variable}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
