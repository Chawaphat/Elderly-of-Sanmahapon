"use client";

import { useRef, useState } from "react";
import dynamic from "next/dynamic";
import Avatar from "./Avatar";
import { TextInput } from "./ui";
import { uploadProfilePhoto } from "@/lib/upload";

// โหลด cropper เฉพาะตอนจะครอปจริง (react-easy-crop ~30KB)
const CropModal = dynamic(() => import("./CropModal"), { ssr: false });

interface PhotoFieldProps {
  name: string;
  value: string;
  onChange: (url: string) => void;
}

const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/gif"];

export default function PhotoField({ name, value, onChange }: PhotoFieldProps) {
  const [mode, setMode] = useState<"url" | "upload">("url");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  function pickFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    if (!ALLOWED.includes(file.type)) {
      setError("รองรับเฉพาะไฟล์รูปภาพ (JPG, PNG, WebP, GIF)");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("ไฟล์ใหญ่เกิน 5 MB");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setCropSrc(String(reader.result));
    reader.readAsDataURL(file);
    if (fileRef.current) fileRef.current.value = "";
  }

  async function handleCropped(blob: Blob) {
    setBusy(true);
    setError(null);
    try {
      const url = await uploadProfilePhoto(blob);
      onChange(url);
      setCropSrc(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "อัปโหลดไม่สำเร็จ");
    } finally {
      setBusy(false);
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
            <div className="space-y-2">
              <TextInput
                type="url"
                inputMode="url"
                placeholder="https://…"
                value={value}
                onChange={(e) => onChange(e.target.value)}
              />
              {value && (
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setCropSrc(value);
                  }}
                  className="rounded-lg px-3 py-1.5 text-[0.9rem] font-medium text-brand ring-1 ring-brand/25 hover:bg-brand-soft"
                >
                  ครอปรูปจากลิงก์นี้
                </button>
              )}
            </div>
          ) : (
            <div>
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={(e) => pickFile(e.target.files?.[0])}
                disabled={busy}
                className="block w-full text-[0.95rem] text-ink-soft file:mr-3 file:rounded-lg file:border-0 file:bg-brand file:px-4 file:py-2 file:font-medium file:text-white hover:file:bg-brand-dark disabled:opacity-50"
              />
              <p className="mt-1 text-sm text-ink-faint">
                {busy ? "กำลังอัปโหลด…" : "เลือกไฟล์แล้วจะให้ครอปก่อน · JPG, PNG, WebP, GIF · ไม่เกิน 5 MB"}
              </p>
            </div>
          )}

          {value && (
            <button
              type="button"
              onClick={() => onChange("")}
              className="mt-2 block text-sm text-ink-faint underline hover:text-danger"
            >
              ลบรูป
            </button>
          )}
          {error && <p className="mt-1 text-sm text-danger">{error}</p>}
        </div>
      </div>

      {cropSrc && (
        <CropModal
          src={cropSrc}
          onCancel={() => setCropSrc(null)}
          onDone={handleCropped}
        />
      )}
    </div>
  );
}
