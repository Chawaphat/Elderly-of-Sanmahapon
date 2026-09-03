-- ============================================================================
-- ระบบข้อมูลผู้สูงอายุ ต.สันมหาพน — Supabase schema
-- รันไฟล์นี้ทั้งหมดใน Supabase Dashboard > SQL Editor (รันทีเดียวจบ)
--
-- ⚠️ ไฟล์นี้ DROP ตาราง elderly เดิมทิ้ง แล้วสร้างใหม่
--    หลังรันเสร็จให้รัน supabase/seed.sql เพื่อใส่ข้อมูลตัวอย่าง 10 คน
--
-- สรุปสิทธิ์:
--   • บุคคลภายนอก (anon)   : ดูได้ "ทีละคน" ผ่าน RPC get_elderly_public(uuid) เท่านั้น
--                             (ต้องรู้ UUID จากการสแกน QR) และ "ฟิลด์ที่ผู้ดูแลตั้งให้ซ่อน
--                             จะไม่ถูกส่งกลับมาเลย" — ไม่ใช่แค่ซ่อนใน UI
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
  full_name                 text not null,
  age                       int  not null check (age >= 0 and age <= 130),
  gender                    text not null check (gender in ('ชาย', 'หญิง', 'อื่น ๆ')),
  photo_url                 text,
  phone                     text not null,
  emergency_contact_name    text,
  emergency_contact_phone   text,
  address                   text not null,
  blood_type                text not null default 'ไม่ทราบ'
                              check (blood_type in ('A', 'B', 'AB', 'O', 'ไม่ทราบ')),
  health_conditions         text not null default '',
  allergies                 text not null default 'ไม่มี',
  medications               text,
  notes                     text,
  -- ฟิลด์เพิ่มเติมที่ผู้ดูแลกำหนดเอง: [{id,label,category,value,hidden}]
  custom_fields             jsonb not null default '[]'::jsonb,
  -- รายชื่อฟิลด์มาตรฐานที่ "ซ่อนจากบุคคลภายนอก"
  -- ค่าที่ใช้ได้: phone, emergency_contact, address, health_conditions, medications, notes
  hidden_fields             text[] not null default '{}'::text[],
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
--   - ฟิลด์ที่อยู่ใน hidden_fields จะถูกแทนที่ด้วย null (ไม่ส่งข้อมูลจริงออกไป)
--   - custom_fields ส่งเฉพาะรายการที่ hidden = false
-- ============================================================================
create function public.get_elderly_public(p_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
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
    'phone', case when 'phone' = any(e.hidden_fields)
      then null else e.phone end,
    'emergency_contact_name', case when 'emergency_contact' = any(e.hidden_fields)
      then null else e.emergency_contact_name end,
    'emergency_contact_phone', case when 'emergency_contact' = any(e.hidden_fields)
      then null else e.emergency_contact_phone end,
    'address', case when 'address' = any(e.hidden_fields)
      then null else e.address end,
    'health_conditions', case when 'health_conditions' = any(e.hidden_fields)
      then null else e.health_conditions end,
    'medications', case when 'medications' = any(e.hidden_fields)
      then null else e.medications end,
    'notes', case when 'notes' = any(e.hidden_fields)
      then null else e.notes end,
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
