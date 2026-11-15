# ระบบข้อมูลผู้สูงอายุ ต.สันมหาพน

เว็บแอปเก็บข้อมูลผู้สูงอายุรายบุคคล พร้อม **QR Code ประจำตัว** — สแกนแล้วเปิดหน้าข้อมูลของคนนั้นได้ทันที
ดีไซน์มินิมอล ตัวอักษรใหญ่ อ่านง่าย

**Tech stack:** Next.js 15 (App Router) · TypeScript · Tailwind CSS v4 · Supabase (PostgreSQL + Auth + Storage) · `qrcode.react`

**ความสามารถ**

- ฟอร์มตรงตาม **"แบบสำรวจข้อมูลผู้สูงอายุ เทศบาลตำบลสันมหาพน"** ฉบับกระดาษ ครบ 33 ข้อ 5 ส่วน
  (ต้นฉบับมีเลขข้อซ้ำ 2 จุด — "6" ที่อยู่/โทรศัพท์ และ "20" อาชีพ/รายได้ — เรียงเลขใหม่ต่อเนื่อง 1-33 ให้แล้ว)
- ทุกฟิลด์แบบเลือก เป็น dropdown ที่ **พิมพ์คำตอบเองได้เสมอ** (เลือก "อื่น ๆ (ระบุเอง)")
- เลือกได้หลายข้อ: โรคประจำตัว (14) · แหล่งรายได้ (23) · กิจกรรม (26) · สมาชิกกลุ่ม (27) · ทักษะ (28) · ความปลอดภัยบ้าน (32) — เพิ่มตัวเลือกเองได้ไม่จำกัดทุกข้อ
- ข้อ 14 เมื่อเลือก "ไม่มีโรคประจำตัว" จะล้างตัวเลือกโรคอื่นและปิดการเลือกหรือเพิ่มโรคจนกว่าจะยกเลิกตัวเลือกนี้
- คำนำหน้าชื่อ (นาย/นาง/นางสาว/พิมพ์เอง) · วันเกิดเลือกวัน→เดือน→ปี พ.ศ. ทีละลำดับ (ไม่ใช่ปฏิทินป๊อปอัป)
- ที่อยู่แบบเลือกจังหวัด → อำเภอ → ตำบล (กรองตามลำดับ) → รหัสไปรษณีย์เติมอัตโนมัติ → หมู่ที่/บ้านเลขที่ กรอกเอง
  ใช้ฐานข้อมูล จ./อ./ต./รหัสไปรษณีย์ทั้งประเทศที่ฝังในโปรเจกต์ ไม่เรียก API ภายนอก (ดู [`src/lib/thai-address/README.md`](src/lib/thai-address/README.md))
- ข้อ 10 ผู้ดูแลหลัก ติ๊ก "เป็นคนเดียวกับผู้ติดต่อฉุกเฉิน" ได้ ไม่ต้องกรอกซ้ำ
- รูปโปรไฟล์: ใส่ลิงก์นอก หรืออัปโหลดไฟล์เข้า Supabase Storage (bucket `elderly-photos`)
- ผู้ดูแลสร้าง **หัวข้อข้อมูลเพิ่มเติมเอง** ได้ พร้อมเลือกหมวดหมู่ → หน้า public จัดกลุ่มตามหมวดหมู่ให้ (เลือกหมวดเดิมจะรวม ไม่สร้าง section ซ้ำ)
- ผู้ดูแลเลือก **ซ่อนข้อมูลจากบุคคลภายนอกได้ทีละข้อ** (ประมาณ 31 ข้อ ไม่ใช่รวมเป็นหมวดใหญ่) — ข้อมูลที่ซ่อนไม่ถูกส่งออกจากฐานข้อมูลเลย ไม่ใช่แค่ซ่อนใน UI · ชื่อ/อายุ/เพศ/กรุ๊ปเลือด/ประวัติแพ้ยา ไม่มีให้ซ่อน (แสดงเสมอเพื่อความปลอดภัย) · ข้อมูลด้านเศรษฐกิจ/สังคม/ที่อยู่อาศัย **ซ่อนจาก public โดยค่าเริ่มต้น** เพราะละเอียดอ่อน

---

## หน้าเว็บ

