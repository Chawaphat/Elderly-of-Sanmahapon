"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useTransition,
} from "react";
import { useRouter } from "next/navigation";
import type { ElderlyInput, Gender, BloodType, BpRecord, HideableKey } from "@/lib/types";
import { GENDERS, BLOOD_TYPES } from "@/lib/types";
import type { AddressParts } from "@/lib/address";
import * as OPT from "@/lib/survey-options";
import {
  saveElderlyAction,
  deleteElderlyAction,
  checkCodeTakenAction,
} from "@/lib/actions";
import { Button, ButtonLink, Field, TextInput, TextArea, Select } from "./ui";
import PhotoField from "./PhotoField";
import ChoiceField from "./ChoiceField";
import MultiChoiceField from "./MultiChoiceField";
import CustomFieldsEditor from "./CustomFieldsEditor";
import AddressFields from "./AddressFields";
import BirthDateField from "./BirthDateField";
import HouseholdMap from "./HouseholdMap";
import { validateCoords } from "@/lib/geo";

interface ElderlyFormProps {
  mode: "create" | "edit";
  id?: string;
  initial: ElderlyInput;
}

/* ---------- ปุ่มติ๊กซ่อนข้อมูล (แสดงข้างหัวข้อแต่ละข้อ) ---------- */

const HideCtx = createContext<{
  hidden: HideableKey[];
  toggle: (key: HideableKey, on: boolean) => void;
} | null>(null);

function HideToggle({ k }: { k: HideableKey }) {
  const ctx = useContext(HideCtx);
  if (!ctx) return null;
  const on = ctx.hidden.includes(k);
  return (
    <label
      className={
        "flex cursor-pointer items-center gap-1.5 whitespace-nowrap text-[0.82rem] font-normal " +
        (on ? "text-danger" : "text-ink-faint")
      }
      title="ซ่อนข้อนี้จากบุคคลภายนอกที่สแกน QR"
    >
      <input
        type="checkbox"
        className="h-3.5 w-3.5"
        checked={on}
        onChange={(e) => ctx.toggle(k, e.target.checked)}
      />
      {on ? "ซ่อนจากภายนอก" : "ซ่อน"}
    </label>
  );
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

/** หัวข้อย่อย (span) พร้อมปุ่มติ๊กซ่อน */
function SubHeading({ label, k }: { label: string; k?: HideableKey }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="font-medium">{label}</span>
      {k && <HideToggle k={k} />}
    </div>
  );
}

const HOUSE_RISK_OPTION = OPT.HOUSE_CONDITION_OPTIONS[2];

/** คำนวณอายุจากวันเกิด (ค.ศ. "YYYY-MM-DD") */
function ageFromBirthDate(iso: string): number | null {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const now = new Date();
  let age = now.getFullYear() - y;
  if ((now.getMonth() + 1) * 100 + now.getDate() < mo * 100 + d) age--;
  return age >= 0 && age <= 130 ? age : null;
}

