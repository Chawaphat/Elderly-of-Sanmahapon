"use client";

import { useRef, useState } from "react";
import Avatar from "./Avatar";
import { TextInput } from "./ui";
import { uploadProfilePhoto } from "@/lib/upload";

interface PhotoFieldProps {
  name: string;
  value: string;
  onChange: (url: string) => void;
}

export default function PhotoField({ name, value, onChange }: PhotoFieldProps) {
  const [mode, setMode] = useState<"url" | "upload">("url");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const url = await uploadProfilePhoto(file);
      onChange(url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "อัปโหลดไม่สำเร็จ");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  const tab =
    "rounded-lg px-3 py-1.5 text-[0.95rem] font-medium transition-colors";

  return (
    <div>
      <span className="mb-1.5 block font-medium">รูปโปรไฟล์</span>

      <div className="flex items-start gap-4">
        <Avatar name={name || "?"} src={value} size={72} />

        <div className="flex-1">
          <div className="mb-2 inline-flex gap-1 rounded-xl bg-canvas p-1 ring-1 ring-line">
            <button
              type="button"
              onClick={() => setMode("url")}
              className={`${tab} ${mode === "url" ? "bg-surface text-ink shadow-sm" : "text-ink-soft"}`}
            >
              ลิงก์ (URL)
            </button>
            <button
              type="button"
              onClick={() => setMode("upload")}
              className={`${tab} ${mode === "upload" ? "bg-surface text-ink shadow-sm" : "text-ink-soft"}`}
            >
              อัปโหลดไฟล์
            </button>
          </div>

          {mode === "url" ? (
            <TextInput
              type="url"
              inputMode="url"
              placeholder="https://…"
              value={value}
              onChange={(e) => onChange(e.target.value)}
            />
          ) : (
            <div>
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={(e) => handleFile(e.target.files?.[0])}
                disabled={uploading}
                className="block w-full text-[0.95rem] text-ink-soft file:mr-3 file:rounded-lg file:border-0 file:bg-brand file:px-4 file:py-2 file:font-medium file:text-white hover:file:bg-brand-dark disabled:opacity-50"
              />
              <p className="mt-1 text-sm text-ink-faint">
                {uploading ? "กำลังอัปโหลด…" : "JPG, PNG, WebP, GIF · ไม่เกิน 5 MB"}
              </p>
            </div>
          )}

          {value && (
            <button
              type="button"
              onClick={() => onChange("")}
              className="mt-2 text-sm text-ink-faint underline hover:text-danger"
            >
              ลบรูป
            </button>
          )}
          {error && <p className="mt-1 text-sm text-danger">{error}</p>}
        </div>
      </div>
    </div>
  );
}
