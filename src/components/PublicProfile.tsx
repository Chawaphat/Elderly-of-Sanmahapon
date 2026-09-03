import type { CustomField, Elderly } from "@/lib/types";
import Avatar from "./Avatar";

function hasAllergy(text: string) {
  const t = text.trim();
  return t !== "" && t !== "ไม่มี" && t !== "-";
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="border-t border-line py-3.5 first:border-t-0 first:pt-0">
      <dt className="text-sm text-ink-faint">{label}</dt>
      <dd className="mt-1 text-[1.1rem] leading-relaxed whitespace-pre-line">
        {children}
      </dd>
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl bg-surface p-6 shadow-card ring-1 ring-line">
      <h2 className="text-base font-semibold text-ink-soft">{title}</h2>
      <dl className="mt-3">{children}</dl>
    </section>
  );
}

/** จัดกลุ่มฟิลด์กำหนดเองตามหมวดหมู่ (คงลำดับที่เจอ) */
function groupByCategory(fields: CustomField[]) {
  const groups = new Map<string, CustomField[]>();
  for (const f of fields) {
    if (!f.label || !f.value) continue;
    const cat = f.category?.trim() || "อื่น ๆ";
    groups.set(cat, [...(groups.get(cat) ?? []), f]);
  }
  return groups;
}

const BUILTIN_SECTIONS = ["การติดต่อ", "ข้อมูลสุขภาพ"];

export default function PublicProfile({ person }: { person: Elderly }) {
  const allergyAlert = hasAllergy(person.allergies);
  const grouped = groupByCategory(person.customFields);

  const customRows = (cat: string) =>
    (grouped.get(cat) ?? []).map((f) => (
      <Row key={f.id} label={f.label}>
        {f.value}
      </Row>
    ));

  const hasContact =
    person.phone ||
    person.emergencyContactName ||
    person.emergencyContactPhone ||
    person.address ||
    (grouped.get("การติดต่อ")?.length ?? 0) > 0;

  const hasHealth =
    person.healthConditions ||
    person.medications ||
    person.notes ||
    (grouped.get("ข้อมูลสุขภาพ")?.length ?? 0) > 0;

  // หมวดหมู่อื่น ๆ ที่ไม่ตรงกับ section มาตรฐาน
  const extraCategories = [...grouped.keys()].filter(
    (c) => !BUILTIN_SECTIONS.includes(c)
  );

  return (
    <main className="mx-auto max-w-xl px-5 py-8 sm:py-12">
      {/* หัว */}
      <div className="flex items-center gap-4">
        <Avatar name={person.fullName} src={person.photoUrl} size={88} />
        <div className="min-w-0">
          <h1 className="text-2xl font-bold sm:text-3xl">{person.fullName}</h1>
          <p className="mt-1 text-ink-soft">
            {person.age} ปี · {person.gender} · กรุ๊ปเลือด {person.bloodType}
          </p>
          <p className="text-sm text-ink-faint">รหัสประจำตัว {person.code}</p>
        </div>
      </div>

      {/* แพ้ยา — เด่นที่สุด */}
      <div
        className={
          "mt-6 rounded-2xl p-5 ring-1 " +
          (allergyAlert
            ? "bg-danger-soft ring-danger/25"
            : "bg-ok-soft ring-ok/20")
        }
      >
        <div className="flex items-center gap-2">
          <span className="text-xl" aria-hidden>
            {allergyAlert ? "⚠️" : "✓"}
          </span>
          <h2
            className={
              "text-lg font-bold " + (allergyAlert ? "text-danger" : "text-ok")
            }
          >
            {allergyAlert ? "แพ้ยา / อาหาร" : "ไม่มีประวัติการแพ้ยา"}
          </h2>
        </div>
        {allergyAlert && (
          <p className="mt-1.5 text-xl font-semibold text-danger">
            {person.allergies}
          </p>
        )}
      </div>

      <div className="mt-6 space-y-5">
        {/* ข้อมูลทั่วไป (เฉพาะที่ผู้ดูแลเพิ่มเอง) */}
        {(grouped.get("ข้อมูลทั่วไป")?.length ?? 0) > 0 && (
          <Section title="ข้อมูลทั่วไป">{customRows("ข้อมูลทั่วไป")}</Section>
        )}

        {hasContact && (
          <Section title="การติดต่อ">
            {person.phone && (
              <Row label="เบอร์โทรศัพท์">
                <a
                  href={`tel:${person.phone}`}
                  className="font-semibold text-brand underline decoration-brand/30 underline-offset-4"
                >
                  {person.phone}
                </a>
              </Row>
            )}
            {(person.emergencyContactName || person.emergencyContactPhone) && (
              <Row label="ผู้ติดต่อฉุกเฉิน">
                {person.emergencyContactName}
                {person.emergencyContactPhone && (
                  <>
                    {person.emergencyContactName ? " · " : ""}
                    <a
                      href={`tel:${person.emergencyContactPhone}`}
                      className="font-semibold text-brand underline decoration-brand/30 underline-offset-4"
                    >
                      {person.emergencyContactPhone}
                    </a>
                  </>
                )}
              </Row>
            )}
            {person.address && <Row label="ที่อยู่">{person.address}</Row>}
            {customRows("การติดต่อ")}
          </Section>
        )}

        {hasHealth && (
          <Section title="ข้อมูลสุขภาพ">
            {person.healthConditions && (
              <Row label="โรคประจำตัว">{person.healthConditions}</Row>
            )}
            {person.medications && (
              <Row label="ยาที่ใช้ประจำ">{person.medications}</Row>
            )}
            {person.notes && (
              <Row label="ข้อควรระวัง / หมายเหตุ">{person.notes}</Row>
            )}
            {customRows("ข้อมูลสุขภาพ")}
          </Section>
        )}

        {/* หมวดหมู่อื่น ๆ ที่ผู้ดูแลสร้างเอง */}
        {extraCategories
          .filter((c) => c !== "ข้อมูลทั่วไป")
          .map((category) => (
            <Section key={category} title={category}>
              {customRows(category)}
            </Section>
          ))}
      </div>

      <p className="mt-8 text-center text-sm text-ink-faint">
        ระบบข้อมูลผู้สูงอายุ ตำบลสันมหาพน
      </p>
    </main>
  );
}
