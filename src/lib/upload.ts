"use client";

import { createClient } from "@/lib/supabase/client";

export const PHOTO_BUCKET = "elderly-photos";
const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/gif"];

function extFor(type: string): string {
  if (type === "image/png") return "png";
  if (type === "image/webp") return "webp";
  if (type === "image/gif") return "gif";
  return "jpg";
}

/**
 * อัปโหลดรูปโปรไฟล์ (File หรือ Blob ที่ครอปแล้ว) เข้า Supabase Storage แล้วคืน public URL
 * ต้องล็อกอินอยู่ (policy: authenticated insert)
 */
export async function uploadProfilePhoto(file: Blob): Promise<string> {
  if (!ALLOWED.includes(file.type)) {
    throw new Error("รองรับเฉพาะไฟล์รูปภาพ (JPG, PNG, WebP, GIF)");
  }
  if (file.size > MAX_BYTES) {
    throw new Error("ไฟล์ใหญ่เกิน 5 MB");
  }

  const supabase = createClient();
  const path = `${crypto.randomUUID()}.${extFor(file.type)}`;

  const { error } = await supabase.storage
    .from(PHOTO_BUCKET)
    .upload(path, file, {
      cacheControl: "3600",
      upsert: false,
      contentType: file.type,
    });

  if (error) throw new Error(error.message);

  const { data } = supabase.storage.from(PHOTO_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}
