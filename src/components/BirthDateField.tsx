"use client";

import { useState } from "react";
import { Select } from "./ui";

const THAI_MONTHS = [
  "มกราคม",
  "กุมภาพันธ์",
  "มีนาคม",
  "เมษายน",
  "พฤษภาคม",
  "มิถุนายน",
  "กรกฎาคม",
  "สิงหาคม",
  "กันยายน",
  "ตุลาคม",
  "พฤศจิกายน",
  "ธันวาคม",
];

function daysInMonth(ceYear: number, month1to12: number) {
  return new Date(ceYear, month1to12, 0).getDate();
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}

interface Props {
  /** ค.ศ. แบบ "YYYY-MM-DD" หรือ "" */
  value: string;
  onChange: (value: string) => void;
}

/** เลือกวัน → เดือน → ปี (พ.ศ.) ทีละลำดับ แทนปฏิทินป๊อปอัป ใช้ง่ายกว่าสำหรับผู้สูงอายุ/ผู้กรอกแทน */
export default function BirthDateField({ value, onChange }: Props) {
  const parsed = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const [day, setDay] = useState<number | undefined>(parsed ? Number(parsed[3]) : undefined);
  const [month, setMonth] = useState<number | undefined>(parsed ? Number(parsed[2]) : undefined);
  const [beYear, setBeYear] = useState<number | undefined>(
    parsed ? Number(parsed[1]) + 543 : undefined
  );

  const nowBE = new Date().getFullYear() + 543;
  const beYears = Array.from({ length: 111 }, (_, i) => nowBE - i);
  const maxDay = beYear && month ? daysInMonth(beYear - 543, month) : 31;

  function commit(d: number | undefined, m: number | undefined, by: number | undefined) {
    if (d && m && by) {
      const cy = by - 543;
      const clamped = Math.min(d, daysInMonth(cy, m));
      onChange(`${cy}-${pad(m)}-${pad(clamped)}`);
    } else {
      onChange("");
    }
  }

  return (
    <div className="grid grid-cols-3 gap-2">
      <Select
        aria-label="วันเกิด"
        value={day ?? ""}
        onChange={(e) => {
          const v = e.target.value ? Number(e.target.value) : undefined;
          setDay(v);
          commit(v, month, beYear);
        }}
      >
        <option value="">วัน</option>
        {Array.from({ length: maxDay }, (_, i) => i + 1).map((d) => (
          <option key={d} value={d}>
            {d}
          </option>
        ))}
      </Select>

      <Select
        aria-label="เดือนเกิด"
        value={month ?? ""}
        onChange={(e) => {
          const v = e.target.value ? Number(e.target.value) : undefined;
          setMonth(v);
          commit(day, v, beYear);
        }}
      >
        <option value="">เดือน</option>
        {THAI_MONTHS.map((m, i) => (
          <option key={m} value={i + 1}>
            {m}
          </option>
        ))}
      </Select>

      <Select
        aria-label="ปีเกิด (พ.ศ.)"
        value={beYear ?? ""}
        onChange={(e) => {
          const v = e.target.value ? Number(e.target.value) : undefined;
          setBeYear(v);
          commit(day, month, v);
        }}
      >
        <option value="">ปี พ.ศ.</option>
        {beYears.map((y) => (
          <option key={y} value={y}>
            {y}
          </option>
        ))}
      </Select>
    </div>
  );
}