| เส้นทาง                           | รายละเอียด                                     | สิทธิ์                 |
| --------------------------------- | ---------------------------------------------- | ---------------------- |
| `/`                               | หน้าแรก                                        | ทุกคน                  |
| `/login`                          | เข้าสู่ระบบผู้ดูแล (Supabase Auth)             | ทุกคน                  |
| `/admin`                          | ตารางรายชื่อผู้สูงอายุ + เพิ่ม + QR + ดู/แก้ไข | ต้องล็อกอิน            |
| `/admin/new` · `/admin/[id]/edit` | ฟอร์มเพิ่ม / แก้ไข / ลบ                        | ต้องล็อกอิน            |
| `/elderly/[id]`                   | **หน้าข้อมูลสาธารณะ — ปลายทางของ QR Code**     | ทุกคน (อ่านอย่างเดียว) |

หน้า `/admin` ถูกป้องกันด้วย [`src/middleware.ts`](src/middleware.ts) — ถ้ายังไม่ล็อกอินจะถูกส่งไป `/login`
การเขียนข้อมูลทั้งหมดผ่าน Server Actions ([`src/lib/actions.ts`](src/lib/actions.ts)) ที่ตรวจ session ก่อนทุกครั้ง และมี RLS ที่ฐานข้อมูลอีกชั้น

---

## ตั้งค่า

**1. ติดตั้ง**

```bash
npm install
```

**2. Environment variables** — สร้าง `.env.local` (ดูตัวอย่าง [`.env.example`](.env.example))

```bash
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_xxxxxxxx   # publishable หรือ anon key ก็ได้
```

**3. Database + Storage** — ที่ Supabase → SQL Editor เลือกทางใดทางหนึ่ง:

- **ติดตั้งใหม่ (ยังไม่มีข้อมูล):** รัน [`supabase/schema.sql`](supabase/schema.sql) ทีเดียวจบ
  ⚠️ ไฟล์นี้ **DROP ตาราง `elderly` ทิ้ง** แล้วสร้างใหม่ครบทุกฟิลด์ล่าสุด (UUID · แบบสำรวจ 33 ข้อ · ที่อยู่แบบโครงสร้าง · `custom_fields` · `hidden_fields` ทีละข้อ · RLS · RPC)
  จากนั้นรัน [`supabase/seed.sql`](supabase/seed.sql) เพื่อใส่ข้อมูลตัวอย่าง 10 คน
- **มีข้อมูลอยู่แล้ว ไม่อยากลบ:** รันตามลำดับ (ข้ามไฟล์ที่เคยรันไปแล้ว)
  1. [`supabase/migrations/002_survey_fields.sql`](supabase/migrations/002_survey_fields.sql) — เพิ่มฟิลด์แบบสำรวจชุดแรก
  2. [`supabase/migrations/003_prefix_address_multiselect.sql`](supabase/migrations/003_prefix_address_multiselect.sql) — เพิ่มคำนำหน้าชื่อ, ที่อยู่แบบโครงสร้าง, ผู้ดูแลหลัก=คนเดียวกับข้อฉุกเฉิน, ทำ 2 ข้อให้เลือกได้หลายข้อ, เปลี่ยนการซ่อนข้อมูลเป็นทีละข้อ

  ทั้งสองไฟล์ `ALTER TABLE` เท่านั้น **ไม่ลบข้อมูลเดิม** — แต่ที่อยู่แบบข้อความเดิม (10 คนตัวอย่าง) ต้องเข้าไปกรอกใหม่ทีละคนผ่านฟอร์ม เพราะแยกเป็นช่องจังหวัด/อำเภอ/ตำบลอัตโนมัติจากข้อความอิสระไม่ได้แม่นยำพอ

(ถ้าเคยรัน `schema.sql` เวอร์ชันก่อนหน้ามาแล้ว — มี bucket `elderly-photos` อยู่แล้ว — ใช้ migration ต่อได้เลยไม่ต้องสร้าง bucket ซ้ำ)

**4. Auth (ผู้ดูแล)** — ที่ Supabase → Authentication:

- Providers → เปิด **Email**
- Sign In / Providers → ปิด **Allow new users to sign up** (กันคนนอกสมัคร)
- Users → **Add user** → สร้างบัญชีผู้ดูแลด้วยมือ

