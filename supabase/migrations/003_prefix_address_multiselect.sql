-- ============================================================================
-- Migration 003 — คำนำหน้าชื่อ, ที่อยู่แบบโครงสร้าง (จังหวัด/อำเภอ/ตำบล/รหัสไปรษณีย์),
-- ผู้ดูแลหลัก = คนเดียวกับผู้ติดต่อฉุกเฉิน, ทำข้อ 23/28 ให้เลือกได้หลายข้อ,
-- และเปลี่ยนการซ่อนข้อมูลจาก "รวมเป็นหมวด" เป็น "ทีละข้อ" (~31 ข้อ)
--
-- รันต่อจาก 002_survey_fields.sql (ต้องรันไฟล์นั้นก่อน)
-- ✅ ไม่ DROP ตารางเดิม — ใช้ ALTER TABLE เท่านั้น ข้อมูลเดิมไม่หาย
--
-- ⚠️ ที่อยู่แบบข้อความเดิม (`address`, `registered_address`) จะไม่ถูกใช้ในแอปอีกต่อไป
--    (เก็บ column ไว้เฉย ๆ ไม่ลบ) เพราะแยกเป็นช่องละเอียดแล้ว
--    ข้อมูล 10 คนตัวอย่างเดิมจะต้อง "แก้ไขที่อยู่ใหม่" ทีละคนผ่านฟอร์ม (auto แยกให้ไม่ได้
--    เพราะเป็นข้อความอิสระ ไม่ใช่รูปแบบตายตัว)
-- ============================================================================

alter table public.elderly
  add column if not exists title_prefix text,

  add column if not exists registered_house_no text,
  add column if not exists registered_moo text,
  add column if not exists registered_subdistrict text,
  add column if not exists registered_district text,
  add column if not exists registered_province text,
  add column if not exists registered_postal_code text,

  add column if not exists current_house_no text,
  add column if not exists current_moo text,
  add column if not exists current_subdistrict text,
  add column if not exists current_district text,
  add column if not exists current_province text,
  add column if not exists current_postal_code text,

  add column if not exists caregiver_same_as_emergency_contact boolean not null default false;

-- ข้อ 23 (แหล่งที่มาของรายได้) และ ข้อ 28 (ทักษะ) เปลี่ยนจากเลือกได้ข้อเดียวเป็นหลายข้อ
-- แปลงค่าเดิม (ถ้ามี) ให้กลายเป็น array 1 สมาชิก ไม่ทิ้งข้อมูล
alter table public.elderly
  alter column income_source drop default,
  alter column income_source type text[]
    using case
      when income_source is null or income_source = '' then '{}'::text[]
      else array[income_source]
    end,
  alter column income_source set not null,
  alter column income_source set default '{}'::text[];

alter table public.elderly
  alter column skills drop default,
  alter column skills type text[]
    using case
      when skills is null or skills = '' then '{}'::text[]
      else array[skills]
    end,
  alter column skills set not null,
  alter column skills set default '{}'::text[];

-- ============================================================================
-- ค่าเริ่มต้นของ hidden_fields เดิมอ้างถึงหมวดใหญ่ (section_economic/social/housing)
-- ซึ่งไม่มีความหมายอีกต่อไปหลัง migration นี้ (เปลี่ยนเป็นซ่อนทีละข้อ) — แทนที่ด้วยชุดคีย์ใหม่
-- ที่ตรงกันทุกประการ (แถวที่ยังเป็นค่าเริ่มต้นเดิมเท่านั้นที่ถูกแก้ ไม่แตะแถวที่ผู้ดูแลปรับเองแล้ว)
-- ============================================================================
update public.elderly
set hidden_fields = array[
  'occupation', 'income_source', 'career_support_need',
  'social_participation', 'activities', 'group_memberships', 'skills',
  'living_with', 'housing_type', 'house_condition', 'safety_features', 'accident_history'
]::text[]
where hidden_fields = array['section_economic', 'section_social', 'section_housing']::text[];

alter table public.elderly
  alter column hidden_fields
  set default array[
    'occupation', 'income_source', 'career_support_need',
    'social_participation', 'activities', 'group_memberships', 'skills',
    'living_with', 'housing_type', 'house_condition', 'safety_features', 'accident_history'
  ]::text[];

