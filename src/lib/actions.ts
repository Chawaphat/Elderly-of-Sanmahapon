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

export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
