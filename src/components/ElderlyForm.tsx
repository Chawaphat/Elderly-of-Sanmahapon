"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { ElderlyInput, Gender, BloodType, HideableKey } from "@/lib/types";
import { GENDERS, BLOOD_TYPES, HIDEABLE_FIELDS } from "@/lib/types";
import type { AddressParts } from "@/lib/address";
import * as OPT from "@/lib/survey-options";
import { saveElderlyAction, deleteElderlyAction } from "@/lib/actions";
import { Button, ButtonLink, Field, TextInput, TextArea, Select } from "./ui";
import PhotoField from "./PhotoField";
import ChoiceField from "./ChoiceField";
import MultiChoiceField from "./MultiChoiceField";
import CustomFieldsEditor from "./CustomFieldsEditor";
import AddressFields from "./AddressFields";
import BirthDateField from "./BirthDateField";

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

const HOUSE_RISK_OPTION = OPT.HOUSE_CONDITION_OPTIONS[2];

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
      <Card title="รูปโปรไฟล์">
        <PhotoField
          name={form.fullName}
          value={form.photoUrl}
          onChange={(url) => set("photoUrl", url)}
        />
      </Card>

      {/* ส่วนที่ 1 ------------------------------------------------------ */}
      <Card title="ส่วนที่ 1 · ข้อมูลทั่วไปของผู้สูงอายุ">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Field label="1. ชื่อ - นามสกุล" htmlFor="fullName">
              <div className="flex gap-2">
                <div className="w-36 shrink-0">
                  <ChoiceField
                    value={form.titlePrefix}
                    options={OPT.PREFIX_OPTIONS}
                    onChange={(v) => set("titlePrefix", v)}
                  />
                </div>
                <TextInput
                  id="fullName"
                  required
                  className="flex-1"
                  placeholder="ชื่อ - นามสกุล"
                  value={form.fullName}
                  onChange={(e) => set("fullName", e.target.value)}
                />
              </div>
            </Field>
          </div>

          <Field label="2. อายุ (ปี)" htmlFor="age">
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

          <Field label="3. วัน/เดือน/ปีเกิด" htmlFor="birthDate">
            <BirthDateField value={form.birthDate} onChange={(v) => set("birthDate", v)} />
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

          <Field label="5. สถานภาพ" htmlFor="maritalStatus">
            <ChoiceField
              id="maritalStatus"
              value={form.maritalStatus}
              options={OPT.MARITAL_STATUS_OPTIONS}
              onChange={(v) => set("maritalStatus", v)}
            />
          </Field>

          <Field label="8. โทรศัพท์" htmlFor="phone">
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
          <span className="font-medium">6. ที่อยู่ตามทะเบียนบ้าน</span>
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
              onChange={(e) => set("currentAddressSameAsRegistered", e.target.checked)}
            />
            ที่อยู่ปัจจุบันตรงกับที่อยู่ตามทะเบียนบ้าน
          </label>

          {!form.currentAddressSameAsRegistered && (
            <div className="mt-3">
              <span className="font-medium">7. ที่อยู่ปัจจุบัน</span>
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

        <div className="mt-5 grid gap-4 border-t border-line pt-5 sm:grid-cols-3">
          <div className="sm:col-span-3">
            <span className="font-medium">9. บุคคลที่ติดต่อได้กรณีฉุกเฉิน</span>
          </div>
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
              onChange={(e) => set("emergencyContactRelation", e.target.value)}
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

        <div className="mt-5 grid gap-4 border-t border-line pt-5 sm:grid-cols-3">
          <div className="sm:col-span-3">
            <span className="font-medium">10. ผู้ดูแลหลักเมื่อเจ็บป่วย</span>
          </div>
          <div className="sm:col-span-3">
            <label className="flex items-center gap-2.5 text-[0.98rem]">
              <input
                type="checkbox"
                className="h-4 w-4"
                checked={form.caregiverSameAsEmergencyContact}
                onChange={(e) => set("caregiverSameAsEmergencyContact", e.target.checked)}
              />
              เป็นคนเดียวกับผู้ติดต่อฉุกเฉิน (ข้อ 9)
            </label>
          </div>
          {!form.caregiverSameAsEmergencyContact && (
            <>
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
            </>
          )}
        </div>

        <div className="mt-5 grid gap-4 border-t border-line pt-5 sm:grid-cols-2">
          <Field label="11. ความพิการ" htmlFor="disabilityStatus">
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

          <Field label="12. มีบัตรคนพิการ" htmlFor="hasDisabilityCard">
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

      {/* ส่วนที่ 2 ------------------------------------------------------ */}
      <Card title="ส่วนที่ 2 · ข้อมูลด้านสุขภาพ">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="13. หมู่เลือด" htmlFor="bloodType">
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
          <Field label="14. โรคประจำตัว (เลือกได้มากกว่า 1 ข้อ)" htmlFor="chronicDiseases">
            <MultiChoiceField
              value={form.chronicDiseases}
              options={OPT.CHRONIC_DISEASE_OPTIONS}
              onChange={(v) => set("chronicDiseases", v)}
            />
          </Field>
        </div>

        <div className="mt-4">
          <Field
            label="15. ประวัติการแพ้ยา / อาหาร"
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
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="16. การมองเห็น" htmlFor="visionStatus">
            <ChoiceField
              id="visionStatus"
              value={form.visionStatus}
              options={OPT.VISION_OPTIONS}
              onChange={(v) => set("visionStatus", v)}
            />
          </Field>
          <Field label="17. การได้ยิน" htmlFor="hearingStatus">
            <ChoiceField
              id="hearingStatus"
              value={form.hearingStatus}
              options={OPT.HEARING_OPTIONS}
              onChange={(v) => set("hearingStatus", v)}
            />
          </Field>
          <Field label="18. การเคลื่อนไหว" htmlFor="mobilityStatus">
            <ChoiceField
              id="mobilityStatus"
              value={form.mobilityStatus}
              options={OPT.MOBILITY_OPTIONS}
              onChange={(v) => set("mobilityStatus", v)}
            />
          </Field>
          <Field label="19. กลุ่มสถานะสุขภาพ" htmlFor="healthGroup">
            <ChoiceField
              id="healthGroup"
              value={form.healthGroup}
              options={OPT.HEALTH_GROUP_OPTIONS}
              onChange={(v) => set("healthGroup", v)}
            />
          </Field>
          <Field label="20. สิทธิการรักษาพยาบาล" htmlFor="healthcareRights">
            <ChoiceField
              id="healthcareRights"
              value={form.healthcareRights}
              options={OPT.HEALTHCARE_RIGHTS_OPTIONS}
              onChange={(v) => set("healthcareRights", v)}
            />
          </Field>
          <Field label="21. โรงพยาบาล / หน่วยบริการประจำ" htmlFor="primaryHospital">
            <TextInput
              id="primaryHospital"
              value={form.primaryHospital}
              onChange={(e) => set("primaryHospital", e.target.value)}
            />
          </Field>
        </div>

        <div className="mt-4 space-y-4 border-t border-line pt-4">
          <Field label="โรคประจำตัว / ข้อมูลสุขภาพ (อธิบายเพิ่มเติม)" htmlFor="health">
            <TextArea
              id="health"
              rows={2}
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

      {/* ส่วนที่ 3 ------------------------------------------------------ */}
      <Card title="ส่วนที่ 3 · ข้อมูลด้านเศรษฐกิจและรายได้">
        <div className="space-y-4">
          <Field label="22. อาชีพปัจจุบัน" htmlFor="occupation">
            <ChoiceField
              id="occupation"
              value={form.occupation}
              options={OPT.OCCUPATION_OPTIONS}
              onChange={(v) => set("occupation", v)}
            />
          </Field>
          <Field label="23. แหล่งที่มาของรายได้หลัก (เลือกได้มากกว่า 1 ข้อ)" htmlFor="incomeSource">
            <MultiChoiceField
              value={form.incomeSource}
              options={OPT.INCOME_SOURCE_OPTIONS}
              onChange={(v) => set("incomeSource", v)}
            />
          </Field>
          <Field label="24. ความต้องการส่งเสริมด้านอาชีพ / เพิ่มรายได้" htmlFor="careerSupportNeed">
            <ChoiceField
              id="careerSupportNeed"
              value={form.careerSupportNeed}
              options={OPT.CAREER_SUPPORT_OPTIONS}
              onChange={(v) => set("careerSupportNeed", v)}
            />
          </Field>
        </div>
      </Card>

      {/* ส่วนที่ 4 ------------------------------------------------------ */}
      <Card title="ส่วนที่ 4 · ข้อมูลด้านสังคมและการมีส่วนร่วม">
        <div className="space-y-4">
          <Field label="25. การเข้าร่วมกิจกรรมทางสังคม" htmlFor="socialParticipation">
            <ChoiceField
              id="socialParticipation"
              value={form.socialParticipation}
              options={OPT.SOCIAL_PARTICIPATION_OPTIONS}
              onChange={(v) => set("socialParticipation", v)}
            />
          </Field>
          <Field label="26. กิจกรรมที่เข้าร่วม (เลือกได้มากกว่า 1 ข้อ)" htmlFor="activities">
            <MultiChoiceField
              value={form.activities}
              options={OPT.ACTIVITY_OPTIONS}
              onChange={(v) => set("activities", v)}
            />
          </Field>
          <Field label="27. เป็นสมาชิกกลุ่ม/องค์กร (เลือกได้มากกว่า 1 ข้อ)" htmlFor="groupMemberships">
            <MultiChoiceField
              value={form.groupMemberships}
              options={OPT.GROUP_MEMBERSHIP_OPTIONS}
              onChange={(v) => set("groupMemberships", v)}
            />
          </Field>
          <Field label="28. ทักษะ / ความสามารถ / ความเชี่ยวชาญพิเศษ (เลือกได้มากกว่า 1 ข้อ)" htmlFor="skills">
            <MultiChoiceField
              value={form.skills}
              options={OPT.SKILLS_OPTIONS}
              onChange={(v) => set("skills", v)}
            />
          </Field>
        </div>
      </Card>

      {/* ส่วนที่ 5 ------------------------------------------------------ */}
      <Card title="ส่วนที่ 5 · ข้อมูลด้านที่อยู่อาศัยและความปลอดภัย">
        <div className="space-y-4">
          <Field label="29. ผู้สูงอายุพักอาศัยอยู่กับ" htmlFor="livingWith">
            <ChoiceField
              id="livingWith"
              value={form.livingWith}
              options={OPT.LIVING_WITH_OPTIONS}
              onChange={(v) => set("livingWith", v)}
            />
          </Field>
          <Field label="30. ลักษณะที่อยู่อาศัย" htmlFor="housingType">
            <ChoiceField
              id="housingType"
              value={form.housingType}
              options={OPT.HOUSING_TYPE_OPTIONS}
              onChange={(v) => set("housingType", v)}
            />
          </Field>
          <Field label="31. สภาพบ้าน" htmlFor="houseCondition">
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
            label="32. ความปลอดภัย สภาพแวดล้อม และสิ่งอำนวยความสะดวก (เลือกได้มากกว่า 1 ข้อ)"
            htmlFor="safetyFeatures"
          >
            <MultiChoiceField
              value={form.safetyFeatures}
              options={OPT.SAFETY_FEATURE_OPTIONS}
              onChange={(v) => set("safetyFeatures", v)}
            />
          </Field>
          <Field label="33. ประวัติการเกิดอุบัติเหตุในบ้าน (ในรอบ 1 ปีที่ผ่านมา)" htmlFor="accidentHistory">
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
        hint="เลือกหมวดหมู่เดิมหรือสร้างใหม่ก็ได้ — ถ้าใช้หมวด ‘การติดต่อ’ หรือ ‘ข้อมูลสุขภาพ’ จะไปรวมกับ section เดิมในหน้าแสดงผล"
      >
        <CustomFieldsEditor
          fields={form.customFields}
          onChange={(customFields) => set("customFields", customFields)}
        />
      </Card>

      <Card
        title="การแสดงผลต่อบุคคลภายนอก"
        hint="ติ๊กเพื่อ ‘ซ่อน’ ข้อมูลข้อนั้นจากคนที่สแกน QR ทีละข้อ (ผู้ดูแลยังเห็นครบ) — ชื่อ, อายุ, เพศ, กรุ๊ปเลือด และประวัติแพ้ยา แสดงเสมอเพื่อความปลอดภัย"
      >
        <div className="grid gap-1.5 sm:grid-cols-2">
          {HIDEABLE_FIELDS.map((f) => (
            <label
              key={f.key}
              className="flex items-center gap-2.5 rounded-lg px-2 py-1 text-[0.95rem]"
            >
              <input
                type="checkbox"
                className="h-4 w-4 shrink-0"
                checked={form.hiddenFields.includes(f.key)}
                onChange={(e) => toggleHidden(f.key, e.target.checked)}
              />
ซ่อน {f.label}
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
