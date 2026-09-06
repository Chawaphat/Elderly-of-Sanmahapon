import { EMPTY_ADDRESS, type AddressParts } from "./address";

export type Gender = "ชาย" | "หญิง" | "อื่น ๆ";

export type BloodType = "A" | "B" | "AB" | "O" | "ไม่ทราบ";

export const GENDERS: Gender[] = ["ชาย", "หญิง", "อื่น ๆ"];
export const BLOOD_TYPES: BloodType[] = ["A", "B", "AB", "O", "ไม่ทราบ"];

/**
 * แต่ละหัวข้อ (คำถามในแบบสำรวจ) ที่ผู้ดูแลเลือก "ซ่อนจากบุคคลภายนอก" ได้ทีละข้อ
 * ชื่อ / อายุ / เพศ / กรุ๊ปเลือด / ประวัติแพ้ยา ไม่อยู่ในนี้ — แสดงต่อทุกคนเสมอเพื่อความปลอดภัย
 */
export const HIDEABLE_FIELDS = [
  { key: "birth_date", label: "3. วันเดือนปีเกิด" },
  { key: "marital_status", label: "5. สถานภาพ" },
  { key: "registered_address", label: "6. ที่อยู่ตามทะเบียนบ้าน" },
  { key: "current_address", label: "7. ที่อยู่ปัจจุบัน" },
  { key: "phone", label: "8. เบอร์โทรศัพท์" },
  { key: "emergency_contact", label: "9. ผู้ติดต่อฉุกเฉิน" },
  { key: "caregiver", label: "10. ผู้ดูแลหลักเมื่อเจ็บป่วย" },
  { key: "disability", label: "11. ความพิการ" },
  { key: "disability_card", label: "12. บัตรคนพิการ" },
  { key: "chronic_diseases", label: "14. โรคประจำตัว (แบบเลือก)" },
  { key: "vision_status", label: "16. การมองเห็น" },
  { key: "hearing_status", label: "17. การได้ยิน" },
  { key: "mobility_status", label: "18. การเคลื่อนไหว" },
  { key: "health_group", label: "19. กลุ่มสถานะสุขภาพ" },
  { key: "healthcare_rights", label: "20. สิทธิการรักษาพยาบาล" },
  { key: "primary_hospital", label: "21. โรงพยาบาล/หน่วยบริการประจำ" },
  { key: "health_conditions", label: "โรคประจำตัว (อธิบายเพิ่มเติม)" },
  { key: "medications", label: "ยาที่ใช้ประจำ" },
  { key: "notes", label: "หมายเหตุ / ข้อควรระวัง" },
  { key: "occupation", label: "22. อาชีพปัจจุบัน" },
  { key: "income_source", label: "23. แหล่งที่มาของรายได้หลัก" },
  { key: "career_support_need", label: "24. ความต้องการส่งเสริมด้านอาชีพ" },
  { key: "social_participation", label: "25. การเข้าร่วมกิจกรรมทางสังคม" },
  { key: "activities", label: "26. กิจกรรมที่เข้าร่วม" },
  { key: "group_memberships", label: "27. เป็นสมาชิกกลุ่ม/องค์กร" },
  { key: "skills", label: "28. ทักษะ/ความสามารถพิเศษ" },
  { key: "living_with", label: "29. พักอาศัยอยู่กับ" },
  { key: "housing_type", label: "30. ลักษณะที่อยู่อาศัย" },
  { key: "house_condition", label: "31. สภาพบ้าน" },
  { key: "safety_features", label: "32. ความปลอดภัย/สิ่งอำนวยความสะดวก" },
  { key: "accident_history", label: "33. ประวัติการเกิดอุบัติเหตุในบ้าน" },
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
  hidden: boolean;
}

export interface Elderly {
  /** UUID สุ่ม — ใช้ใน URL และ QR Code */
  id: string;
  /** รหัสสั้นสำหรับแสดงผล เช่น "001" */
  code: string;

  // ---------- ส่วนที่ 1: ข้อมูลทั่วไป ----------
  titlePrefix: string;
  fullName: string;
  age: number;
  birthDate: string; // YYYY-MM-DD (ค.ศ.) หรือ ""
  gender: Gender;
  maritalStatus: string;

  registeredAddress: AddressParts;
  currentAddressSameAsRegistered: boolean;
  currentAddress: AddressParts;

  photoUrl: string;
  phone: string;

  emergencyContactName: string;
  emergencyContactRelation: string;
  emergencyContactPhone: string;

  caregiverSameAsEmergencyContact: boolean;
  caregiverName: string;
  caregiverRelation: string;
  caregiverPhone: string;

  disabilityStatus: string;
  disabilityType: string;
  hasDisabilityCard: string;
  disabilityCardType: string;

  // ---------- ส่วนที่ 2: ข้อมูลด้านสุขภาพ ----------
  bloodType: BloodType;
  chronicDiseases: string[];
  allergies: string;
  visionStatus: string;
  hearingStatus: string;
  mobilityStatus: string;
  healthGroup: string;
  healthcareRights: string;
  primaryHospital: string;
  healthConditions: string;
  medications: string;
  notes: string;

