-- ============================================================================
-- ระบบข้อมูลผู้สูงอายุ ต.สันมหาพน — Supabase schema (UUID + RLS ล็อกสิทธิ์)
-- รันไฟล์นี้ทั้งหมดใน Supabase Dashboard > SQL Editor
--
-- ⚠️ ไฟล์นี้จะ DROP ตาราง elderly เดิมทิ้ง (ล้างข้อมูลเก่า) แล้วสร้างใหม่
--    หลังรันเสร็จให้รัน supabase/seed.sql เพื่อใส่ข้อมูลตัวอย่าง 10 คน
--
-- สรุปสิทธิ์ (Access model):
--   • บุคคลภายนอก (anon)  : เปิดดูได้ "ทีละคน" ผ่านฟังก์ชัน get_elderly_public()
--                            โดยต้องรู้ UUID ที่ถูกต้อง (ได้จากการสแกน QR เท่านั้น)
--                            → อ่านตารางตรง ๆ / ดูรายชื่อทั้งหมด / เพิ่ม-แก้-ลบ = ไม่ได้
--   • ผู้ดูแล (authenticated): เข้าถึงได้ทุกอย่าง (list / view / create / update / delete)
-- ============================================================================

drop table if exists public.elderly cascade;
drop sequence if exists public.elderly_code_seq;
drop function if exists public.get_elderly_public(uuid);

-- เลขลำดับสำหรับ "รหัสสั้น" ที่คนอ่านง่าย (001, 002, ...) — แยกจาก UUID
create sequence public.elderly_code_seq;

create table public.elderly (
  -- รหัสจริง: UUID สุ่ม เดายาก ใช้ใน URL / QR
  id                        uuid primary key default gen_random_uuid(),
  -- รหัสสั้นสำหรับแสดงในตารางผู้ดูแล (ไม่ใช้ใน URL)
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
-- Row Level Security
-- ============================================================================
alter table public.elderly enable row level security;

-- ผู้ดูแล (ล็อกอินแล้ว) — ทำได้ทุกอย่าง
create policy "authenticated full access"
  on public.elderly for all
  to authenticated
  using (true) with check (true);

-- บุคคลภายนอก (anon) — ไม่มี policy = เข้าถึงตารางตรง ๆ ไม่ได้เลย
-- (ตัดสิทธิ์ระดับ table ออกด้วยเพื่อความชัดเจน)
revoke all on public.elderly from anon;

grant select, insert, update, delete on public.elderly to authenticated;
grant usage on sequence public.elderly_code_seq to authenticated;

-- ============================================================================
-- ฟังก์ชันเปิดดูข้อมูล "รายคน" สำหรับบุคคลภายนอก (ปลายทางของ QR)
--   - ต้องส่ง UUID ที่ถูกต้องเป๊ะ ๆ เท่านั้นถึงจะได้ข้อมูลกลับ
--   - เดา/ไล่ดูทั้งหมดไม่ได้ เพราะ UUID สุ่มและไม่มีทางลิสต์
-- ============================================================================
create function public.get_elderly_public(p_id uuid)
returns setof public.elderly
language sql
stable
security definer
set search_path = ''
as $$
  select * from public.elderly where id = p_id;
$$;

grant execute on function public.get_elderly_public(uuid) to anon, authenticated;

-- ============================================================================
-- หมายเหตุเรื่อง Auth (Admin)
--   1) Authentication > Providers > เปิด Email
--   2) Authentication > Sign In / Providers > ปิด "Allow new users to sign up"
--   3) Authentication > Users > Add user  (สร้างบัญชีผู้ดูแลด้วยมือ)
-- ============================================================================
