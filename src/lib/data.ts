import "server-only";
import { cache } from "react";
import { randomUUID } from "node:crypto";
import { createClient } from "@/lib/supabase/server";
import type { AddressParts } from "./address";
import type {
  BloodType,
  BpRecord,
  CustomField,
  Elderly,
  ElderlyInput,
  ElderlyRow,
  Gender,
  HideableKey,
} from "./types";
import { parseCoords } from "./geo";
import { BLOOD_TYPES, GENDERS, HIDEABLE_FIELDS } from "./types";

/**
 * ชั้นเข้าถึงข้อมูล — อ่าน/เขียนตาราง `elderly` บน Supabase (ฝั่ง server เท่านั้น)
 *
 * - listElderly / getElderly / create / update / delete : ต้องล็อกอิน (RLS: authenticated)
 * - getElderlyPublic : บุคคลภายนอกอ่านได้ทีละคนผ่าน RPC (ฟิลด์ที่ซ่อนไม่ถูกส่งกลับมา)
 */

const HIDEABLE_KEYS = HIDEABLE_FIELDS.map((f) => f.key) as HideableKey[];

function toGender(v: string): Gender {
  return (GENDERS as string[]).includes(v) ? (v as Gender) : "อื่น ๆ";
}

function toBloodType(v: string): BloodType {
  return (BLOOD_TYPES as string[]).includes(v) ? (v as BloodType) : "ไม่ทราบ";
}

function toNumberOrNull(v: string, decimals: number): number | null {
  const n = Number(v.trim());
  if (!v.trim() || !Number.isFinite(n) || n <= 0) return null;
  const f = 10 ** decimals;
  return Math.round(n * f) / f;
}

function bpNum(v: unknown): string {
  const n = Number(String(v ?? "").trim());
  return Number.isFinite(n) && n > 0 ? String(Math.round(n)) : "";
}

function normalizeBpRecords(v: unknown): BpRecord[] {
  if (!Array.isArray(v)) return [];
  return v
    .map((r) => {
      const o = (r ?? {}) as Record<string, unknown>;
      return {
        date: typeof o.date === "string" ? o.date : "",
        sys: bpNum(o.sys),
        dia: bpNum(o.dia),
        pulse: bpNum(o.pulse),
        ...(o.hidden === true ? { hidden: true } : {}),
      };
    })
    .filter((r) => r.date && (r.sys || r.dia || r.pulse));
}

/** ตัดแถวที่ไม่มีค่าหรือไม่มีวันที่ทิ้ง แล้วเรียงใหม่สุดก่อน */
function cleanBpRecords(v: BpRecord[]): BpRecord[] {
  return normalizeBpRecords(v).sort((a, b) => b.date.localeCompare(a.date));
}

function strArray(v: string[] | null): string[] {
  return Array.isArray(v) ? v.filter((s) => typeof s === "string" && s.trim() !== "") : [];
}

function cleanStrArray(v: string[]): string[] {
  return [...new Set(v.map((s) => s.trim()).filter(Boolean))];
}

function addressFromRow(
  houseNo: string | null,
  moo: string | null,
  subdistrict: string | null,
  district: string | null,
  province: string | null,
  postalCode: string | null
): AddressParts {
  return {
    houseNo: houseNo ?? "",
    moo: moo ?? "",
    subdistrict: subdistrict ?? "",
    district: district ?? "",
    province: province ?? "",
    postalCode: postalCode ?? "",
  };
}

function addressToRow(a: AddressParts) {
  return {
    house_no: a.houseNo.trim() || null,
    moo: a.moo.trim() || null,
    subdistrict: a.subdistrict.trim() || null,
    district: a.district.trim() || null,
    province: a.province.trim() || null,
    postal_code: a.postalCode.trim() || null,
  };
}

function normalizeCustomFields(raw: unknown): CustomField[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((f, i): CustomField => {
      const o = (f ?? {}) as Record<string, unknown>;
      return {
        id: typeof o.id === "string" && o.id ? o.id : `cf-${i}`,
        label: typeof o.label === "string" ? o.label : "",
        category: typeof o.category === "string" && o.category ? o.category : "อื่น ๆ",
        value: typeof o.value === "string" ? o.value : "",
        hidden: o.hidden === true,
      };
    })
    .filter((f) => f.label !== "" || f.value !== "");
}

