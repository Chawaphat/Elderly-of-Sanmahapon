"use client";

export interface Province {
  code: string;
  name: string;
}
export interface Amphoe {
  code: string;
  name: string;
  provinceCode: string;
}
export interface Tambon {
  code: string;
  name: string;
  amphoeCode: string;
  zipcode: string;
}

interface ThaiAddressData {
  provinces: Province[];
  amphoes: Amphoe[];
  tambons: Tambon[];
}

let cached: Promise<ThaiAddressData> | null = null;

/** โหลดฐานข้อมูล จังหวัด/อำเภอ/ตำบล แบบ dynamic import (ไฟล์รวม ~750KB ไม่บันเดิลไปกับหน้าอื่น) */
export function loadThaiAddressData(): Promise<ThaiAddressData> {
  if (!cached) {
    cached = Promise.all([
      import("./thai-address/provinces.json").then((m) => m.default as Province[]),
      import("./thai-address/amphoes.json").then((m) => m.default as Amphoe[]),
      import("./thai-address/tambons.json").then((m) => m.default as Tambon[]),
    ]).then(([provinces, amphoes, tambons]) => ({ provinces, amphoes, tambons }));
  }
  return cached;
}
