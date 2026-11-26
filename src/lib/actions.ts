"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  createElderly,
  deleteElderly,
  updateElderly,
} from "@/lib/data";
import type { ElderlyInput } from "@/lib/types";
import { validateCoords } from "@/lib/geo";

export type ActionResult = { ok: true; id: string } | { ok: false; error: string };

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
}

export async function saveElderlyAction(
  mode: "create" | "edit",
  id: string | null,
  input: ElderlyInput
): Promise<ActionResult> {
  await requireUser();

  if (!input.fullName.trim()) {
    return { ok: false, error: "กรุณากรอกชื่อ - นามสกุล" };
  }
  if (!input.code.trim()) {
    return { ok: false, error: "กรุณากรอกรหัสประจำตัว" };
  }

  const coordError = validateCoords(input.latitude, input.longitude);
  if (coordError) return { ok: false, error: coordError };

  try {
    const saved =
      mode === "create" || !id
        ? await createElderly(input)
        : await updateElderly(id, input);

    revalidatePath("/admin");
    revalidatePath(`/elderly/${saved.id}`);
    return { ok: true, id: saved.id };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "บันทึกไม่สำเร็จ",
    };
  }
}

export async function deleteElderlyAction(id: string): Promise<ActionResult> {
  await requireUser();
  try {
    await deleteElderly(id);
    revalidatePath("/admin");
    revalidatePath(`/elderly/${id}`);
    return { ok: true, id };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "ลบไม่สำเร็จ",
    };
  }
}

/** ตรวจว่ารหัสประจำตัวซ้ำกับคนอื่นไหม (ยกเว้นคนที่กำลังแก้ไขอยู่) */
export async function checkCodeTakenAction(
  code: string,
  excludeId: string | null
): Promise<boolean> {
  await requireUser();
  const trimmed = code.trim();
  if (!trimmed) return false;
  const supabase = await createClient();
  let q = supabase.from("elderly").select("id").eq("code", trimmed);
  if (excludeId) q = q.neq("id", excludeId);
  const { data } = await q.limit(1);
  return Boolean(data && data.length > 0);
}

export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