function fromRow(row: ElderlyRow): Elderly {
  const hidden = Array.isArray(row.hidden_fields)
    ? (row.hidden_fields.filter((k) =>
        (HIDEABLE_KEYS as string[]).includes(k)
      ) as HideableKey[])
    : [];

  return {
    id: row.id,
    code: row.code,

    titlePrefix: row.title_prefix ?? "",
    fullName: row.full_name,
    age: row.age,
    birthDate: row.birth_date ?? "",
    gender: toGender(row.gender),
    maritalStatus: row.marital_status ?? "",

    registeredAddress: addressFromRow(
      row.registered_house_no,
      row.registered_moo,
      row.registered_subdistrict,
      row.registered_district,
      row.registered_province,
      row.registered_postal_code
    ),
    currentAddressSameAsRegistered: row.current_address_same_as_registered ?? false,
    currentAddress: addressFromRow(
      row.current_house_no,
      row.current_moo,
      row.current_subdistrict,
      row.current_district,
      row.current_province,
      row.current_postal_code
    ),

    photoUrl: row.photo_url ?? "",
    phone: row.phone ?? "",

    emergencyContactName: row.emergency_contact_name ?? "",
    emergencyContactRelation: row.emergency_contact_relation ?? "",
    emergencyContactPhone: row.emergency_contact_phone ?? "",

    caregiverSameAsEmergencyContact: row.caregiver_same_as_emergency_contact ?? false,
    caregiverName: row.caregiver_name ?? "",
    caregiverRelation: row.caregiver_relation ?? "",
    caregiverPhone: row.caregiver_phone ?? "",

    disabilityStatus: row.disability_status ?? "ไม่มี",
    disabilityType: row.disability_type ?? "",
    hasDisabilityCard: row.has_disability_card ?? "ไม่มี",
    disabilityCardType: row.disability_card_type ?? "",

    bpRecords: normalizeBpRecords(row.bp_records),
    weight: row.weight != null ? String(row.weight) : "",
    bloodType: toBloodType(row.blood_type),
    chronicDiseases: strArray(row.chronic_diseases),
    drugAllergy: row.drug_allergy ?? "",
    foodAllergy: row.food_allergy ?? "",
    allergies:
      row.allergies && row.allergies !== "ไม่มี" ? row.allergies : "",
    visionStatus: row.vision_status ?? "",
    hearingStatus: row.hearing_status ?? "",
    mobilityStatus: row.mobility_status ?? "",
    healthGroup: row.health_group ?? "",
    healthcareRights: row.healthcare_rights ?? "",
    primaryHospital: row.primary_hospital ?? "",
    healthConditions: row.health_conditions ?? "",
    medications: row.medications ?? "",
    notes: row.notes ?? "",

    occupation: row.occupation ?? "",
    incomeSource: strArray(row.income_source),
    careerSupportNeed: row.career_support_need ?? "",

    socialParticipation: row.social_participation ?? "",
    activities: strArray(row.activities),
    groupMemberships: strArray(row.group_memberships),
    skills: strArray(row.skills),

    latitude: row.latitude != null ? String(row.latitude) : "",
    longitude: row.longitude != null ? String(row.longitude) : "",
    livingWith: row.living_with ?? "",
    housingType: row.housing_type ?? "",
    houseCondition: row.house_condition ?? "",
    houseRiskDetail: row.house_risk_detail ?? "",
    safetyFeatures: strArray(row.safety_features),
    accidentHistory: row.accident_history ?? "",

    customFields: normalizeCustomFields(row.custom_fields),
    hiddenFields: hidden,
    updatedAt: row.updated_at,
  };
}

