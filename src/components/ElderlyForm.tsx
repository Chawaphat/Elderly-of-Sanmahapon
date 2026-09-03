"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { ElderlyInput, Gender, BloodType, HideableKey } from "@/lib/types";
import { GENDERS, BLOOD_TYPES, HIDEABLE_FIELDS } from "@/lib/types";
import { saveElderlyAction, deleteElderlyAction } from "@/lib/actions";
import { Button, ButtonLink, Field, TextInput, TextArea, Select } from "./ui";
import PhotoField from "./PhotoField";
import CustomFieldsEditor from "./CustomFieldsEditor";

interface ElderlyFormProps {
  mode: "create" | "edit";
  id?: string;
  initial: ElderlyInput;
}

function Card({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl bg-surface p-5 shadow-card ring-1 ring-line sm:p-6">
      <h2 className="text-lg font-semibold">{title}</h2>
      {hint && <p className="mt-1 text-sm text-ink-faint">{hint}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

export default function ElderlyForm({ mode, id, initial }: ElderlyFormProps) {
  const router = useRouter();
  const [form, setForm] = useState<ElderlyInput>(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [deleting, startDelete] = useTransition();

  function set<K extends keyof ElderlyInput>(key: K, value: ElderlyInput[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function toggleHidden(key: HideableKey, on: boolean) {
    setForm((f) => ({
      ...f,
      hiddenFields: on
        ? [...new Set([...f.hiddenFields, key])]
        : f.hiddenFields.filter((k) => k !== key),
    }));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await saveElderlyAction(mode, id ?? null, form);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      router.push(`/elderly/${res.id}`);
      router.refresh();
    });
  }

  function handleDelete() {
    if (!id) return;
    if (!confirm(`ลบข้อมูลของ ${form.fullName} ?`)) return;
    setError(null);
    startDelete(async () => {
      const res = await deleteElderlyAction(id);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      router.push("/admin");
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card title="ข้อมูลทั่วไป">
        <PhotoField
          name={form.fullName}
          value={form.photoUrl}
          onChange={(url) => set("photoUrl", url)}
        />

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Field label="ชื่อ - นามสกุล" htmlFor="fullName">
              <TextInput
                id="fullName"
                required
                value={form.fullName}
                onChange={(e) => set("fullName", e.target.value)}
              />
            </Field>
          </div>

          <Field label="อายุ (ปี)" htmlFor="age">
            <TextInput
              id="age"
              type="number"
              min={0}
              max={130}
              inputMode="numeric"
              required
              value={form.age || ""}
              onChange={(e) => set("age", Number(e.target.value))}
            />
          </Field>

          <Field label="เพศ" htmlFor="gender">
            <Select
              id="gender"
              value={form.gender}
              onChange={(e) => set("gender", e.target.value as Gender)}
            >
              {GENDERS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="เบอร์โทรศัพท์" htmlFor="phone">
            <TextInput
              id="phone"
              type="tel"
              inputMode="tel"
              required
              value={form.phone}
              onChange={(e) => set("phone", e.target.value)}
            />
          </Field>

          <Field label="กรุ๊ปเลือด" htmlFor="bloodType">
            <Select
              id="bloodType"
              value={form.bloodType}
              onChange={(e) => set("bloodType", e.target.value as BloodType)}
            >
              {BLOOD_TYPES.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </Select>
          </Field>

          <div className="sm:col-span-2">
            <Field label="ที่อยู่" htmlFor="address">
              <TextArea
                id="address"
                rows={2}
                required
                value={form.address}
                onChange={(e) => set("address", e.target.value)}
              />
            </Field>
          </div>
        </div>
      </Card>

      <Card title="ผู้ติดต่อฉุกเฉิน">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="ชื่อผู้ติดต่อ / ความสัมพันธ์" htmlFor="ecName">
            <TextInput
              id="ecName"
              value={form.emergencyContactName}
              onChange={(e) => set("emergencyContactName", e.target.value)}
            />
          </Field>
          <Field label="เบอร์ผู้ติดต่อ" htmlFor="ecPhone">
            <TextInput
              id="ecPhone"
              type="tel"
              inputMode="tel"
              value={form.emergencyContactPhone}
              onChange={(e) => set("emergencyContactPhone", e.target.value)}
            />
          </Field>
        </div>
      </Card>

      <Card title="ข้อมูลสุขภาพ">
        <div className="space-y-4">
          <Field
            label="ประวัติการแพ้ยา / อาหาร"
            htmlFor="allergies"
            hint='ถ้าไม่แพ้ ให้พิมพ์ว่า "ไม่มี" — ข้อมูลนี้แสดงต่อทุกคนเสมอ (เพื่อความปลอดภัย)'
          >
            <TextArea
              id="allergies"
              rows={2}
              required
              value={form.allergies}
              onChange={(e) => set("allergies", e.target.value)}
            />
          </Field>
          <Field label="โรคประจำตัว / ข้อมูลสุขภาพ" htmlFor="health">
            <TextArea
              id="health"
              rows={3}
              required
              value={form.healthConditions}
              onChange={(e) => set("healthConditions", e.target.value)}
            />
          </Field>
          <Field label="ยาที่ใช้ประจำ" htmlFor="meds">
            <TextArea
              id="meds"
              rows={2}
              value={form.medications}
              onChange={(e) => set("medications", e.target.value)}
            />
          </Field>
          <Field label="หมายเหตุ / ข้อควรระวัง" htmlFor="notes">
            <TextArea
              id="notes"
              rows={2}
              value={form.notes}
              onChange={(e) => set("notes", e.target.value)}
            />
          </Field>
        </div>
      </Card>

      <Card
        title="ข้อมูลเพิ่มเติม (กำหนดหัวข้อเอง)"
        hint="เลือกหมวดหมู่เดิมหรือสร้างใหม่ก็ได้ — ถ้าใช้หมวด ‘การติดต่อ’ หรือ ‘ข้อมูลสุขภาพ’ จะไปรวมกับ section เดิมในหน้าแสดงผล"
      >
        <CustomFieldsEditor
          fields={form.customFields}
          onChange={(customFields) => set("customFields", customFields)}
        />
      </Card>

      <Card
        title="การแสดงผลต่อบุคคลภายนอก"
        hint="ติ๊กเพื่อ ‘ซ่อน’ ข้อมูลนั้นจากคนที่สแกน QR (ผู้ดูแลยังเห็นครบ)"
      >
        <div className="grid gap-2 sm:grid-cols-2">
          {HIDEABLE_FIELDS.map((f) => (
            <label
              key={f.key}
              className="flex items-center gap-2.5 rounded-lg px-2 py-1.5"
            >
              <input
                type="checkbox"
                className="h-4 w-4"
                checked={form.hiddenFields.includes(f.key)}
                onChange={(e) => toggleHidden(f.key, e.target.checked)}
              />
              ซ่อน{f.label}
            </label>
          ))}
        </div>
      </Card>

      {error && (
        <p className="rounded-xl bg-danger-soft px-4 py-3 text-danger">{error}</p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending || deleting}>
          {pending
            ? "กำลังบันทึก…"
            : mode === "create"
              ? "บันทึกผู้สูงอายุ"
              : "บันทึกการแก้ไข"}
        </Button>
        <ButtonLink href="/admin" variant="secondary">
          ยกเลิก
        </ButtonLink>
        {mode === "edit" && (
          <Button
            type="button"
            variant="danger"
            className="ml-auto"
            onClick={handleDelete}
            disabled={pending || deleting}
          >
            {deleting ? "กำลังลบ…" : "ลบข้อมูล"}
          </Button>
        )}
      </div>
    </form>
  );
}