**5. รัน**

```bash
npm run dev
```

เปิด http://localhost:3000 → `/login` ด้วยบัญชีที่สร้างไว้

---

## Deploy บน Vercel

1. push ขึ้น GitHub
2. Vercel → **New Project** → เลือก repo (ตรวจเป็น Next.js อัตโนมัติ)
3. **Environment Variables** — ใส่ 3 ตัว:

   | ตัวแปร                          | ค่า                                          |
   | ------------------------------- | -------------------------------------------- |
   | `NEXT_PUBLIC_SITE_URL`          | โดเมนจริง เช่น `https://your-app.vercel.app` |
   | `NEXT_PUBLIC_SUPABASE_URL`      | `https://xxxxxxxx.supabase.co`               |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | publishable / anon key                       |

4. Deploy → QR ของแต่ละคนจะชี้ไป `https://your-app.vercel.app/elderly/<id>`
5. (ถ้าใช้ redirect ของ Supabase Auth ในอนาคต) เพิ่มโดเมน Vercel ใน Supabase → Authentication → URL Configuration

---

## โครงสร้าง

```
src/
├── app/
│   ├── page.tsx                  หน้าแรก
│   ├── login/page.tsx            เข้าสู่ระบบ (signInWithPassword)
│   ├── admin/                    Server Components — ตาราง / เพิ่ม / แก้ไข
│   └── elderly/[id]/page.tsx     หน้าข้อมูลสาธารณะ (ปลายทาง QR, SSR)
├── components/                   ui, ChoiceField, MultiChoiceField, PhotoField, CustomFieldsEditor,
│                                 AddressFields, BirthDateField, ElderlyTable, ElderlyForm, QrDialog,
│                                 PublicProfile, Avatar
├── lib/
│   ├── types.ts                  ชนิดข้อมูล (ฟิลด์แบบสำรวจครบ 33 ข้อ) + ตัวช่วยแปลง + HIDEABLE_FIELDS
│   ├── survey-options.ts         รายการตัวเลือกของทุกข้อ ตรงกับแบบฟอร์มกระดาษ
│   ├── address.ts                AddressParts type + formatAddress()
│   ├── thai-address.ts           โหลดฐานข้อมูลจังหวัด/อำเภอ/ตำบล (dynamic import)
│   ├── thai-address/             ข้อมูลจริง จ./อ./ต./รหัสไปรษณีย์ ทั้งประเทศ (77/928/7,475 แถว)
│   ├── data.ts                   อ่าน/เขียนตาราง elderly (server-only)
│   ├── actions.ts                Server Actions — save / delete / signOut (ตรวจ auth)
│   ├── upload.ts                 อัปโหลดรูปเข้า Supabase Storage (client)
│   ├── site.ts                   สร้าง URL สำหรับ QR
│   └── supabase/                 client / server / middleware
└── middleware.ts                 refresh session + ป้องกัน /admin
supabase/
├── schema.sql                    ตาราง elderly ฉบับเต็มล่าสุด (DROP+สร้างใหม่) + RLS + RPC + Storage — ใช้ตอนติดตั้งใหม่
├── seed.sql                      ข้อมูลตัวอย่าง 10 คน
└── migrations/
    ├── 002_survey_fields.sql               ALTER TABLE เพิ่มฟิลด์แบบสำรวจชุดแรก
    └── 003_prefix_address_multiselect.sql  ALTER TABLE: คำนำหน้าชื่อ, ที่อยู่โครงสร้าง, ซ่อนทีละข้อ ฯลฯ
```

> เวลาแก้ schema ในอนาคต ต้องอัปเดต 3 จุดให้ตรงกันเสมอ: ไฟล์ migration ใหม่ (additive) + `schema.sql` (fresh-install ให้ตรงสถานะล่าสุด) + `seed.sql`

### Data model (`public.elderly`)

**หลัก:** `id` (UUID, ใช้ใน URL/QR) · `code` ("001" สำหรับแสดงผล) · `title_prefix` · `photo_url` · `custom_fields` (jsonb: `[{id,label,category,value,hidden}]`) · `hidden_fields` (text[], ทีละข้อ) · `created_at` / `updated_at`

