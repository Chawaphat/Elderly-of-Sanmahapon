import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type {
  BloodType,
  Elderly,
  ElderlyInput,
  ElderlyRow,
  Gender,
} from "./types";
import { BLOOD_TYPES, GENDERS } from "./types";

/**
 * ชั้นเข้าถึงข้อมูล — อ่าน/เขียนตาราง `elderly` บน Supabase (ฝั่ง server เท่านั้น)
 *
 * - listElderly / getElderly / create / update / delete : ต้องล็อกอิน (RLS: authenticated)
 * - getElderlyPublic : เปิดให้บุคคลภายนอก อ่านได้ทีละคนผ่าน RPC (ต้องรู้ UUID)
 */

function toGender(v: string): Gender {
  return (GENDERS as string[]).includes(v) ? (v as Gender) : "อื่น ๆ";
}

function toBloodType(v: string): BloodType {
  return (BLOOD_TYPES as string[]).includes(v) ? (v as BloodType) : "ไม่ทราบ";
}

function fromRow(row: ElderlyRow): Elderly {
  return {
    id: row.id,
    code: row.code,
    fullName: row.full_name,
    age: row.age,
    gender: toGender(row.gender),
    photoUrl: row.photo_url ?? "",
    phone: row.phone,
    emergencyContactName: row.emergency_contact_name ?? "",
    emergencyContactPhone: row.emergency_contact_phone ?? "",
    address: row.address,
    bloodType: toBloodType(row.blood_type),
    healthConditions: row.health_conditions,
    allergies: row.allergies,
    medications: row.medications ?? "",
    notes: row.notes ?? "",
    updatedAt: row.updated_at,
  };
}

function toRow(input: ElderlyInput) {
  return {
    full_name: input.fullName.trim(),
    age: Number(input.age) || 0,
    gender: input.gender,
    photo_url: input.photoUrl.trim() || null,
    phone: input.phone.trim(),
    emergency_contact_name: input.emergencyContactName.trim() || null,
    emergency_contact_phone: input.emergencyContactPhone.trim() || null,
    address: input.address.trim(),
    blood_type: input.bloodType,
    health_conditions: input.healthConditions.trim(),
    allergies: input.allergies.trim() || "ไม่มี",
    medications: input.medications.trim() || null,
    notes: input.notes.trim() || null,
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

export const getElderly = cache(
  async (id: string): Promise<Elderly | null> => {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("elderly")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error) return null; // เช่น UUID ไม่ถูก format
    return data ? fromRow(data as ElderlyRow) : null;
  }
);

export async function createElderly(input: ElderlyInput): Promise<Elderly> {
  const supabase = await createClient();
  // ไม่ต้องส่ง id / code — ฐานข้อมูลสร้าง UUID + รหัสสั้นให้เอง
  const { data, error } = await supabase
    .from("elderly")
    .insert(toRow(input))
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return fromRow(data as ElderlyRow);
}

export async function updateElderly(
  id: string,
  input: ElderlyInput
): Promise<Elderly> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("elderly")
    .update(toRow(input))
    .eq("id", id)
    .select("*")
    .single();
  if (error) throw new Error(error.message);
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
    if (error || !Array.isArray(data) || data.length === 0) return null;
    return fromRow(data[0] as ElderlyRow);
  }
);
