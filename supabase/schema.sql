-- ============================================================================
-- ระบบข้อมูลผู้สูงอายุ ต.สันมหาพน — Supabase schema (ฉบับเต็ม รวมฟิลด์แบบสำรวจ)
-- ใช้สำหรับ "ติดตั้งใหม่ตั้งแต่ต้น" เท่านั้น
--
-- ⚠️ ไฟล์นี้ DROP ตาราง elderly ทิ้งทั้งหมดแล้วสร้างใหม่
--    ถ้ามีฐานข้อมูลอยู่แล้วและไม่อยากเสียข้อมูล ให้รันตามลำดับแทน:
--    supabase/migrations/002_survey_fields.sql แล้วตามด้วย 003_prefix_address_multiselect.sql
--
-- หลังรันไฟล์นี้เสร็จ ให้รัน supabase/seed.sql เพื่อใส่ข้อมูลตัวอย่าง 10 คน
--
-- สรุปสิทธิ์:
--   • บุคคลภายนอก (anon)   : ดูได้ "ทีละคน" ผ่าน RPC get_elderly_public(uuid) เท่านั้น
--                             (ต้องรู้ UUID จากการสแกน QR) และฟิลด์ที่ถูกซ่อนแต่ละข้อจะไม่ถูกส่งกลับมาเลย
--   • ผู้ดูแล (authenticated) : เข้าถึงได้ทุกอย่าง + อัปโหลดรูปเข้า Storage
-- ============================================================================

drop table if exists public.elderly cascade;
drop sequence if exists public.elderly_code_seq;
drop function if exists public.get_elderly_public(uuid);

create sequence public.elderly_code_seq;

create table public.elderly (
  id                        uuid primary key default gen_random_uuid(),
  code                      text unique not null
                              default to_char(nextval('public.elderly_code_seq'), 'FM000'),

  -- ---------- ส่วนที่ 1: ข้อมูลทั่วไป --------------------------------------
  title_prefix              text,
  full_name                 text not null,
  age                       int  not null check (age >= 0 and age <= 130),
  birth_date                date,
  gender                    text not null check (gender in ('ชาย', 'หญิง', 'อื่น ๆ')),
  marital_status            text,

  registered_house_no       text,
  registered_moo            text,
  registered_subdistrict    text,
  registered_district       text,
  registered_province       text,
  registered_postal_code    text,

  current_address_same_as_registered boolean not null default false,
  current_house_no          text,
  current_moo               text,
  current_subdistrict       text,
  current_district          text,
  current_province          text,
  current_postal_code       text,

  photo_url                 text,
  phone                     text not null default '',

  emergency_contact_name    text,
  emergency_contact_relation text,
  emergency_contact_phone   text,

  caregiver_same_as_emergency_contact boolean not null default false,
  caregiver_name            text,
  caregiver_relation        text,
  caregiver_phone           text,

  disability_status         text not null default 'ไม่มี',
  disability_type           text,
  has_disability_card       text not null default 'ไม่มี',
  disability_card_type      text,

  -- ---------- ส่วนที่ 2: ข้อมูลด้านสุขภาพ -----------------------------------
  bp_records                jsonb not null default '[]'::jsonb,  -- [{date, sys, dia, pulse, hidden?}] หลายวัน
  weight                    numeric(5,1) check (weight is null or weight > 0),  -- กก.
  blood_type                text not null default 'ไม่ทราบ'
                              check (blood_type in ('A', 'B', 'AB', 'O', 'ไม่ทราบ')),
  chronic_diseases          text[] not null default '{}'::text[],
  drug_allergy              text,               -- แพ้ยา
  food_allergy              text,               -- แพ้อาหาร
  allergies                 text not null default 'ไม่มี',  -- แพ้อื่น ๆ / รายละเอียดเพิ่มเติม
  vision_status             text,
  hearing_status            text,
  mobility_status           text,
  health_group              text,
  healthcare_rights         text,
  primary_hospital          text,
  health_conditions         text not null default '',
  medications               text,
  notes                     text,

  -- ---------- ส่วนที่ 3: เศรษฐกิจและรายได้ ----------------------------------
  occupation                text,
  income_source             text[] not null default '{}'::text[],
  career_support_need       text,

  -- ---------- ส่วนที่ 4: สังคมและการมีส่วนร่วม -------------------------------
  social_participation      text,
  activities                text[] not null default '{}'::text[],
  group_memberships         text[] not null default '{}'::text[],
  skills                    text[] not null default '{}'::text[],

  -- ---------- ส่วนที่ 5: ที่อยู่อาศัยและความปลอดภัย --------------------------
  latitude                  double precision check (latitude is null or latitude between -90 and 90),
  longitude                 double precision check (longitude is null or longitude between -180 and 180),
  living_with               text,
  housing_type              text,
  house_condition           text,
  house_risk_detail         text,
  safety_features           text[] not null default '{}'::text[],
  accident_history          text,

  -- ---------- อื่น ๆ --------------------------------------------------------
  -- ฟิลด์เพิ่มเติมที่ผู้ดูแลกำหนดเอง: [{id,label,category,value,hidden}]
  custom_fields             jsonb not null default '[]'::jsonb,
  -- ข้อที่ "ซ่อนจากบุคคลภายนอก" ทีละข้อ (ค่าเริ่มต้น = ไม่ซ่อนอะไร)
  -- ดูค่าที่ใช้ได้ทั้งหมดใน HIDEABLE_FIELDS (src/lib/types.ts)
  hidden_fields              text[] not null default '{}'::text[],
  created_at                timestamptz not null default now(),
  updated_at                timestamptz not null default now()
);