/** วันที่ปัจจุบัน (เวลาเครื่องผู้ใช้) แบบ "YYYY-MM-DD" ค.ศ. */
function todayISO(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** พิกัด: เก็บเฉพาะตัวเลข จุดทศนิยม และเครื่องหมายลบนำหน้า */
function coordText(v: string): string {
  const cleaned = v.replace(/[^\d.-]/g, "");
  const neg = cleaned.startsWith("-");
  const body = cleaned.replace(/-/g, "").replace(/^(\d*\.\d*).*$/, "$1");
  return (neg ? "-" : "") + body;
}

/** เก็บเฉพาะตัวเลข (และจุดทศนิยมถ้า decimal) */
function numericOnly(v: string, decimal = false): string {
  return decimal
    ? v.replace(/[^\d.]/g, "").replace(/^(\d*\.\d*).*$/, "$1")
    : v.replace(/\D/g, "");
}

const EMPTY_BP: BpRecord = { date: "", sys: "", dia: "", pulse: "" };

type CodeStatus = "idle" | "checking" | "ok" | "taken";

export default function ElderlyForm({ mode, id, initial }: ElderlyFormProps) {
  const router = useRouter();
  const [form, setForm] = useState<ElderlyInput>(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [deleting, startDelete] = useTransition();
  const [codeStatus, setCodeStatus] = useState<CodeStatus>("idle");

  // เปิดฟอร์มทุกครั้งให้มีแถวบันทึกความดันของ "วันนี้" รอไว้ (แถวว่างจะไม่ถูกบันทึก)
  useEffect(() => {
    const today = todayISO();
    setForm((f) =>
      f.bpRecords.some((r) => r.date === today)
        ? f
        : { ...f, bpRecords: [{ ...EMPTY_BP, date: today }, ...f.bpRecords] }
    );
  }, []);

  function updateBp(i: number, patch: Partial<BpRecord>) {
    setForm((f) => ({
      ...f,
      bpRecords: f.bpRecords.map((r, j) => (j === i ? { ...r, ...patch } : r)),
    }));
  }

  function addBp() {
    setForm((f) => ({
      ...f,
      bpRecords: [{ ...EMPTY_BP, date: todayISO() }, ...f.bpRecords],
    }));
  }

  function removeBp(i: number) {
    setForm((f) => ({ ...f, bpRecords: f.bpRecords.filter((_, j) => j !== i) }));
  }

  function set<K extends keyof ElderlyInput>(key: K, value: ElderlyInput[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  // ตรวจรหัสประจำตัวซ้ำแบบสด (หน่วง 400ms)
  useEffect(() => {
    const code = form.code.trim();
    if (!code) {
      setCodeStatus("idle");
      return;
    }
    setCodeStatus("checking");
    const t = setTimeout(async () => {
      try {
        const taken = await checkCodeTakenAction(code, id ?? null);
        setCodeStatus(taken ? "taken" : "ok");
      } catch {
        setCodeStatus("idle");
      }
    }, 400);
    return () => clearTimeout(t);
  }, [form.code, id]);

  function toggleHidden(key: HideableKey, on: boolean) {
    setForm((f) => ({
      ...f,
      hiddenFields: on
        ? [...new Set([...f.hiddenFields, key])]
        : f.hiddenFields.filter((k) => k !== key),
    }));
  }

  const coordError = validateCoords(form.latitude, form.longitude);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (coordError) {
      setError(coordError);
      return;
    }
    if (!form.code.trim()) {
      setError("กรุณากรอกรหัสประจำตัว");
      return;
    }
    if (codeStatus === "taken") {
      setError("รหัสประจำตัวนี้มีคนใช้แล้ว กรุณาเปลี่ยน");
      return;
    }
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
    <HideCtx.Provider value={{ hidden: form.hiddenFields, toggle: toggleHidden }}>
      <form onSubmit={handleSubmit} className="space-y-6">
        <p className="rounded-xl bg-brand-soft px-4 py-3 text-[0.95rem] text-brand-dark">
          💡 ติ๊ก <b>“ซ่อน”</b> ข้างหัวข้อใดก็ได้ เพื่อไม่ให้บุคคลภายนอกที่สแกน QR
          เห็นข้อมูลข้อนั้น — ชื่อ / อายุ / เพศ / กรุ๊ปเลือด / ประวัติแพ้ยา แสดงเสมอ
        </p>

        <Card title="รูปโปรไฟล์">
          <PhotoField
            name={form.fullName}
            value={form.photoUrl}
            onChange={(url) => set("photoUrl", url)}
          />
        </Card>

        <Card title="รหัสประจำตัว">
          <Field
            label="รหัสประจำตัว *"
            htmlFor="code"
            hint="ต้องกรอก · ห้ามซ้ำกับคนอื่น (ระบบเติมเลขถัดไปให้แล้ว แก้ได้)"
          >
            <TextInput
              id="code"
              required
              className="max-w-[12rem]"
              value={form.code}
              onChange={(e) => set("code", e.target.value)}
              aria-invalid={codeStatus === "taken"}
            />
            <p className="mt-1 text-sm">
              {codeStatus === "checking" && (
                <span className="text-ink-faint">กำลังตรวจสอบ…</span>
              )}
              {codeStatus === "ok" && (
                <span className="text-ok">✓ ใช้รหัสนี้ได้</span>
              )}
              {codeStatus === "taken" && (
                <span className="font-medium text-danger">
                  ✗ รหัสนี้มีคนใช้แล้ว กรุณาเปลี่ยน
                </span>
              )}
            </p>
          </Field>
        </Card>

        {/* ส่วนที่ 1 -------------------------------------------------- */}
        <Card title="ส่วนที่ 1 · ข้อมูลทั่วไปของผู้สูงอายุ">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-4 sm:col-span-2 sm:grid-cols-[11rem_1fr]">
              <Field label="คำนำหน้า" htmlFor="titlePrefix">
                <ChoiceField
                  id="titlePrefix"
                  value={form.titlePrefix}
                  options={OPT.PREFIX_OPTIONS}
                  onChange={(v) => set("titlePrefix", v)}
                />
              </Field>
              <Field label="1. ชื่อ - นามสกุล" htmlFor="fullName">
                <TextInput
                  id="fullName"
                  required
                  placeholder="ชื่อ - นามสกุล"
                  value={form.fullName}
                  onChange={(e) => set("fullName", e.target.value)}
                />
              </Field>
            </div>

            <Field
              label="2. วัน/เดือน/ปีเกิด"
              htmlFor="birthDate"
              action={<HideToggle k="birth_date" />}
            >
              <BirthDateField
                value={form.birthDate}
                onChange={(v) => {
                  setForm((f) => {
                    const a = ageFromBirthDate(v);
                    return { ...f, birthDate: v, age: a ?? f.age };
                  });
                }}
              />
            </Field>

            <Field label="3. อายุ (ปี)" htmlFor="age" hint="เติมอัตโนมัติจากวันเกิด แก้ไขเองได้">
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

            <Field label="4. เพศ" htmlFor="gender">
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

            <Field
              label="5. สถานภาพ"
              htmlFor="maritalStatus"
              action={<HideToggle k="marital_status" />}
            >
              <ChoiceField
                id="maritalStatus"
                value={form.maritalStatus}
                options={OPT.MARITAL_STATUS_OPTIONS}
                onChange={(v) => set("maritalStatus", v)}
              />
            </Field>

            <Field
              label="6. โทรศัพท์"
              htmlFor="phone"
              action={<HideToggle k="phone" />}
            >
              <TextInput
                id="phone"
                type="tel"
                inputMode="tel"
                required
                value={form.phone}
                onChange={(e) => set("phone", e.target.value)}
              />
            </Field>
          </div>

          <div className="mt-5 border-t border-line pt-5">
            <SubHeading label="7. ที่อยู่ตามทะเบียนบ้าน" k="registered_address" />
            <div className="mt-3">
              <AddressFields
                idPrefix="registered"
                value={form.registeredAddress}
                onChange={(v: AddressParts) => set("registeredAddress", v)}
              />
            </div>
          </div>

          <div className="mt-5 border-t border-line pt-5">
            <label className="flex items-center gap-2.5 text-[0.98rem]">
              <input
                type="checkbox"
                className="h-4 w-4"
                checked={form.currentAddressSameAsRegistered}
                onChange={(e) =>
                  set("currentAddressSameAsRegistered", e.target.checked)
                }
              />
              ที่อยู่ปัจจุบันตรงกับที่อยู่ตามทะเบียนบ้าน
            </label>

            {!form.currentAddressSameAsRegistered && (
              <div className="mt-3">
                <SubHeading label="8. ที่อยู่ปัจจุบัน" k="current_address" />
                <div className="mt-3">
                  <AddressFields
                    idPrefix="current"
                    value={form.currentAddress}
                    onChange={(v: AddressParts) => set("currentAddress", v)}
                  />
                </div>
              </div>
            )}
          </div>

          <div className="mt-5 border-t border-line pt-5">
            <SubHeading
              label="9. บุคคลที่ติดต่อได้กรณีฉุกเฉิน"
              k="emergency_contact"
            />
            <div className="mt-3 grid gap-4 sm:grid-cols-3">
              <Field label="ชื่อ - นามสกุล" htmlFor="ecName">
                <TextInput
                  id="ecName"
                  value={form.emergencyContactName}
                  onChange={(e) => set("emergencyContactName", e.target.value)}
                />
              </Field>
              <Field label="เกี่ยวข้องเป็น" htmlFor="ecRelation">
                <TextInput
                  id="ecRelation"
                  value={form.emergencyContactRelation}
                  onChange={(e) =>
                    set("emergencyContactRelation", e.target.value)
                  }
                />
              </Field>
              <Field label="โทรศัพท์" htmlFor="ecPhone">
                <TextInput
                  id="ecPhone"
                  type="tel"
                  inputMode="tel"
                  value={form.emergencyContactPhone}
                  onChange={(e) => set("emergencyContactPhone", e.target.value)}
                />
              </Field>
            </div>
          </div>

          <div className="mt-5 border-t border-line pt-5">
            <SubHeading label="10. ผู้ดูแลหลักเมื่อเจ็บป่วย" k="caregiver" />
            <label className="mt-3 flex items-center gap-2.5 text-[0.98rem]">
              <input
                type="checkbox"
                className="h-4 w-4"
                checked={form.caregiverSameAsEmergencyContact}
                onChange={(e) =>
                  set("caregiverSameAsEmergencyContact", e.target.checked)
                }
              />
              เป็นคนเดียวกับผู้ติดต่อฉุกเฉิน (ข้อ 9)
            </label>
            {!form.caregiverSameAsEmergencyContact && (
              <div className="mt-3 grid gap-4 sm:grid-cols-3">
                <Field label="ชื่อ - นามสกุล" htmlFor="cgName">
                  <TextInput
                    id="cgName"
                    value={form.caregiverName}
                    onChange={(e) => set("caregiverName", e.target.value)}
                  />
                </Field>
                <Field label="เกี่ยวข้องเป็น" htmlFor="cgRelation">
                  <TextInput
                    id="cgRelation"
                    value={form.caregiverRelation}
                    onChange={(e) => set("caregiverRelation", e.target.value)}
                  />
                </Field>
                <Field label="โทรศัพท์" htmlFor="cgPhone">
                  <TextInput
                    id="cgPhone"
                    type="tel"
                    inputMode="tel"
                    value={form.caregiverPhone}
                    onChange={(e) => set("caregiverPhone", e.target.value)}
                  />
                </Field>
              </div>
            )}
          </div>

          <div className="mt-5 grid gap-4 border-t border-line pt-5 sm:grid-cols-2">
            <Field
              label="11. ความพิการ"
              htmlFor="disabilityStatus"
              action={<HideToggle k="disability" />}
            >
              <ChoiceField
                id="disabilityStatus"
                value={form.disabilityStatus}
                options={OPT.DISABILITY_STATUS_OPTIONS}
                onChange={(v) => set("disabilityStatus", v)}
              />
            </Field>
            {form.disabilityStatus === "มี" && (
              <Field label="ประเภทความพิการ" htmlFor="disabilityType">
                <ChoiceField
                  id="disabilityType"
                  value={form.disabilityType}
                  options={OPT.DISABILITY_TYPE_OPTIONS}
                  onChange={(v) => set("disabilityType", v)}
                />
              </Field>
            )}

            <Field
              label="12. มีบัตรคนพิการ"
              htmlFor="hasDisabilityCard"
              action={<HideToggle k="disability_card" />}
            >
              <ChoiceField
                id="hasDisabilityCard"
                value={form.hasDisabilityCard}
                options={OPT.DISABILITY_STATUS_OPTIONS}
                onChange={(v) => set("hasDisabilityCard", v)}
              />
            </Field>
            {form.hasDisabilityCard === "มี" && (
              <Field label="ระบุประเภทความพิการ (บัตร)" htmlFor="disabilityCardType">
                <TextInput
                  id="disabilityCardType"
                  value={form.disabilityCardType}
                  onChange={(e) => set("disabilityCardType", e.target.value)}
                />
              </Field>
            )}
          </div>
        </Card>

        {/* ส่วนที่ 2 -------------------------------------------------- */}
        <Card title="ส่วนที่ 2 · ข้อมูลด้านสุขภาพ">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Field
                label="13. บันทึกความดัน"
                htmlFor="bpSys"
                action={<HideToggle k="bp_record" />}
              >
                <div className="space-y-3">
                  {form.bpRecords.map((r, i) => (
                    <div
                      key={i}
                      className="space-y-3 rounded-xl bg-brand-soft/40 p-3 ring-1 ring-line"
                    >
                      <div className="flex items-end gap-2">
                        <div className="min-w-0 max-w-md flex-1">
                          <span className="mb-1 block text-sm text-ink-faint">
                            วันที่วัด
                          </span>
                          <BirthDateField
                            noun="ที่วัดความดัน"
                            value={r.date}
                            onChange={(v) => updateBp(i, { date: v })}
                          />
                        </div>
                        <Button
                          type="button"
                          variant="secondary"
                          onClick={() => removeBp(i)}
                          aria-label="ลบบันทึกความดันนี้"
                        >
                          ลบ
                        </Button>
                      </div>
                      <div className="grid max-w-md grid-cols-3 gap-2">
                        {(
                          [
                            ["sys", "SYS (บน)"],
                            ["dia", "DIA (ล่าง)"],
                            ["pulse", "PUL (ชีพจร)"],
                          ] as const
                        ).map(([k, lbl]) => (
                          <label key={k} className="block">
                            <span className="mb-1 block text-sm text-ink-faint">
                              {lbl}
                            </span>
                            <TextInput
                              id={i === 0 && k === "sys" ? "bpSys" : undefined}
                              inputMode="numeric"
                              maxLength={3}
                              placeholder="0"
                              value={r[k]}
                              onChange={(e) =>
                                updateBp(i, { [k]: numericOnly(e.target.value) })
                              }
                            />
                          </label>
                        ))}
                      </div>
                      <label
                        className={
                          "flex cursor-pointer items-center gap-1.5 text-[0.95rem] " +
                          (r.hidden ? "text-danger" : "text-ink-faint")
                        }
                      >
                        <input
                          type="checkbox"
                          className="h-4 w-4"
                          checked={!!r.hidden}
                          onChange={(e) => updateBp(i, { hidden: e.target.checked })}
                        />
                        ซ่อนรอบนี้จากบุคคลภายนอก
                      </label>
                    </div>
                  ))}
                  <Button type="button" variant="secondary" onClick={addBp}>
                    + เพิ่มบันทึกความดัน (วันอื่น)
                  </Button>
                </div>
              </Field>
            </div>

            <Field
              label="14. น้ำหนัก (กก.)"
              htmlFor="weight"
              action={<HideToggle k="weight" />}
            >
              <TextInput
                id="weight"
                inputMode="decimal"
                maxLength={5}
                className="max-w-[12rem]"
                value={form.weight}
                onChange={(e) => set("weight", numericOnly(e.target.value, true))}
              />
            </Field>

            <Field label="15. หมู่เลือด" htmlFor="bloodType">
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
          </div>

          <div className="mt-4">
            <Field
              label="16. โรคประจำตัว (เลือกได้มากกว่า 1 ข้อ)"
              htmlFor="chronicDiseases"
              action={<HideToggle k="chronic_diseases" />}
            >
              <MultiChoiceField
                value={form.chronicDiseases}
                options={OPT.CHRONIC_DISEASE_OPTIONS}
                exclusiveOption={OPT.NO_CHRONIC_DISEASE_OPTION}
                onChange={(v) => set("chronicDiseases", v)}
              />
            </Field>
          </div>

          <div className="mt-4 rounded-xl bg-danger-soft/40 p-4 ring-1 ring-danger/15">
            <p className="font-medium">17. ประวัติการแพ้ยา / อาหาร</p>
            <p className="mt-0.5 text-sm text-ink-faint">
              ไม่แพ้ให้เว้นว่าง · ข้อมูลนี้แสดงต่อทุกคนเสมอ เพื่อความปลอดภัย
            </p>
            <div className="mt-3 space-y-3">
              <Field label="แพ้ยา" htmlFor="drugAllergy">
                <TextArea
                  id="drugAllergy"
                  rows={2}
                  placeholder="เช่น เพนนิซิลลิน (Penicillin), ซัลฟา (Sulfa)"
                  value={form.drugAllergy}
                  onChange={(e) => set("drugAllergy", e.target.value)}
                />
              </Field>
              <Field label="แพ้อาหาร" htmlFor="foodAllergy">
                <TextArea
                  id="foodAllergy"
                  rows={2}
                  placeholder="เช่น อาหารทะเล (กุ้ง, ปู), ถั่ว, นมวัว"
                  value={form.foodAllergy}
                  onChange={(e) => set("foodAllergy", e.target.value)}
                />
              </Field>
              <Field
                label="แพ้อื่น ๆ / รายละเอียดเพิ่มเติม"
                htmlFor="allergies"
                hint="เช่น ฝุ่น ละอองเกสร ขนสัตว์ สารเคมี ยางลาเท็กซ์"
              >
                <TextArea
                  id="allergies"
                  rows={2}
                  value={form.allergies}
                  onChange={(e) => set("allergies", e.target.value)}
                />
              </Field>
            </div>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field
              label="18. การมองเห็น"
              htmlFor="visionStatus"
              action={<HideToggle k="vision_status" />}
            >
              <ChoiceField
                id="visionStatus"
                value={form.visionStatus}
                options={OPT.VISION_OPTIONS}
                onChange={(v) => set("visionStatus", v)}
              />
            </Field>
            <Field
              label="19. การได้ยิน"
              htmlFor="hearingStatus"
              action={<HideToggle k="hearing_status" />}
            >
              <ChoiceField
                id="hearingStatus"
                value={form.hearingStatus}
                options={OPT.HEARING_OPTIONS}
                onChange={(v) => set("hearingStatus", v)}
              />
            </Field>
            <Field
              label="20. การเคลื่อนไหว"
              htmlFor="mobilityStatus"
              action={<HideToggle k="mobility_status" />}
            >
              <ChoiceField
                id="mobilityStatus"
                value={form.mobilityStatus}
                options={OPT.MOBILITY_OPTIONS}
                onChange={(v) => set("mobilityStatus", v)}
              />
            </Field>
            <Field
              label="21. กลุ่มสถานะสุขภาพ"
              htmlFor="healthGroup"
              action={<HideToggle k="health_group" />}
            >
              <ChoiceField
                id="healthGroup"
                value={form.healthGroup}
                options={OPT.HEALTH_GROUP_OPTIONS}
                onChange={(v) => set("healthGroup", v)}
              />
            </Field>
            <Field
              label="22. สิทธิการรักษาพยาบาล"
              htmlFor="healthcareRights"
              action={<HideToggle k="healthcare_rights" />}
            >
              <ChoiceField
                id="healthcareRights"
                value={form.healthcareRights}
                options={OPT.HEALTHCARE_RIGHTS_OPTIONS}
                onChange={(v) => set("healthcareRights", v)}
              />
            </Field>
            <Field
              label="23. โรงพยาบาล / หน่วยบริการประจำ"
              htmlFor="primaryHospital"
              action={<HideToggle k="primary_hospital" />}
            >
              <TextInput
                id="primaryHospital"
                value={form.primaryHospital}
                onChange={(e) => set("primaryHospital", e.target.value)}
              />
            </Field>
          </div>

          <div className="mt-4 space-y-4 border-t border-line pt-4">
            <Field
              label="โรคประจำตัว / ข้อมูลสุขภาพ (อธิบายเพิ่มเติม)"
              htmlFor="health"
              action={<HideToggle k="health_conditions" />}
            >
              <TextArea
                id="health"
                rows={2}
                value={form.healthConditions}
                onChange={(e) => set("healthConditions", e.target.value)}
              />
            </Field>
            <Field
              label="ยาที่ใช้ประจำ"
              htmlFor="meds"
              action={<HideToggle k="medications" />}
            >
              <TextArea
                id="meds"
                rows={2}
                value={form.medications}
                onChange={(e) => set("medications", e.target.value)}
              />
            </Field>
            <Field
              label="หมายเหตุ / ข้อควรระวัง"
              htmlFor="notes"
              action={<HideToggle k="notes" />}
            >
              <TextArea
                id="notes"
                rows={2}
                value={form.notes}
                onChange={(e) => set("notes", e.target.value)}
              />
            </Field>
          </div>
        </Card>

        {/* ส่วนที่ 3 -------------------------------------------------- */}
        <Card title="ส่วนที่ 3 · ข้อมูลด้านเศรษฐกิจและรายได้">
          <div className="space-y-4">
            <Field
              label="24. อาชีพปัจจุบัน"
              htmlFor="occupation"
              action={<HideToggle k="occupation" />}
            >
              <ChoiceField
                id="occupation"
                value={form.occupation}
                options={OPT.OCCUPATION_OPTIONS}
                onChange={(v) => set("occupation", v)}
              />
            </Field>
            <Field
              label="25. แหล่งที่มาของรายได้หลัก (เลือกได้มากกว่า 1 ข้อ)"
              htmlFor="incomeSource"
              action={<HideToggle k="income_source" />}
            >
              <MultiChoiceField
                value={form.incomeSource}
                options={OPT.INCOME_SOURCE_OPTIONS}
                onChange={(v) => set("incomeSource", v)}
              />
            </Field>
            <Field
              label="26. ความต้องการส่งเสริมด้านอาชีพ / เพิ่มรายได้"
              htmlFor="careerSupportNeed"
              action={<HideToggle k="career_support_need" />}
            >
              <ChoiceField
                id="careerSupportNeed"
                value={form.careerSupportNeed}
                options={OPT.CAREER_SUPPORT_OPTIONS}
                onChange={(v) => set("careerSupportNeed", v)}
              />
            </Field>
          </div>
        </Card>

        {/* ส่วนที่ 4 -------------------------------------------------- */}
        <Card title="ส่วนที่ 4 · ข้อมูลด้านสังคมและการมีส่วนร่วม">
          <div className="space-y-4">
            <Field
              label="27. การเข้าร่วมกิจกรรมทางสังคม"
              htmlFor="socialParticipation"
              action={<HideToggle k="social_participation" />}
            >
              <ChoiceField
                id="socialParticipation"
                value={form.socialParticipation}
                options={OPT.SOCIAL_PARTICIPATION_OPTIONS}
                onChange={(v) => set("socialParticipation", v)}
              />
            </Field>
            <Field
              label="28. กิจกรรมที่เข้าร่วม (เลือกได้มากกว่า 1 ข้อ)"
              htmlFor="activities"
              action={<HideToggle k="activities" />}
            >
              <MultiChoiceField
                value={form.activities}
                options={OPT.ACTIVITY_OPTIONS}
                onChange={(v) => set("activities", v)}
              />
            </Field>
            <Field
              label="29. เป็นสมาชิกกลุ่ม/องค์กร (เลือกได้มากกว่า 1 ข้อ)"
              htmlFor="groupMemberships"
              action={<HideToggle k="group_memberships" />}
            >
              <MultiChoiceField
                value={form.groupMemberships}
                options={OPT.GROUP_MEMBERSHIP_OPTIONS}
                onChange={(v) => set("groupMemberships", v)}
              />
            </Field>
            <Field
              label="30. ทักษะ / ความสามารถ / ความเชี่ยวชาญพิเศษ (เลือกได้มากกว่า 1 ข้อ)"
              htmlFor="skills"
              action={<HideToggle k="skills" />}
            >
              <MultiChoiceField
                value={form.skills}
                options={OPT.SKILLS_OPTIONS}
                onChange={(v) => set("skills", v)}
              />
            </Field>
          </div>
        </Card>

        {/* ส่วนที่ 5 -------------------------------------------------- */}
        <Card title="ส่วนที่ 5 · ข้อมูลด้านที่อยู่อาศัยและความปลอดภัย">
          <div className="mb-4 space-y-3">
            <SubHeading label="ตำแหน่งที่ตั้งบ้าน (แผนที่)" k="house_location" />
            <div className="grid max-w-md grid-cols-2 gap-2">
              <Field label="ละติจูด (Latitude)" htmlFor="latitude">
                <TextInput
                  id="latitude"
                  inputMode="decimal"
                  placeholder="เช่น 18.7883"
                  value={form.latitude}
                  onChange={(e) => set("latitude", coordText(e.target.value))}
                  aria-invalid={Boolean(coordError)}
                />
              </Field>
              <Field label="ลองจิจูด (Longitude)" htmlFor="longitude">
                <TextInput
                  id="longitude"
                  inputMode="decimal"
                  placeholder="เช่น 98.9853"
                  value={form.longitude}
                  onChange={(e) => set("longitude", coordText(e.target.value))}
                  aria-invalid={Boolean(coordError)}
                />
              </Field>
            </div>
            {coordError && (
              <p className="text-sm font-medium text-danger">{coordError}</p>
            )}
            <HouseholdMap latitude={form.latitude} longitude={form.longitude} />
            <p className="text-sm text-ink-faint">
              คัดลอกพิกัดจาก Google Maps (กดค้างที่ตำแหน่งบ้าน) มาวางที่ช่องด้านบน — แผนที่จะแสดงตัวอย่างทันที
            </p>
          </div>

          <div className="space-y-4">
            <Field
              label="31. ผู้สูงอายุพักอาศัยอยู่กับ"
              htmlFor="livingWith"
              action={<HideToggle k="living_with" />}
            >
              <ChoiceField
                id="livingWith"
                value={form.livingWith}
                options={OPT.LIVING_WITH_OPTIONS}
                onChange={(v) => set("livingWith", v)}
              />
            </Field>
            <Field
              label="32. ลักษณะที่อยู่อาศัย"
              htmlFor="housingType"
              action={<HideToggle k="housing_type" />}
            >
              <ChoiceField
                id="housingType"
                value={form.housingType}
                options={OPT.HOUSING_TYPE_OPTIONS}
                onChange={(v) => set("housingType", v)}
              />
            </Field>
            <Field
              label="33. สภาพบ้าน"
              htmlFor="houseCondition"
              action={<HideToggle k="house_condition" />}
            >
              <ChoiceField
                id="houseCondition"
                value={form.houseCondition}
                options={OPT.HOUSE_CONDITION_OPTIONS}
                onChange={(v) => set("houseCondition", v)}
              />
            </Field>
            {form.houseCondition === HOUSE_RISK_OPTION && (
              <Field label="ระบุจุดเสี่ยงที่ต้องได้รับการปรับปรุง" htmlFor="houseRiskDetail">
                <TextArea
                  id="houseRiskDetail"
                  rows={2}
                  value={form.houseRiskDetail}
                  onChange={(e) => set("houseRiskDetail", e.target.value)}
                />
              </Field>
            )}
            <Field
              label="34. ความปลอดภัย สภาพแวดล้อม และสิ่งอำนวยความสะดวก (เลือกได้มากกว่า 1 ข้อ)"
              htmlFor="safetyFeatures"
              action={<HideToggle k="safety_features" />}
            >
              <MultiChoiceField
                value={form.safetyFeatures}
                options={OPT.SAFETY_FEATURE_OPTIONS}
                onChange={(v) => set("safetyFeatures", v)}
              />
            </Field>
            <Field
              label="35. ประวัติการเกิดอุบัติเหตุในบ้าน (ในรอบ 1 ปีที่ผ่านมา)"
              htmlFor="accidentHistory"
              action={<HideToggle k="accident_history" />}
            >
              <ChoiceField
                id="accidentHistory"
                value={form.accidentHistory}
                options={OPT.ACCIDENT_HISTORY_OPTIONS}
                onChange={(v) => set("accidentHistory", v)}
              />
            </Field>
          </div>
        </Card>

        <Card
          title="ข้อมูลเพิ่มเติม (กำหนดหัวข้อเอง)"
          hint="เลือกหมวดหมู่เดิมหรือสร้างใหม่ก็ได้ — ถ้าใช้หมวด ‘การติดต่อ’ หรือ ‘ข้อมูลสุขภาพ’ จะไปรวมกับ section เดิมในหน้าแสดงผล · แต่ละหัวข้อมีปุ่มติ๊กซ่อนของตัวเอง"
        >
          <CustomFieldsEditor
            fields={form.customFields}
            onChange={(customFields) => set("customFields", customFields)}
          />
        </Card>

        {error && (
          <p className="rounded-xl bg-danger-soft px-4 py-3 text-danger">{error}</p>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="submit"
            disabled={pending || deleting || codeStatus === "taken"}
          >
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
    </HideCtx.Provider>
  );
}
