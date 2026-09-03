"use client";

import { useEffect, useRef } from "react";
import { QRCodeCanvas } from "qrcode.react";
import type { Elderly } from "@/lib/types";
import { elderlyPublicUrl } from "@/lib/site";
import { Button } from "./ui";

interface QrDialogProps {
  person: Elderly | null;
  onClose: () => void;
}

export default function QrDialog({ person, onClose }: QrDialogProps) {
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    if (person) {
      document.addEventListener("keydown", onKey);
      document.body.style.overflow = "hidden";
    }
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [person, onClose]);

  if (!person) return null;

  const url = elderlyPublicUrl(person.id);

  function getCanvas() {
    return wrapRef.current?.querySelector("canvas") ?? null;
  }

  function downloadPng() {
    const canvas = getCanvas();
    if (!canvas || !person) return;
    const link = document.createElement("a");
    link.download = `qr-${person.id}-${person.fullName}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  }

  function printQr() {
    const canvas = getCanvas();
    if (!canvas || !person) return;
    const dataUrl = canvas.toDataURL("image/png");
    const win = window.open("", "_blank", "width=480,height=640");
    if (!win) return;
    win.document.write(`
      <html lang="th"><head><title>QR ${person.id} ${person.fullName}</title>
      <style>
        body{font-family:sans-serif;text-align:center;padding:40px;color:#1a1a1a}
        h1{font-size:22px;margin:0 0 4px}
        p{font-size:15px;color:#6a6a6a;margin:0 0 20px;word-break:break-all}
        img{width:320px;height:320px}
      </style></head>
      <body>
        <h1>${person.fullName}</h1>
        <p>รหัส ${person.id}</p>
        <img src="${dataUrl}" alt="QR" />
        <p>${url}</p>
        <script>window.onload=function(){window.print()}</script>
      </body></html>`);
    win.document.close();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-dialog-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl bg-surface p-6 shadow-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="qr-dialog-title" className="text-xl font-bold">
              QR Code
            </h2>
            <p className="mt-0.5 text-ink-soft">
              {person.fullName} · รหัส {person.id}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="-m-1.5 rounded-lg p-1.5 text-ink-faint hover:bg-canvas hover:text-ink"
            aria-label="ปิด"
          >
            ✕
          </button>
        </div>

        <div
          ref={wrapRef}
          className="mt-5 flex justify-center rounded-xl bg-white p-5 ring-1 ring-line"
        >
          <QRCodeCanvas
            value={url}
            size={220}
            level="M"
            marginSize={2}
            title={`QR Code ของ ${person.fullName}`}
          />
        </div>

        <p className="mt-3 break-all text-center text-sm text-ink-faint">{url}</p>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <Button type="button" onClick={downloadPng}>
            ดาวน์โหลด PNG
          </Button>
          <Button type="button" variant="secondary" onClick={printQr}>
            พิมพ์
          </Button>
        </div>
      </div>
    </div>
  );
}
