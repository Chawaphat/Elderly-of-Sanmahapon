import type { CustomField, Elderly } from "@/lib/types";
import { formatAddress, isAddressEmpty } from "@/lib/address";
import Avatar from "./Avatar";
import BpRecordsView from "./BpRecordsView";
import HouseholdMap from "./HouseholdMap";
import { parseCoords } from "@/lib/geo";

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
  number,
  title,
  children,
}: {
  number?: number;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl bg-surface p-6 shadow-card ring-1 ring-line">
      <h2 className="text-base font-semibold text-ink-soft">
        {number != null && <span className="text-brand">ส่วนที่ {number} · </span>}
        {title}
      </h2>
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

function formatThaiBirthDate(dateText: string) {
  const [year, month, day] = dateText.split("-").map(Number);
  if (!year || !month || !day) return dateText;
  const date = new Date(year, month - 1, day);
  if (Number.isNaN(date.getTime())) return dateText;
  return new Intl.DateTimeFormat("th-TH-u-ca-buddhist", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

/** แสดงหลายค่าเป็นรายการ bullet — ถ้ามีค่าเดียวก็แสดงเป็นข้อความปกติ */
function BulletList({ items }: { items: string[] }) {
  const clean = items.filter((s) => s && s.trim());
  if (clean.length <= 1) return <>{clean[0] ?? "—"}</>;
  return (
    <ul className="mt-0.5 list-disc space-y-1 pl-5">
      {clean.map((it, i) => (
        <li key={i}>{it}</li>
      ))}
    </ul>
  );
}

export default function PublicProfile({ person }: { person: Elderly }) {
  const grouped = groupByCategory(person.customFields);
  const displayName = [person.titlePrefix, person.fullName]
    .filter(Boolean)
    .join("");

  const allergyLines = [
    { label: "แพ้ยา", value: person.drugAllergy },
    { label: "แพ้อาหาร", value: person.foodAllergy },
    { label: "แพ้อื่น ๆ", value: person.allergies },
  ].filter((a) => hasAllergy(a.value));
  const allergyAlert = allergyLines.length > 0;

  const customRows = (cat: string) =>
    (grouped.get(cat) ?? []).map((f) => (
      <Row key={f.id} label={f.label}>
        {f.value}
      </Row>
    ));

  const registeredAddressText = !isAddressEmpty(person.registeredAddress)
    ? formatAddress(person.registeredAddress)
    : "";
  const currentAddressText = !isAddressEmpty(person.currentAddress)
    ? formatAddress(person.currentAddress)
    : "";

  const hasSection1Extra =
    person.birthDate || person.maritalStatus || registeredAddressText;

  const hasContact =
    hasSection1Extra ||
    person.phone ||
    currentAddressText ||
    person.emergencyContactName ||
    person.emergencyContactPhone ||
    person.caregiverName ||
    person.caregiverPhone ||
    person.disabilityStatus === "มี" ||
    person.hasDisabilityCard === "มี" ||
    (grouped.get("การติดต่อ")?.length ?? 0) > 0 ||
    (grouped.get("ข้อมูลทั่วไป")?.length ?? 0) > 0;

  const hasBp = person.bpRecords.some((r) => !r.hidden);

  const hasHealthStatus =
    hasBp ||
    person.weight ||
    person.chronicDiseases.length > 0 ||
    person.visionStatus ||
    person.hearingStatus ||
    person.mobilityStatus ||
    person.healthGroup ||
    person.healthcareRights ||
    person.primaryHospital;

  const hasHealth =
    hasHealthStatus ||
    person.healthConditions ||
    person.medications ||
    person.notes ||
    (grouped.get("ข้อมูลสุขภาพ")?.length ?? 0) > 0;

  const hasEconomic =
    person.occupation || person.incomeSource.length > 0 || person.careerSupportNeed;

  const hasSocial =
    person.socialParticipation ||
    person.activities.length > 0 ||
    person.groupMemberships.length > 0 ||
    person.skills.length > 0;

  const hasLocation = parseCoords(person.latitude, person.longitude) !== null;

  const hasHousing =
    hasLocation ||
    person.livingWith ||
    person.housingType ||
    person.houseCondition ||
    person.safetyFeatures.length > 0 ||
    person.accidentHistory;

  const extraCategories = [...grouped.keys()].filter(
    (c) => !BUILTIN_SECTIONS.includes(c) && c !== "ข้อมูลทั่วไป"
  );

  return (
    <main className="mx-auto max-w-xl px-5 py-8 sm:py-12">
      {/* หัว — รูปสี่เหลี่ยม + ข้อมูลหลัก + การแพ้ยา อยู่ในกรอบเดียว */}
      <div className="overflow-hidden rounded-3xl bg-surface shadow-card ring-1 ring-line">
        <div className="flex flex-col gap-5 p-5 sm:flex-row sm:p-6">
          <Avatar
            name={person.fullName}
            src={person.photoUrl}
            size={148}
            shape="square"
            className="mx-auto sm:mx-0"
          />

          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-bold leading-tight sm:text-[1.9rem]">
              {displayName}
            </h1>
            <p className="mt-1.5 text-lg text-ink-soft">
              อายุ {person.age} ปี · เพศ {person.gender}
            </p>
            <p className="text-lg text-ink-soft">
              กรุ๊ปเลือด {person.bloodType} · รหัสประจำตัว {person.code}
            </p>

            <div
              className={
                "mt-3.5 rounded-xl px-4 py-3 ring-1 " +
                (allergyAlert
                  ? "bg-danger-soft ring-danger/25"
                  : "bg-ok-soft ring-ok/20")
              }
            >
              <div className="flex items-center gap-2">
                <span className="text-xl" aria-hidden>
                  {allergyAlert ? "⚠️" : "✓"}
                </span>
                <span
                  className={
                    "text-lg font-bold " +
                    (allergyAlert ? "text-danger" : "text-ok")
                  }
                >
                  {allergyAlert
                    ? "แพ้ยา / อาหาร"
                    : "ไม่มีประวัติการแพ้ยา / อาหาร"}
                </span>
              </div>
              {allergyLines.map((a) => (
                <p
                  key={a.label}
                  className="mt-1.5 text-xl font-semibold leading-snug text-danger"
                >
                  {a.label}: {a.value}
                </p>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 space-y-5">
        {hasContact && (
          <Section number={1} title="ข้อมูลทั่วไปและการติดต่อ">
            {person.birthDate && (
              <Row label="วันเกิด">{formatThaiBirthDate(person.birthDate)}</Row>
            )}
            {person.maritalStatus && (
              <Row label="สถานภาพ">{person.maritalStatus}</Row>
            )}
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
            {registeredAddressText && (
              <Row label="ที่อยู่ตามทะเบียนบ้าน">{registeredAddressText}</Row>
            )}
            {currentAddressText && (
              <Row label="ที่อยู่ปัจจุบัน">{currentAddressText}</Row>
            )}
            {(person.emergencyContactName || person.emergencyContactPhone) && (
              <Row label="ผู้ติดต่อฉุกเฉิน">
                {[person.emergencyContactName, person.emergencyContactRelation]
                  .filter(Boolean)
                  .join(" · ")}
                {person.emergencyContactPhone && (
                  <>
                    {" "}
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
            {(person.caregiverName || person.caregiverPhone) && (
              <Row label="ผู้ดูแลหลักเมื่อเจ็บป่วย">
                {[person.caregiverName, person.caregiverRelation]
                  .filter(Boolean)
                  .join(" · ")}
                {person.caregiverPhone && (
                  <>
                    {" "}
                    <a
                      href={`tel:${person.caregiverPhone}`}
                      className="font-semibold text-brand underline decoration-brand/30 underline-offset-4"
                    >
                      {person.caregiverPhone}
                    </a>
                  </>
                )}
              </Row>
            )}
            {person.disabilityStatus === "มี" && (
              <Row label="ความพิการ">
                {person.disabilityType || "มี (ไม่ระบุประเภท)"}
              </Row>
            )}
            {person.hasDisabilityCard === "มี" && (
              <Row label="บัตรคนพิการ">{person.disabilityCardType || "มี"}</Row>
            )}
            {customRows("ข้อมูลทั่วไป")}
            {customRows("การติดต่อ")}
          </Section>
        )}

        {hasHealth && (
          <Section number={2} title="ข้อมูลด้านสุขภาพ">
            {hasBp && (
              <Row label="บันทึกความดัน">
                <BpRecordsView records={person.bpRecords} />
              </Row>
            )}
            {person.weight && <Row label="น้ำหนัก">{person.weight} กก.</Row>}
            {person.chronicDiseases.length > 0 && (
              <Row label="โรคประจำตัว"><BulletList items={person.chronicDiseases} /></Row>
            )}
            {person.visionStatus && (
              <Row label="การมองเห็น">{person.visionStatus}</Row>
            )}
            {person.hearingStatus && (
              <Row label="การได้ยิน">{person.hearingStatus}</Row>
            )}
            {person.mobilityStatus && (
              <Row label="การเคลื่อนไหว">{person.mobilityStatus}</Row>
            )}
            {person.healthGroup && (
              <Row label="กลุ่มสถานะสุขภาพ">{person.healthGroup}</Row>
            )}
            {person.healthcareRights && (
              <Row label="สิทธิการรักษาพยาบาล">{person.healthcareRights}</Row>
            )}
            {person.primaryHospital && (
              <Row label="โรงพยาบาล / หน่วยบริการประจำ">
                {person.primaryHospital}
              </Row>
            )}
            {person.healthConditions && (
              <Row label="โรคประจำตัว (อธิบายเพิ่มเติม)">
                {person.healthConditions}
              </Row>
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

        {hasEconomic && (
          <Section number={3} title="ข้อมูลด้านเศรษฐกิจและรายได้">
            {person.occupation && (
              <Row label="อาชีพปัจจุบัน">{person.occupation}</Row>
            )}
            {person.incomeSource.length > 0 && (
              <Row label="แหล่งที่มาของรายได้หลัก"><BulletList items={person.incomeSource} /></Row>
            )}
            {person.careerSupportNeed && (
              <Row label="ความต้องการส่งเสริมด้านอาชีพ">
                {person.careerSupportNeed}
              </Row>
            )}
          </Section>
        )}

        {hasSocial && (
          <Section number={4} title="ข้อมูลด้านสังคมและการมีส่วนร่วม">
            {person.socialParticipation && (
              <Row label="การเข้าร่วมกิจกรรมทางสังคม">
                {person.socialParticipation}
              </Row>
            )}
            {person.activities.length > 0 && (
              <Row label="กิจกรรมที่เข้าร่วม"><BulletList items={person.activities} /></Row>
            )}
            {person.groupMemberships.length > 0 && (
              <Row label="เป็นสมาชิกกลุ่ม/องค์กร">
                <BulletList items={person.groupMemberships} />
              </Row>
            )}
            {person.skills.length > 0 && (
              <Row label="ทักษะ / ความสามารถพิเศษ"><BulletList items={person.skills} /></Row>
            )}
          </Section>
        )}

        {hasHousing && (
          <Section number={5} title="ที่อยู่อาศัยและความปลอดภัย">
            {hasLocation && (
              <div className="pb-3.5">
                <HouseholdMap
                  latitude={person.latitude}
                  longitude={person.longitude}
                  showDirections
                />
              </div>
            )}
            {person.livingWith && (
              <Row label="พักอาศัยอยู่กับ">{person.livingWith}</Row>
            )}
            {person.housingType && (
              <Row label="ลักษณะที่อยู่อาศัย">{person.housingType}</Row>
            )}
            {person.houseCondition && (
              <Row label="สภาพบ้าน">
                {person.houseCondition}
                {person.houseRiskDetail && ` — ${person.houseRiskDetail}`}
              </Row>
            )}
            {person.safetyFeatures.length > 0 && (
              <Row label="ความปลอดภัย / สิ่งอำนวยความสะดวก">
                <BulletList items={person.safetyFeatures} />
              </Row>
            )}
            {person.accidentHistory && (
              <Row label="ประวัติการเกิดอุบัติเหตุในบ้าน">
                {person.accidentHistory}
              </Row>
            )}
          </Section>
        )}

        {extraCategories.map((category) => (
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
