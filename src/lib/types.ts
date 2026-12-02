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
  { key: "birth_date", label: "2. วันเดือนปีเกิด" },
  { key: "marital_status", label: "5. สถานภาพ" },
  { key: "registered_address", label: "6. ที่อยู่ตามทะเบียนบ้าน" },
  { key: "current_address", label: "7. ที่อยู่ปัจจุบัน" },
  { key: "phone", label: "8. เบอร์โทรศัพท์" },
  { key: "emergency_contact", label: "9. ผู้ติดต่อฉุกเฉิน" },
  { key: "caregiver", label: "10. ผู้ดูแลหลักเมื่อเจ็บป่วย" },
  { key: "disability", label: "11. ความพิการ" },
  { key: "disability_card", label: "12. บัตรคนพิการ" },
  { key: "bp_record", label: "13. บันทึกความดัน" },
  { key: "weight", label: "14. น้ำหนัก" },
  { key: "chronic_diseases", label: "16. โรคประจำตัว (แบบเลือก)" },
  { key: "vision_status", label: "18. การมองเห็น" },
  { key: "hearing_status", label: "19. การได้ยิน" },
  { key: "mobility_status", label: "20. การเคลื่อนไหว" },
  { key: "health_group", label: "21. กลุ่มสถานะสุขภาพ" },
  { key: "healthcare_rights", label: "22. สิทธิการรักษาพยาบาล" },
  { key: "primary_hospital", label: "23. โรงพยาบาล/หน่วยบริการประจำ" },
  { key: "health_conditions", label: "โรคประจำตัว (อธิบายเพิ่มเติม)" },
  { key: "medications", label: "ยาที่ใช้ประจำ" },
  { key: "notes", label: "หมายเหตุ / ข้อควรระวัง" },
  { key: "occupation", label: "24. อาชีพปัจจุบัน" },
  { key: "income_source", label: "25. แหล่งที่มาของรายได้หลัก" },
  { key: "career_support_need", label: "26. ความต้องการส่งเสริมด้านอาชีพ" },
  { key: "social_participation", label: "27. การเข้าร่วมกิจกรรมทางสังคม" },
  { key: "activities", label: "28. กิจกรรมที่เข้าร่วม" },
  { key: "group_memberships", label: "29. เป็นสมาชิกกลุ่ม/องค์กร" },
  { key: "skills", label: "30. ทักษะ/ความสามารถพิเศษ" },
  { key: "house_location", label: "ตำแหน่งที่ตั้งบ้าน (แผนที่)" },
  { key: "living_with", label: "31. พักอาศัยอยู่กับ" },
  { key: "housing_type", label: "32. ลักษณะที่อยู่อาศัย" },
  { key: "house_condition", label: "33. สภาพบ้าน" },
  { key: "safety_features", label: "34. ความปลอดภัย/สิ่งอำนวยความสะดวก" },
  { key: "accident_history", label: "35. ประวัติการเกิดอุบัติเหตุในบ้าน" },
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

/** บันทึกความดัน 1 ครั้ง — ค่าเป็นสตริงตัวเลขล้วน หรือ "" */
export interface BpRecord {
  date: string; // YYYY-MM-DD (ค.ศ.)
  sys: string;
  dia: string;
  pulse: string;
  hidden?: boolean; // true = ไม่แสดงในหน้าสาธารณะ
}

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
  /** รหัสประจำตัวสั้น เช่น "001" — ผู้ดูแลกรอกเองได้ หรือเว้นว่างให้ระบบสร้าง */
  code: string;

  // ---------- ส่วนที่ 1: ข้อมูลทั่วไป ----------
  titlePrefix: string;
  fullName: string;
  birthDate: string; // YYYY-MM-DD (ค.ศ.) หรือ ""
  age: number;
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
  bpRecords: BpRecord[]; // บันทึกความดันหลายวัน
  weight: string; // กก. — ตัวเลข/ทศนิยม หรือ ""
  bloodType: BloodType;
  chronicDiseases: string[];
  drugAllergy: string; // แพ้ยา
  foodAllergy: string; // แพ้อาหาร
  allergies: string; // แพ้อื่น ๆ / รายละเอียดเพิ่มเติม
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
  latitude: string; // องศาทศนิยม หรือ "" — กรอกเฉพาะตอนเพิ่ม/แก้ไข ไม่แสดงเป็นข้อความตอนดูข้อมูล
  longitude: string;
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

/** ข้อมูลที่กรอกจากฟอร์ม (ไม่มี id / timestamps) — code กรอกได้ เว้นว่างให้ระบบสร้าง */
export type ElderlyInput = Omit<Elderly, "id" | "updatedAt">;

export const EMPTY_ELDERLY_INPUT: ElderlyInput = {
  code: "",
  titlePrefix: "",
  fullName: "",
  birthDate: "",
  age: 0,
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

  bpRecords: [],
  weight: "",
  bloodType: "ไม่ทราบ",
  chronicDiseases: [],
  drugAllergy: "",
  foodAllergy: "",
  allergies: "",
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

  latitude: "",
  longitude: "",
  livingWith: "",
  housingType: "",
  houseCondition: "",
  houseRiskDetail: "",
  safetyFeatures: [],
  accidentHistory: "",

  customFields: [],
  // ค่าเริ่มต้น: ไม่ซ่อนอะไร — ผู้ดูแลเลือกซ่อนทีละข้อได้เองที่ปุ่มข้างหัวข้อ
  hiddenFields: [],
};

export function toInput(e: Elderly): ElderlyInput {
  const { id: _id, updatedAt: _u, ...rest } = e;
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

  bp_records: unknown;
  weight: number | null;
  blood_type: string;
  chronic_diseases: string[] | null;
  drug_allergy: string | null;
  food_allergy: string | null;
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

  latitude: number | null;
  longitude: number | null;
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