  // ---------- ส่วนที่ 3: เศรษฐกิจและรายได้ ----------
  occupation: string;
  incomeSource: string[];
  careerSupportNeed: string;

  // ---------- ส่วนที่ 4: สังคมและการมีส่วนร่วม ----------
  socialParticipation: string;
  activities: string[];
  groupMemberships: string[];
  skills: string[];

  // ---------- ส่วนที่ 5: ที่อยู่อาศัยและความปลอดภัย ----------
  livingWith: string;
  housingType: string;
  houseCondition: string;
  houseRiskDetail: string;
  safetyFeatures: string[];
  accidentHistory: string;

  // ---------- อื่น ๆ ----------
  customFields: CustomField[];
  hiddenFields: HideableKey[];
  updatedAt: string;
}

/** ข้อมูลที่กรอกจากฟอร์ม (ไม่มี id / code / timestamps) */
export type ElderlyInput = Omit<Elderly, "id" | "code" | "updatedAt">;

export const EMPTY_ELDERLY_INPUT: ElderlyInput = {
  titlePrefix: "",
  fullName: "",
  age: 0,
  birthDate: "",
  gender: "ชาย",
  maritalStatus: "",

  registeredAddress: { ...EMPTY_ADDRESS },
  currentAddressSameAsRegistered: false,
  currentAddress: { ...EMPTY_ADDRESS },

  photoUrl: "",
  phone: "",

  emergencyContactName: "",
  emergencyContactRelation: "",
  emergencyContactPhone: "",

  caregiverSameAsEmergencyContact: false,
  caregiverName: "",
  caregiverRelation: "",
  caregiverPhone: "",

  disabilityStatus: "ไม่มี",
  disabilityType: "",
  hasDisabilityCard: "ไม่มี",
  disabilityCardType: "",

  bloodType: "ไม่ทราบ",
  chronicDiseases: [],
  allergies: "ไม่มี",
  visionStatus: "",
  hearingStatus: "",
  mobilityStatus: "",
  healthGroup: "",
  healthcareRights: "",
  primaryHospital: "",
  healthConditions: "",
  medications: "",
  notes: "",

  occupation: "",
  incomeSource: [],
  careerSupportNeed: "",

  socialParticipation: "",
  activities: [],
  groupMemberships: [],
  skills: [],

  livingWith: "",
  housingType: "",
  houseCondition: "",
  houseRiskDetail: "",
  safetyFeatures: [],
  accidentHistory: "",

  customFields: [],
  // ข้อมูลเศรษฐกิจ/สังคม/ที่อยู่อาศัย ค่อนข้างละเอียดอ่อน — ซ่อนจากบุคคลภายนอกไว้ก่อนโดยค่าเริ่มต้น
  hiddenFields: [
    "occupation",
    "income_source",
    "career_support_need",
    "social_participation",
    "activities",
    "group_memberships",
    "skills",
    "living_with",
    "housing_type",
    "house_condition",
    "safety_features",
    "accident_history",
  ],
};

export function toInput(e: Elderly): ElderlyInput {
  const { id: _id, code: _code, updatedAt: _u, ...rest } = e;
  return rest;
}

/** แถวในตาราง Supabase (snake_case) */
export interface ElderlyRow {
  id: string;
  code: string;

  title_prefix: string | null;
  full_name: string;
  age: number;
  birth_date: string | null;
  gender: string;
  marital_status: string | null;

  registered_house_no: string | null;
  registered_moo: string | null;
  registered_subdistrict: string | null;
  registered_district: string | null;
  registered_province: string | null;
  registered_postal_code: string | null;

  current_address_same_as_registered: boolean | null;
  current_house_no: string | null;
  current_moo: string | null;
  current_subdistrict: string | null;
  current_district: string | null;
  current_province: string | null;
  current_postal_code: string | null;

  photo_url: string | null;
  phone: string | null;

  emergency_contact_name: string | null;
  emergency_contact_relation: string | null;
  emergency_contact_phone: string | null;

  caregiver_same_as_emergency_contact: boolean | null;
  caregiver_name: string | null;
  caregiver_relation: string | null;
  caregiver_phone: string | null;

  disability_status: string | null;
  disability_type: string | null;
  has_disability_card: string | null;
  disability_card_type: string | null;

  blood_type: string;
  chronic_diseases: string[] | null;
  allergies: string;
  vision_status: string | null;
  hearing_status: string | null;
  mobility_status: string | null;
  health_group: string | null;
  healthcare_rights: string | null;
  primary_hospital: string | null;
  health_conditions: string | null;
  medications: string | null;
  notes: string | null;

  occupation: string | null;
  income_source: string[] | null;
  career_support_need: string | null;

  social_participation: string | null;
  activities: string[] | null;
  group_memberships: string[] | null;
  skills: string[] | null;

  living_with: string | null;
  housing_type: string | null;
  house_condition: string | null;
  house_risk_detail: string | null;
  safety_features: string[] | null;
  accident_history: string | null;

  custom_fields: unknown;
  hidden_fields: string[] | null;
  updated_at: string;
}