-- อัปเดต updated_at อัตโนมัติ ------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger trg_elderly_updated_at
  before update on public.elderly
  for each row execute function public.set_updated_at();

-- ============================================================================
-- Row Level Security — ตาราง elderly
-- ============================================================================
alter table public.elderly enable row level security;

create policy "authenticated full access"
  on public.elderly for all
  to authenticated
  using (true) with check (true);

-- anon: ไม่มี policy = เข้าถึงตารางตรง ๆ ไม่ได้
revoke all on public.elderly from anon;
grant select, insert, update, delete on public.elderly to authenticated;
grant usage on sequence public.elderly_code_seq to authenticated;

-- ============================================================================
-- RPC เปิดดูข้อมูล "รายคน" สำหรับบุคคลภายนอก (ปลายทางของ QR)
--   - ต้องส่ง UUID ที่ถูกต้องเป๊ะ ๆ
--   - แต่ละข้อที่อยู่ใน hidden_fields จะถูกแทนที่ด้วย null / [] (ไม่ส่งข้อมูลจริงออกไป)
--   - custom_fields ส่งเฉพาะรายการที่ hidden = false
-- ============================================================================
create function public.get_elderly_public(p_id uuid)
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
      e.drug_allergy,
      e.food_allergy,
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

      case when 'bp_record' = any(e.hidden_fields) then '[]'::jsonb else coalesce((
        select jsonb_agg(elem order by ord)
        from jsonb_array_elements(e.bp_records) with ordinality as bp(elem, ord)
        where coalesce((elem ->> 'hidden')::boolean, false) = false
      ), '[]'::jsonb) end as bp_records,
      case when 'weight' = any(e.hidden_fields) then null else e.weight end as weight,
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

      case when 'house_location' = any(e.hidden_fields) then null else e.latitude end as latitude,
      case when 'house_location' = any(e.hidden_fields) then null else e.longitude end as longitude,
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

-- ============================================================================
-- Storage — bucket เก็บรูปโปรไฟล์ผู้สูงอายุ
-- ============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'elderly-photos', 'elderly-photos', true, 5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "elderly-photos public read"   on storage.objects;
drop policy if exists "elderly-photos auth insert"   on storage.objects;
drop policy if exists "elderly-photos auth update"   on storage.objects;
drop policy if exists "elderly-photos auth delete"   on storage.objects;

create policy "elderly-photos public read" on storage.objects
  for select using (bucket_id = 'elderly-photos');

create policy "elderly-photos auth insert" on storage.objects
  for insert to authenticated with check (bucket_id = 'elderly-photos');

create policy "elderly-photos auth update" on storage.objects
  for update to authenticated using (bucket_id = 'elderly-photos');

create policy "elderly-photos auth delete" on storage.objects
  for delete to authenticated using (bucket_id = 'elderly-photos');

-- ============================================================================
-- Auth (Admin)
--   1) Authentication > Providers > เปิด Email
--   2) Authentication > Sign In / Providers > ปิด "Allow new users to sign up"
--   3) Authentication > Users > Add user
-- ============================================================================