function toRow(input: ElderlyInput) {
  const customFields = input.customFields
    .map((f) => ({
      id: f.id || randomUUID(),
      label: f.label.trim(),
      category: f.category.trim() || "อื่น ๆ",
      value: f.value.trim(),
      hidden: !!f.hidden,
    }))
    .filter((f) => f.label !== "" && f.value !== "");

  const hiddenFields = [...new Set(input.hiddenFields)].filter((k) =>
    (HIDEABLE_KEYS as string[]).includes(k)
  );

  const registered = addressToRow(input.registeredAddress);
  const coords = parseCoords(input.latitude, input.longitude);
  const current = addressToRow(
    input.currentAddressSameAsRegistered ? input.registeredAddress : input.currentAddress
  );
  const caregiver = input.caregiverSameAsEmergencyContact
    ? {
        name: input.emergencyContactName.trim() || null,
        relation: input.emergencyContactRelation.trim() || null,
        phone: input.emergencyContactPhone.trim() || null,
      }
    : {
        name: input.caregiverName.trim() || null,
        relation: input.caregiverRelation.trim() || null,
        phone: input.caregiverPhone.trim() || null,
      };

  return {
    title_prefix: input.titlePrefix.trim() || null,
    full_name: input.fullName.trim(),
    age: Number(input.age) || 0,
    birth_date: input.birthDate || null,
    gender: input.gender,
    marital_status: input.maritalStatus.trim() || null,

    registered_house_no: registered.house_no,
    registered_moo: registered.moo,
    registered_subdistrict: registered.subdistrict,
    registered_district: registered.district,
    registered_province: registered.province,
    registered_postal_code: registered.postal_code,

    current_address_same_as_registered: input.currentAddressSameAsRegistered,
    current_house_no: current.house_no,
    current_moo: current.moo,
    current_subdistrict: current.subdistrict,
    current_district: current.district,
    current_province: current.province,
    current_postal_code: current.postal_code,

    photo_url: input.photoUrl.trim() || null,
    phone: input.phone.trim(),

    emergency_contact_name: input.emergencyContactName.trim() || null,
    emergency_contact_relation: input.emergencyContactRelation.trim() || null,
    emergency_contact_phone: input.emergencyContactPhone.trim() || null,

    caregiver_same_as_emergency_contact: input.caregiverSameAsEmergencyContact,
    caregiver_name: caregiver.name,
    caregiver_relation: caregiver.relation,
    caregiver_phone: caregiver.phone,

    disability_status: input.disabilityStatus.trim() || "ไม่มี",
    disability_type: input.disabilityType.trim() || null,
    has_disability_card: input.hasDisabilityCard.trim() || "ไม่มี",
    disability_card_type: input.disabilityCardType.trim() || null,

    bp_records: cleanBpRecords(input.bpRecords),
    weight: toNumberOrNull(input.weight, 1),
    blood_type: input.bloodType,
    chronic_diseases: cleanStrArray(input.chronicDiseases),
    drug_allergy: input.drugAllergy.trim() || null,
    food_allergy: input.foodAllergy.trim() || null,
    allergies: input.allergies.trim() || "ไม่มี",
    vision_status: input.visionStatus.trim() || null,
    hearing_status: input.hearingStatus.trim() || null,
    mobility_status: input.mobilityStatus.trim() || null,
    health_group: input.healthGroup.trim() || null,
    healthcare_rights: input.healthcareRights.trim() || null,
    primary_hospital: input.primaryHospital.trim() || null,
    health_conditions: input.healthConditions.trim(),
    medications: input.medications.trim() || null,
    notes: input.notes.trim() || null,

    occupation: input.occupation.trim() || null,
    income_source: cleanStrArray(input.incomeSource),
    career_support_need: input.careerSupportNeed.trim() || null,

    social_participation: input.socialParticipation.trim() || null,
    activities: cleanStrArray(input.activities),
    group_memberships: cleanStrArray(input.groupMemberships),
    skills: cleanStrArray(input.skills),

    latitude: coords?.lat ?? null,
    longitude: coords?.lng ?? null,
    living_with: input.livingWith.trim() || null,
    housing_type: input.housingType.trim() || null,
    house_condition: input.houseCondition.trim() || null,
    house_risk_detail: input.houseRiskDetail.trim() || null,
    safety_features: cleanStrArray(input.safetyFeatures),
    accident_history: input.accidentHistory.trim() || null,

    custom_fields: customFields,
    hidden_fields: hiddenFields,
  };
}

/* ---------- ผู้ดูแล (ต้องล็อกอิน) ---------- */

export async function listElderly(): Promise<Elderly[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("elderly")
    .select("*")
    .order("code", { ascending: true });
  if (error) throw new Error(error.message);
  return (data as ElderlyRow[]).map(fromRow);
}

/** เดารหัสถัดไปแบบเลข 3 หลัก (นับเฉพาะรหัสที่เป็นตัวเลขล้วน) */
export async function nextElderlyCode(): Promise<string> {
  const supabase = await createClient();
  const { data } = await supabase.from("elderly").select("code");
  const max = (data ?? []).reduce((m, r) => {
    const c = String(r.code ?? "");
    const n = parseInt(c, 10);
    return /^\d+$/.test(c) && n > m ? n : m;
  }, 0);
  return String(max + 1).padStart(3, "0");
}

export const getElderly = cache(async (id: string): Promise<Elderly | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("elderly")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) return null; // เช่น UUID ไม่ถูก format
  return data ? fromRow(data as ElderlyRow) : null;
});

function withCode(input: ElderlyInput) {
  const row = toRow(input);
  const code = input.code.trim();
  // เว้นว่าง = ให้ DB สร้างให้ (create) / ไม่เปลี่ยน (update)
  return code ? { ...row, code } : row;
}

function friendlyDbError(message: string): string {
  if (/duplicate key|unique constraint/i.test(message) && /code/i.test(message)) {
    return "รหัสประจำตัวนี้มีอยู่แล้ว กรุณาใช้รหัสอื่น";
  }
  return message;
}

export async function createElderly(input: ElderlyInput): Promise<Elderly> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("elderly")
    .insert(withCode(input))
    .select("*")
    .single();
  if (error) throw new Error(friendlyDbError(error.message));
  return fromRow(data as ElderlyRow);
}

export async function updateElderly(
  id: string,
  input: ElderlyInput
): Promise<Elderly> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("elderly")
    .update(withCode(input))
    .eq("id", id)
    .select("*")
    .single();
  if (error) throw new Error(friendlyDbError(error.message));
  return fromRow(data as ElderlyRow);
}

export async function deleteElderly(id: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("elderly").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

/* ---------- บุคคลภายนอก (ปลายทางของ QR) ---------- */

export const getElderlyPublic = cache(
  async (id: string): Promise<Elderly | null> => {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("get_elderly_public", {
      p_id: id,
    });
    if (error || !data || typeof data !== "object") return null;
    return fromRow(data as ElderlyRow);
  }
);
