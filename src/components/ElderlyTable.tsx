"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import type { Elderly } from "@/lib/types";
import { elderlyPublicUrl } from "@/lib/site";
import Avatar from "./Avatar";
import QrDialog from "./QrDialog";
import { TextInput } from "./ui";

export default function ElderlyTable({ elderly }: { elderly: Elderly[] }) {
  const [query, setQuery] = useState("");
  const [qrPerson, setQrPerson] = useState<Elderly | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return elderly;
    return elderly.filter(
      (e) =>
        e.fullName.toLowerCase().includes(q) ||
        e.code.includes(q) ||
        e.phone.includes(q)
    );
  }, [elderly, query]);

  return (
    <div>
      <TextInput
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="ค้นหาด้วยชื่อ · รหัส · เบอร์โทร"
        className="max-w-md"
      />

      {/* จอใหญ่: ตาราง */}
      <div className="mt-6 hidden overflow-hidden rounded-2xl bg-surface shadow-card ring-1 ring-line md:block">
        <table className="w-full text-left">
          <thead>
            <tr className="text-sm text-ink-faint">
              <th className="px-5 py-3.5 font-medium">รหัส</th>
              <th className="px-5 py-3.5 font-medium">ชื่อ</th>
              <th className="px-5 py-3.5 font-medium">QR</th>
              <th className="px-5 py-3.5 text-right font-medium">จัดการ</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr>
                <td colSpan={4} className="px-5 py-12 text-center text-ink-soft">
                  ไม่พบข้อมูลที่ค้นหา
                </td>
              </tr>
            )}
            {filtered.map((e) => (
              <tr
                key={e.id}
                className="border-t border-line transition-colors hover:bg-canvas"
              >
                <td className="px-5 py-3.5 font-semibold tabular-nums text-ink-soft">
                  {e.code}
                </td>
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-3">
                    <Avatar name={e.fullName} src={e.photoUrl} size={44} />
                    <div>
                      <div className="font-medium">{e.fullName}</div>
                      <div className="text-sm text-ink-faint">
                        {e.age} ปี · {e.gender}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-3.5">
                  <button
                    type="button"
                    onClick={() => setQrPerson(e)}
                    className="rounded-lg p-1 ring-1 ring-line-strong transition-colors hover:ring-brand"
                    aria-label={`ดู QR Code ของ ${e.fullName}`}
                  >
                    <QRCodeSVG value={elderlyPublicUrl(e.id)} size={40} level="M" />
                  </button>
                </td>
                <td className="px-5 py-3.5">
                  <div className="flex items-center justify-end gap-1.5">
                    <Link
                      href={`/elderly/${e.id}`}
                      className="rounded-lg px-3 py-1.5 text-[0.95rem] text-ink-soft ring-1 ring-line-strong hover:bg-surface hover:text-ink"
                    >
                      ดู
                    </Link>
                    <Link
                      href={`/admin/${e.id}/edit`}
                      className="rounded-lg px-3 py-1.5 text-[0.95rem] font-medium text-brand ring-1 ring-brand/25 hover:bg-brand-soft"
                    >
                      แก้ไข
                    </Link>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* มือถือ: การ์ด */}
      <div className="mt-6 grid gap-3 md:hidden">
        {filtered.length === 0 && (
          <p className="rounded-2xl bg-surface px-5 py-12 text-center text-ink-soft shadow-card ring-1 ring-line">
            ไม่พบข้อมูลที่ค้นหา
          </p>
        )}
        {filtered.map((e) => (
          <div
            key={e.id}
            className="rounded-2xl bg-surface p-4 shadow-card ring-1 ring-line"
          >
            <div className="flex items-center gap-3">
              <Avatar name={e.fullName} src={e.photoUrl} size={52} />
              <div className="min-w-0 flex-1">
                <div className="font-semibold">{e.fullName}</div>
                <div className="text-sm text-ink-faint">
                  รหัส {e.code} · {e.age} ปี · {e.gender}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setQrPerson(e)}
                className="rounded-lg p-1 ring-1 ring-line-strong"
                aria-label={`ดู QR Code ของ ${e.fullName}`}
              >
                <QRCodeSVG value={elderlyPublicUrl(e.id)} size={38} level="M" />
              </button>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Link
                href={`/elderly/${e.id}`}
                className="rounded-lg py-2.5 text-center text-[0.95rem] text-ink-soft ring-1 ring-line-strong"
              >
                ดูข้อมูล
              </Link>
              <Link
                href={`/admin/${e.id}/edit`}
                className="rounded-lg py-2.5 text-center text-[0.95rem] font-medium text-brand ring-1 ring-brand/25"
              >
                แก้ไข
              </Link>
            </div>
          </div>
        ))}
      </div>

      <QrDialog person={qrPerson} onClose={() => setQrPerson(null)} />
    </div>
  );
}
