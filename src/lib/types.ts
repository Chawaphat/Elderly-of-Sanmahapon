export type Gender = "ชาย" | "หญิง" | "อื่น ๆ";

export type BloodType = "A" | "B" | "AB" | "O" | "ไม่ทราบ";

export const GENDERS: Gender[] = ["ชาย", "หญิง", "อื่น ๆ"];
export const BLOOD_TYPES: BloodType[] = ["A", "B", "AB", "O", "ไม่ทราบ"];

export interface Elderly {
  /** UUID สุ่ม — ใช้ใน URL และ QR Code (เดายาก) */
  id: string;
  /** รหัสสั้นสำหรับแสดงผล เช่น "001" (ไม่ใช้ใน URL) */
  code: string;
  fullName: string;
  age: number;
  gender: Gender;
  photoUrl: string;
  phone: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  address: string;
  bloodType: BloodType;
  /** โรคประจำตัว / ข้อมูลสุขภาพโดยรวม */
  healthConditions: string;
  /** ยา/อาหารที่แพ้ — ถ้าไม่แพ้ให้ใส่ "ไม่มี" */
  allergies: string;
  /** ยาที่ใช้ประจำ */
  medications: string;
  notes: string;
  updatedAt: string;
}

/** ข้อมูลที่กรอกจากฟอร์ม (ไม่มี id / code / timestamps) */
export type ElderlyInput = Omit<Elderly, "id" | "code" | "updatedAt">;

export const EMPTY_ELDERLY_INPUT: ElderlyInput = {
  fullName: "",
  age: 0,
  gender: "ชาย",
  photoUrl: "",
  phone: "",
  emergencyContactName: "",
  emergencyContactPhone: "",
  address: "",
  bloodType: "ไม่ทราบ",
  healthConditions: "",
  allergies: "ไม่มี",
  medications: "",
  notes: "",
};

export function toInput(e: Elderly): ElderlyInput {
  const { id: _id, code: _code, updatedAt: _u, ...rest } = e;
  return rest;
}

/** แถวในตาราง Supabase (snake_case) */
export interface ElderlyRow {
  id: string;
  code: string;
  full_name: string;
  age: number;
  gender: string;
  photo_url: string | null;
  phone: string;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  address: string;
  blood_type: string;
  health_conditions: string;
  allergies: string;
  medications: string | null;
  notes: string | null;
  updated_at: string;
}
