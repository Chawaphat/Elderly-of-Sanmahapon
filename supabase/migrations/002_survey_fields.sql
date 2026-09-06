-- ============================================================================
-- Migration 002 — เพิ่มฟิลด์ตาม "แบบสำรวจข้อมูลผู้สูงอายุ เทศบาลตำบลสันมหาพน" (ฉบับกระดาษ)
-- รันไฟล์นี้ทั้งหมดใน Supabase Dashboard > SQL Editor
--
-- ✅ ไม่ DROP ตารางเดิม — ใช้ ALTER TABLE ADD COLUMN IF NOT EXISTS ทั้งหมด
--    ข้อมูล 10 คนเดิมที่มีอยู่จะไม่หายไป (ฟิลด์ใหม่จะว่างจนกว่าจะแก้ไขเพิ่ม)
-- ============================================================================

-- ---------- ส่วนที่ 1: ข้อมูลทั่วไป ----------------------------------------
alter table public.elderly
  add column if not exists birth_date date,
  add column if not exists marital_status text,
  add column if not exists registered_address text,
  add column if not exists current_address_same_as_registered boolean not null default false,
  add column if not exists emergency_contact_relation text,
  add column if not exists caregiver_name text,
  add column if not exists caregiver_relation text,
  add column if not exists caregiver_phone text,
  add column if not exists disability_status text not null default 'ไม่มี',
  add column if not exists disability_type text,
  add column if not exists has_disability_card text not null default 'ไม่มี',
  add column if not exists disability_card_type text;

-- ---------- ส่วนที่ 2: ข้อมูลด้านสุขภาพ -------------------------------------
alter table public.elderly
  add column if not exists chronic_diseases text[] not null default '{}'::text[],
  add column if not exists vision_status text,
  add column if not exists hearing_status text,
  add column if not exists mobility_status text,
  add column if not exists health_group text,
  add column if not exists healthcare_rights text,
  add column if not exists primary_hospital text;

-- ---------- ส่วนที่ 3: เศรษฐกิจและรายได้ ------------------------------------
alter table public.elderly
  add column if not exists occupation text,
  add column if not exists income_source text,
  add column if not exists career_support_need text;

-- ---------- ส่วนที่ 4: สังคมและการมีส่วนร่วม ---------------------------------
alter table public.elderly
  add column if not exists social_participation text,
  add column if not exists activities text[] not null default '{}'::text[],
  add column if not exists group_memberships text[] not null default '{}'::text[],
  add column if not exists skills text;

-- ---------- ส่วนที่ 5: ที่อยู่อาศัยและความปลอดภัย ----------------------------
alter table public.elderly
  add column if not exists living_with text,
  add column if not exists housing_type text,
  add column if not exists house_condition text,
  add column if not exists house_risk_detail text,
  add column if not exists safety_features text[] not null default '{}'::text[],
  add column if not exists accident_history text;

-- ============================================================================
-- ความเป็นส่วนตัว: ข้อมูล เศรษฐกิจ/สังคม/ที่อยู่อาศัย ใหม่นี้ค่อนข้างละเอียดอ่อน
-- ตั้งค่าเริ่มต้นให้ "ซ่อนจากบุคคลภายนอก" ไว้ก่อน (ผู้ดูแลเปิดให้แสดงทีหลังได้ที่หน้าแก้ไข)
--   • แถวเดิมที่ยังไม่เคยตั้งค่า hidden_fields (ยังเป็น '{}') → ตั้งให้ตามนี้
--   • แถวใหม่ที่จะสร้างต่อไปก็ใช้ค่าเริ่มต้นนี้เช่นกัน
-- ============================================================================
update public.elderly
set hidden_fields = array['section_economic', 'section_social', 'section_housing']::text[]
where hidden_fields = '{}'::text[];

alter table public.elderly
  alter column hidden_fields
  set default array['section_economic', 'section_social', 'section_housing']::text[];

