export type Gender = "ชาย" | "หญิง" | "อื่น ๆ";

export type BloodType = "A" | "B" | "AB" | "O" | "ไม่ทราบ";

export const GENDERS: Gender[] = ["ชาย", "หญิง", "อื่น ๆ"];
export const BLOOD_TYPES: BloodType[] = ["A", "B", "AB", "O", "ไม่ทราบ"];

/** ฟิลด์ข้อมูลมาตรฐานที่ผู้ดูแลเลือก "ซ่อนจากบุคคลภายนอก" ได้ */
export const HIDEABLE_FIELDS = [
  { key: "phone", label: "เบอร์โทรศัพท์" },
  { key: "emergency_contact", label: "ผู้ติดต่อฉุกเฉิน" },
  { key: "address", label: "ที่อยู่" },
  { key: "health_conditions", label: "โรคประจำตัว" },
  { key: "medications", label: "ยาที่ใช้ประจำ" },
  { key: "notes", label: "หมายเหตุ / ข้อควรระวัง" },
] as const;

export type HideableKey = (typeof HIDEABLE_FIELDS)[number]["key"];

/**
 * หมวดหมู่มาตรฐาน (เรียงตามลำดับที่แสดงในหน้า public)
 * "การติดต่อ" กับ "ข้อมูลสุขภาพ" ตรงกับ section ที่มีอยู่แล้ว —
 * ฟิลด์กำหนดเองที่ใช้หมวดนี้จะถูกรวมเข้า section เดียวกัน ไม่สร้างใหม่
 */
export const FIELD_CATEGORIES = [
  "ข้อมูลทั่วไป",
  "การติดต่อ",
  "ข้อมูลสุขภาพ",
  "อื่น ๆ",
];

/** ฟิลด์ข้อมูลที่ผู้ดูแลสร้างเองต่อผู้สูงอายุ 1 คน */
export interface CustomField {
  id: string;
  label: string;
  category: string;
  value: string;
  /** true = ไม่โชว์ให้บุคคลภายนอกเห็น */
  hidden: boolean;
}

export interface Elderly {
  /** UUID สุ่ม — ใช้ใน URL และ QR Code */
  id: string;
  /** รหัสสั้นสำหรับแสดงผล เช่น "001" */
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
  healthConditions: string;
  allergies: string;
  medications: string;
  notes: string;
  customFields: CustomField[];
  /** รายชื่อฟิลด์มาตรฐานที่ซ่อนจากบุคคลภายนอก */
  hiddenFields: HideableKey[];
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
  customFields: [],
  hiddenFields: [],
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
  phone: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  address: string | null;
  blood_type: string;
  health_conditions: string | null;
  allergies: string;
  medications: string | null;
  notes: string | null;
  custom_fields: unknown;
  hidden_fields: string[] | null;
  updated_at: string;
}
