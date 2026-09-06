"use client";

import { useCallback, useEffect, useState } from "react";
import Cropper from "react-easy-crop";
import { getCroppedBlob, type PixelCrop } from "@/lib/crop";
import { Button } from "./ui";

interface Props {
  src: string;
  onCancel: () => void;
  onDone: (blob: Blob) => void;
}

export default function CropModal({ src, onCancel, onDone }: Props) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [areaPixels, setAreaPixels] = useState<PixelCrop | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  const onCropComplete = useCallback(
    (_area: unknown, pixels: PixelCrop) => setAreaPixels(pixels),
    []
  );

  async function confirm() {
    if (!areaPixels) return;
    setBusy(true);
    setError(null);
    try {
      const blob = await getCroppedBlob(src, areaPixels);
      onDone(blob);
    } catch (e) {
      setError(e instanceof Error ? e.message : "ครอปรูปไม่สำเร็จ");
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="ครอปรูปโปรไฟล์"
    >
      <div className="w-full max-w-md rounded-2xl bg-surface p-5 shadow-pop">
        <h2 className="text-lg font-bold">ครอปรูปโปรไฟล์</h2>
        <p className="mt-1 text-sm text-ink-faint">
          ลากเพื่อจัดตำแหน่ง · ใช้แถบเลื่อนเพื่อซูม
        </p>

        <div className="relative mt-4 h-72 overflow-hidden rounded-xl bg-ink/10">
          <Cropper
            image={src}
            crop={crop}
            zoom={zoom}
            aspect={1}
            cropShape="round"
            showGrid={false}
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onCropComplete={onCropComplete}
          />
        </div>

        <label htmlFor="crop-zoom" className="mt-4 block text-sm text-ink-soft">
          ซูม
        </label>
        <input
          id="crop-zoom"
          type="range"
          min={1}
          max={3}
          step={0.01}
          value={zoom}
          onChange={(e) => setZoom(Number(e.target.value))}
          className="w-full accent-brand"
        />

        {error && <p className="mt-2 text-sm text-danger">{error}</p>}

        <div className="mt-4 grid grid-cols-2 gap-3">
          <Button type="button" onClick={confirm} disabled={busy}>
            {busy ? "กำลังบันทึก…" : "ใช้รูปนี้"}
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={onCancel}
            disabled={busy}
          >
            ยกเลิก
          </Button>
        </div>
      </div>
    </div>
  );
}