-- ============================================================================
-- อัปเดต RPC get_elderly_public — เพิ่มฟิลด์ใหม่ทั้งหมด พร้อม mask ตาม hidden_fields
-- (ลายเซ็นฟังก์ชันเดิม คืนค่า jsonb เหมือนเดิม จึงใช้ CREATE OR REPLACE ได้โดยไม่ต้อง DROP)
-- ============================================================================
create or replace function public.get_elderly_public(p_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    -- ข้อมูลที่แสดงเสมอ (จำเป็นต่อความปลอดภัย/การระบุตัวตน)
    'id', e.id,
    'code', e.code,
    'full_name', e.full_name,
    'age', e.age,
    'gender', e.gender,
    'photo_url', e.photo_url,
    'blood_type', e.blood_type,
    'allergies', e.allergies,
    'updated_at', e.updated_at,
    'hidden_fields', '[]'::jsonb,

    -- ส่วนที่ 1
    'birth_date', case when 'personal_details' = any(e.hidden_fields) then null else e.birth_date end,
    'marital_status', case when 'personal_details' = any(e.hidden_fields) then null else e.marital_status end,
    'registered_address', case when 'personal_details' = any(e.hidden_fields) then null else e.registered_address end,
    'current_address_same_as_registered', case when 'personal_details' = any(e.hidden_fields) then null else e.current_address_same_as_registered end,
    'phone', case when 'phone' = any(e.hidden_fields) then null else e.phone end,
    'address', case when 'address' = any(e.hidden_fields) then null else e.address end,
    'emergency_contact_name', case when 'emergency_contact' = any(e.hidden_fields) then null else e.emergency_contact_name end,
    'emergency_contact_relation', case when 'emergency_contact' = any(e.hidden_fields) then null else e.emergency_contact_relation end,
    'emergency_contact_phone', case when 'emergency_contact' = any(e.hidden_fields) then null else e.emergency_contact_phone end,
    'caregiver_name', case when 'emergency_contact' = any(e.hidden_fields) then null else e.caregiver_name end,
    'caregiver_relation', case when 'emergency_contact' = any(e.hidden_fields) then null else e.caregiver_relation end,
    'caregiver_phone', case when 'emergency_contact' = any(e.hidden_fields) then null else e.caregiver_phone end,
    'disability_status', case when 'health_status' = any(e.hidden_fields) then null else e.disability_status end,
    'disability_type', case when 'health_status' = any(e.hidden_fields) then null else e.disability_type end,
    'has_disability_card', case when 'health_status' = any(e.hidden_fields) then null else e.has_disability_card end,
    'disability_card_type', case when 'health_status' = any(e.hidden_fields) then null else e.disability_card_type end,

    -- ส่วนที่ 2
    'chronic_diseases', case when 'health_status' = any(e.hidden_fields) then '[]'::jsonb else to_jsonb(e.chronic_diseases) end,
    'vision_status', case when 'health_status' = any(e.hidden_fields) then null else e.vision_status end,
    'hearing_status', case when 'health_status' = any(e.hidden_fields) then null else e.hearing_status end,
    'mobility_status', case when 'health_status' = any(e.hidden_fields) then null else e.mobility_status end,
    'health_group', case when 'health_status' = any(e.hidden_fields) then null else e.health_group end,
    'healthcare_rights', case when 'health_status' = any(e.hidden_fields) then null else e.healthcare_rights end,
    'primary_hospital', case when 'health_status' = any(e.hidden_fields) then null else e.primary_hospital end,
    'health_conditions', case when 'health_conditions' = any(e.hidden_fields) then null else e.health_conditions end,
    'medications', case when 'medications' = any(e.hidden_fields) then null else e.medications end,
    'notes', case when 'notes' = any(e.hidden_fields) then null else e.notes end,

    -- ส่วนที่ 3
    'occupation', case when 'section_economic' = any(e.hidden_fields) then null else e.occupation end,
    'income_source', case when 'section_economic' = any(e.hidden_fields) then null else e.income_source end,
    'career_support_need', case when 'section_economic' = any(e.hidden_fields) then null else e.career_support_need end,

    -- ส่วนที่ 4
    'social_participation', case when 'section_social' = any(e.hidden_fields) then null else e.social_participation end,
    'activities', case when 'section_social' = any(e.hidden_fields) then '[]'::jsonb else to_jsonb(e.activities) end,
    'group_memberships', case when 'section_social' = any(e.hidden_fields) then '[]'::jsonb else to_jsonb(e.group_memberships) end,
    'skills', case when 'section_social' = any(e.hidden_fields) then null else e.skills end,

    -- ส่วนที่ 5
    'living_with', case when 'section_housing' = any(e.hidden_fields) then null else e.living_with end,
    'housing_type', case when 'section_housing' = any(e.hidden_fields) then null else e.housing_type end,
    'house_condition', case when 'section_housing' = any(e.hidden_fields) then null else e.house_condition end,
    'house_risk_detail', case when 'section_housing' = any(e.hidden_fields) then null else e.house_risk_detail end,
    'safety_features', case when 'section_housing' = any(e.hidden_fields) then '[]'::jsonb else to_jsonb(e.safety_features) end,
    'accident_history', case when 'section_housing' = any(e.hidden_fields) then null else e.accident_history end,

    -- ฟิลด์กำหนดเอง — ส่งเฉพาะรายการที่ hidden = false
    'custom_fields', coalesce((
      select jsonb_agg(elem order by ord)
      from jsonb_array_elements(e.custom_fields) with ordinality as t(elem, ord)
      where coalesce((elem ->> 'hidden')::boolean, false) = false
    ), '[]'::jsonb)
  )
  from public.elderly e
  where e.id = p_id;
$$;

grant execute on function public.get_elderly_public(uuid) to anon, authenticated;
