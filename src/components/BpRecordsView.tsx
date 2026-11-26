"use client";

import { useState } from "react";
import type { BpRecord } from "@/lib/types";
import { Select } from "./ui";

function formatThaiDate(dateText: string) {
  const [y, m, d] = dateText.split("-").map(Number);
  if (!y || !m || !d) return dateText;
  return new Intl.DateTimeFormat("th-TH-u-ca-buddhist", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(y, m - 1, d));
}

/** แสดงบันทึกความดันทีละวัน — เลือกวันที่จากรายการได้ (ค่าเริ่มต้น = ล่าสุด) */
export default function BpRecordsView({ records }: { records: BpRecord[] }) {
  const sorted = [...records].sort((a, b) => b.date.localeCompare(a.date));
  const [idx, setIdx] = useState(0);
  const r = sorted[idx] ?? sorted[0];
  if (!r) return null;

  return (
    <div className="space-y-2.5">
      {sorted.length > 1 ? (
        <Select
          aria-label="เลือกวันที่วัดความดัน"
          value={idx}
          onChange={(e) => setIdx(Number(e.target.value))}
        >
          {sorted.map((x, i) => (
            <option key={i} value={i}>
              {formatThaiDate(x.date)}
              {i === 0 ? " (ล่าสุด)" : ""}
            </option>
          ))}
        </Select>
      ) : (
        <p className="text-base text-ink-faint">วัดเมื่อ {formatThaiDate(r.date)}</p>
      )}
      <div className="grid grid-cols-3 gap-2 text-center">
        {(
          [
            ["SYS (บน)", r.sys],
            ["DIA (ล่าง)", r.dia],
            ["PUL (ชีพจร)", r.pulse],
          ] as const
        ).map(([label, v]) => (
          <div key={label} className="rounded-xl bg-canvas px-2 py-2 ring-1 ring-line">
            <div className="text-sm text-ink-faint">{label}</div>
            <div className="text-xl font-semibold">{v || "–"}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