**ส่วนที่ 1 ข้อมูลทั่วไป:** `full_name` `age` `birth_date` `gender` `marital_status`
ที่อยู่แบบโครงสร้าง ×2 ชุด — `registered_house_no/moo/subdistrict/district/province/postal_code` (ตามทะเบียนบ้าน) และ `current_house_no/moo/subdistrict/district/province/postal_code` + `current_address_same_as_registered` (ปัจจุบัน)
`phone` `emergency_contact_name/relation/phone` `caregiver_same_as_emergency_contact` `caregiver_name/relation/phone` `disability_status` `disability_type` `has_disability_card` `disability_card_type`

**ส่วนที่ 2 สุขภาพ:** `blood_type` `chronic_diseases` (text[]) `allergies` `vision_status` `hearing_status` `mobility_status` `health_group` `healthcare_rights` `primary_hospital` `health_conditions` `medications` `notes`

**ส่วนที่ 3 เศรษฐกิจ:** `occupation` `income_source` (text[]) `career_support_need`

**ส่วนที่ 4 สังคม:** `social_participation` `activities` (text[]) `group_memberships` (text[]) `skills` (text[])

**ส่วนที่ 5 ที่อยู่อาศัย:** `living_with` `housing_type` `house_condition` `house_risk_detail` `safety_features` (text[]) `accident_history`

> ทุกฟิลด์แบบเลือกเก็บเป็น `text`/`text[]` ธรรมดา (ไม่มี CHECK constraint) เพื่อให้พิมพ์คำตอบนอกเหนือตัวเลือกได้เสมอ
> รูปโปรไฟล์ใช้ column เดียว (`photo_url`) — ทั้งลิงก์ภายนอกและไฟล์ที่อัปโหลด เก็บเป็น URL ที่ column นี้
> column `address` / `registered_address` (text ก้อนเดียว) จาก migration ก่อนหน้า **เลิกใช้แล้วแต่ยังไม่ได้ลบ** ถูกแทนที่ด้วยที่อยู่แบบโครงสร้างข้างบน

### สิทธิ์การเข้าถึง (Access model)

|                                     | บุคคลภายนอก (anon)                                          | ผู้ดูแล (ล็อกอิน)                 |
| ----------------------------------- | ------------------------------------------------------------ | ---------------------------------- |
| เปิดหน้าข้อมูล **รายคน** (จาก QR)   | ✅ ผ่าน RPC `get_elderly_public(uuid)` — ต้องรู้ UUID เป๊ะ    | ✅                                  |
| ดูรายชื่อทั้งหมด / ค้นตาราง         | ❌ (RLS ปฏิเสธ + ตัด grant)                                   | ✅ `/admin`                        |
| เพิ่ม / แก้ไข / ลบ                  | ❌ (RLS + Server Action ตรวจ session)                         | ✅                                  |
| เห็นข้อที่ผู้ดูแลตั้ง "ซ่อน"        | ❌ RPC ตัดออกก่อนส่งทีละข้อ (`allergies` / ชื่อ / อายุ / เพศ / กรุ๊ปเลือด แสดงเสมอ) | ✅ |
| อัปโหลดรูปเข้า Storage              | ❌                                                            | ✅ (bucket policy: authenticated)  |

**ซ่อนได้ทีละข้อ** (~31 ข้อ ดู `HIDEABLE_FIELDS` ใน [`src/lib/types.ts`](src/lib/types.ts)) — คีย์ตรงกับคำถามแต่ละข้อในฟอร์ม เช่น `birth_date`, `registered_address`, `emergency_contact`, `chronic_diseases`, `occupation` ฯลฯ คำถามที่มีหลายช่องกรอก (เช่น ที่อยู่ หรือผู้ติดต่อฉุกเฉิน) นับเป็น 1 สวิตช์ซ่อน/แสดง

**ค่าเริ่มต้น:** ข้อในส่วนที่ 3 / 4 / 5 ทั้งหมด (เศรษฐกิจ, สังคม, ที่อยู่อาศัยและความปลอดภัย) **ซ่อนจากบุคคลภายนอกไว้ก่อน** เพราะเป็นข้อมูลละเอียดอ่อน — ผู้ดูแลเปิดให้แสดงต่อรายคนได้ที่หน้าแก้ไข ส่วนอื่นแสดงตามปกติ