-- ============================================================================
-- อัปเดต RPC get_elderly_public — ซ่อนข้อมูลได้ "ทีละข้อ" (ประมาณ 31 ข้อ) แทนการรวมเป็นหมวดใหญ่
-- ค่าที่ใช้ใน hidden_fields ตรงกับ HIDEABLE_FIELDS ใน src/lib/types.ts
-- ============================================================================
create or replace function public.get_elderly_public(p_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  -- ใช้ to_jsonb(row) แทน jsonb_build_object เพราะ jsonb_build_object รับได้แค่ 100 args
  select to_jsonb(t) from (
    select
      e.id,
      e.code,
      e.title_prefix,
      e.full_name,
      e.age,
      e.gender,
      e.photo_url,
      e.blood_type,
      e.allergies,
      e.updated_at,
      '{}'::text[] as hidden_fields,

      case when 'birth_date' = any(e.hidden_fields) then null else e.birth_date end as birth_date,
      case when 'marital_status' = any(e.hidden_fields) then null else e.marital_status end as marital_status,

      case when 'registered_address' = any(e.hidden_fields) then null else e.registered_house_no end as registered_house_no,
      case when 'registered_address' = any(e.hidden_fields) then null else e.registered_moo end as registered_moo,
      case when 'registered_address' = any(e.hidden_fields) then null else e.registered_subdistrict end as registered_subdistrict,
      case when 'registered_address' = any(e.hidden_fields) then null else e.registered_district end as registered_district,
      case when 'registered_address' = any(e.hidden_fields) then null else e.registered_province end as registered_province,
      case when 'registered_address' = any(e.hidden_fields) then null else e.registered_postal_code end as registered_postal_code,

      case when 'current_address' = any(e.hidden_fields) then null else e.current_address_same_as_registered end as current_address_same_as_registered,
      case when 'current_address' = any(e.hidden_fields) then null else e.current_house_no end as current_house_no,
      case when 'current_address' = any(e.hidden_fields) then null else e.current_moo end as current_moo,
      case when 'current_address' = any(e.hidden_fields) then null else e.current_subdistrict end as current_subdistrict,
      case when 'current_address' = any(e.hidden_fields) then null else e.current_district end as current_district,
      case when 'current_address' = any(e.hidden_fields) then null else e.current_province end as current_province,
      case when 'current_address' = any(e.hidden_fields) then null else e.current_postal_code end as current_postal_code,

      case when 'phone' = any(e.hidden_fields) then null else e.phone end as phone,

      case when 'emergency_contact' = any(e.hidden_fields) then null else e.emergency_contact_name end as emergency_contact_name,
      case when 'emergency_contact' = any(e.hidden_fields) then null else e.emergency_contact_relation end as emergency_contact_relation,
      case when 'emergency_contact' = any(e.hidden_fields) then null else e.emergency_contact_phone end as emergency_contact_phone,

      case when 'caregiver' = any(e.hidden_fields) then null else e.caregiver_same_as_emergency_contact end as caregiver_same_as_emergency_contact,
      case when 'caregiver' = any(e.hidden_fields) then null else e.caregiver_name end as caregiver_name,
      case when 'caregiver' = any(e.hidden_fields) then null else e.caregiver_relation end as caregiver_relation,
      case when 'caregiver' = any(e.hidden_fields) then null else e.caregiver_phone end as caregiver_phone,

      case when 'disability' = any(e.hidden_fields) then null else e.disability_status end as disability_status,
      case when 'disability' = any(e.hidden_fields) then null else e.disability_type end as disability_type,
      case when 'disability_card' = any(e.hidden_fields) then null else e.has_disability_card end as has_disability_card,
      case when 'disability_card' = any(e.hidden_fields) then null else e.disability_card_type end as disability_card_type,

      case when 'chronic_diseases' = any(e.hidden_fields) then '{}'::text[] else e.chronic_diseases end as chronic_diseases,
      case when 'vision_status' = any(e.hidden_fields) then null else e.vision_status end as vision_status,
      case when 'hearing_status' = any(e.hidden_fields) then null else e.hearing_status end as hearing_status,
      case when 'mobility_status' = any(e.hidden_fields) then null else e.mobility_status end as mobility_status,
      case when 'health_group' = any(e.hidden_fields) then null else e.health_group end as health_group,
      case when 'healthcare_rights' = any(e.hidden_fields) then null else e.healthcare_rights end as healthcare_rights,
      case when 'primary_hospital' = any(e.hidden_fields) then null else e.primary_hospital end as primary_hospital,
      case when 'health_conditions' = any(e.hidden_fields) then null else e.health_conditions end as health_conditions,
      case when 'medications' = any(e.hidden_fields) then null else e.medications end as medications,
      case when 'notes' = any(e.hidden_fields) then null else e.notes end as notes,

      case when 'occupation' = any(e.hidden_fields) then null else e.occupation end as occupation,
      case when 'income_source' = any(e.hidden_fields) then '{}'::text[] else e.income_source end as income_source,
      case when 'career_support_need' = any(e.hidden_fields) then null else e.career_support_need end as career_support_need,

      case when 'social_participation' = any(e.hidden_fields) then null else e.social_participation end as social_participation,
      case when 'activities' = any(e.hidden_fields) then '{}'::text[] else e.activities end as activities,
      case when 'group_memberships' = any(e.hidden_fields) then '{}'::text[] else e.group_memberships end as group_memberships,
      case when 'skills' = any(e.hidden_fields) then '{}'::text[] else e.skills end as skills,

      case when 'living_with' = any(e.hidden_fields) then null else e.living_with end as living_with,
      case when 'housing_type' = any(e.hidden_fields) then null else e.housing_type end as housing_type,
      case when 'house_condition' = any(e.hidden_fields) then null else e.house_condition end as house_condition,
      case when 'house_condition' = any(e.hidden_fields) then null else e.house_risk_detail end as house_risk_detail,
      case when 'safety_features' = any(e.hidden_fields) then '{}'::text[] else e.safety_features end as safety_features,
      case when 'accident_history' = any(e.hidden_fields) then null else e.accident_history end as accident_history,

      coalesce((
        select jsonb_agg(elem order by ord)
        from jsonb_array_elements(e.custom_fields) with ordinality as cf(elem, ord)
        where coalesce((elem ->> 'hidden')::boolean, false) = false
      ), '[]'::jsonb) as custom_fields
    from public.elderly e
    where e.id = p_id
  ) t;
$$;

grant execute on function public.get_elderly_public(uuid) to anon, authenticated;
