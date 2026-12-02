import type { BpRecord } from "@/lib/types";

function formatThaiDate(dateText: string) {
  const [y, m, d] = dateText.split("-").map(Number);
  if (!y || !m || !d) return dateText;
  return new Intl.DateTimeFormat("th-TH-u-ca-buddhist", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(y, m - 1, d));
}

/** แสดงบันทึกความดันทุกรอบ (ใหม่สุดก่อน) — วันที่และค่าอยู่ในการ์ดเดียวกัน; รอบที่ถูกซ่อนไม่แสดง */
export default function BpRecordsView({ records }: { records: BpRecord[] }) {
  const sorted = records
    .filter((r) => !r.hidden)
    .sort((a, b) => b.date.localeCompare(a.date));
  if (sorted.length === 0) return null;

  return (
    <div className="space-y-2">
      {sorted.map((r, i) => (
        <div key={i} className="overflow-hidden rounded-xl bg-canvas ring-1 ring-line">
          <div className="px-3 py-1.5 text-sm font-medium">
            {formatThaiDate(r.date)}
            {i === 0 && sorted.length > 1 ? (
              <span className="ml-1.5 text-ink-faint">(ล่าสุด)</span>
            ) : null}
          </div>
          <div className="grid grid-cols-3 divide-x divide-line border-t border-line text-center">
            {(
              [
                ["SYS (บน)", r.sys],
                ["DIA (ล่าง)", r.dia],
                ["PUL (ชีพจร)", r.pulse],
              ] as const
            ).map(([label, v]) => (
              <div key={label} className="px-2 py-1">
                <div className="text-xs text-ink-faint">{label}</div>
                <div className="text-lg font-semibold leading-tight">{v || "–"}</div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
