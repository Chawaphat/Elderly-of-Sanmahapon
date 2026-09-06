"use client";

import { useEffect, useState } from "react";
import { loadThaiAddressData, type Amphoe, type Province, type Tambon } from "@/lib/thai-address";
import type { AddressParts } from "@/lib/address";
import { Field, Select, TextInput } from "./ui";

interface Props {
  idPrefix: string;
  value: AddressParts;
  onChange: (value: AddressParts) => void;
}

/** เลือกจังหวัด → อำเภอ → ตำบล (auto กรองตามลำดับ) → รหัสไปรษณีย์ auto → หมู่ที่ → บ้านเลขที่ */
export default function AddressFields({ idPrefix, value, onChange }: Props) {
  const [data, setData] = useState<{
    provinces: Province[];
    amphoes: Amphoe[];
    tambons: Tambon[];
  } | null>(null);

  useEffect(() => {
    let alive = true;
    loadThaiAddressData().then((d) => {
      if (alive) setData(d);
    });
    return () => {
      alive = false;
    };
  }, []);

  const loading = !data;
  const provinceCode = data?.provinces.find((p) => p.name === value.province)?.code;
  const amphoesInProvince = data && provinceCode
    ? data.amphoes.filter((a) => a.provinceCode === provinceCode)
    : [];
  const amphoeCode = amphoesInProvince.find((a) => a.name === value.district)?.code;
  const tambonsInAmphoe = data && amphoeCode
    ? data.tambons.filter((t) => t.amphoeCode === amphoeCode)
    : [];

  function set(patch: Partial<AddressParts>) {
    onChange({ ...value, ...patch });
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="จังหวัด" htmlFor={`${idPrefix}-province`}>
        <Select
          id={`${idPrefix}-province`}
          value={value.province}
          disabled={loading}
          onChange={(e) => set({ province: e.target.value, district: "", subdistrict: "", postalCode: "" })}
        >
          <option value="">{loading ? "กำลังโหลดข้อมูล…" : "เลือกจังหวัด…"}</option>
          {data?.provinces.map((p) => (
            <option key={p.code} value={p.name}>
              {p.name}
            </option>
          ))}
        </Select>
      </Field>

      <Field label="อำเภอ / เขต" htmlFor={`${idPrefix}-district`}>
        <Select
          id={`${idPrefix}-district`}
          value={value.district}
          disabled={!value.province}
          onChange={(e) => set({ district: e.target.value, subdistrict: "", postalCode: "" })}
        >
          <option value="">{value.province ? "เลือกอำเภอ…" : "เลือกจังหวัดก่อน"}</option>
          {amphoesInProvince.map((a) => (
            <option key={a.code} value={a.name}>
              {a.name}
            </option>
          ))}
        </Select>
      </Field>

      <Field label="ตำบล / แขวง" htmlFor={`${idPrefix}-subdistrict`}>
        <Select
          id={`${idPrefix}-subdistrict`}
          value={value.subdistrict}
          disabled={!value.district}
          onChange={(e) => {
            const name = e.target.value;
            const t = tambonsInAmphoe.find((t) => t.name === name);
            set({ subdistrict: name, postalCode: t?.zipcode || "" });
          }}
        >
          <option value="">{value.district ? "เลือกตำบล…" : "เลือกอำเภอก่อน"}</option>
          {tambonsInAmphoe.map((t) => (
            <option key={t.code} value={t.name}>
              {t.name}
            </option>
          ))}
        </Select>
      </Field>

      <Field label="รหัสไปรษณีย์" htmlFor={`${idPrefix}-postal`} hint="กรอกเองได้ถ้าไม่ตรงกับที่ระบบเติมให้">
        <TextInput
          id={`${idPrefix}-postal`}
          inputMode="numeric"
          maxLength={5}
          value={value.postalCode}
          onChange={(e) => set({ postalCode: e.target.value.replace(/[^0-9]/g, "") })}
        />
      </Field>

      <Field label="หมู่ที่" htmlFor={`${idPrefix}-moo`}>
        <TextInput
          id={`${idPrefix}-moo`}
          value={value.moo}
          onChange={(e) => set({ moo: e.target.value })}
        />
      </Field>

      <Field label="บ้านเลขที่" htmlFor={`${idPrefix}-houseNo`}>
        <TextInput
          id={`${idPrefix}-houseNo`}
          value={value.houseNo}
          onChange={(e) => set({ houseNo: e.target.value })}
        />
      </Field>
    </div>
  );
}
