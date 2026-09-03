# ระบบข้อมูลผู้สูงอายุ ต.สันมหาพน

เว็บแอปเก็บข้อมูลผู้สูงอายุรายบุคคล พร้อม **QR Code ประจำตัว** — สแกนแล้วเปิดหน้าข้อมูลของคนนั้นได้ทันที
ดีไซน์มินิมอล ตัวอักษรใหญ่ อ่านง่าย

**Tech stack:** Next.js 15 (App Router) · TypeScript · Tailwind CSS v4 · Supabase (PostgreSQL + Auth + Storage) · `qrcode.react`

**ความสามารถ**

- รูปโปรไฟล์: ใส่ลิงก์นอก หรืออัปโหลดไฟล์เข้า Supabase Storage (bucket `elderly-photos`)
- ผู้ดูแลสร้าง **หัวข้อข้อมูลเพิ่มเติมเอง** ได้ พร้อมเลือกหมวดหมู่ → หน้า public จัดกลุ่มตามหมวดหมู่ให้
- ผู้ดูแลเลือก **ซ่อนข้อมูลบางอย่างจากบุคคลภายนอก** ได้ (ข้อมูลที่ซ่อนไม่ถูกส่งออกจากฐานข้อมูลเลย ไม่ใช่แค่ซ่อนใน UI)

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

**3. Database + Storage** — ที่ Supabase → SQL Editor รัน [`supabase/schema.sql`](supabase/schema.sql) (ทีเดียวจบ):

- ⚠️ **DROP ตาราง `elderly` เดิมทิ้ง** แล้วสร้างใหม่ (UUID · `custom_fields` · `hidden_fields` · RLS · RPC)
- สร้าง bucket `elderly-photos` (public read / authenticated upload) + policies ให้อัตโนมัติ
- จากนั้นรัน [`supabase/seed.sql`](supabase/seed.sql) เพื่อใส่ข้อมูลตัวอย่าง 10 คน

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
├── components/                   ui, ElderlyTable, ElderlyForm, QrDialog, PublicProfile, Avatar
├── lib/
│   ├── types.ts                  ชนิดข้อมูล + ตัวช่วยแปลง
│   ├── data.ts                   อ่าน/เขียนตาราง elderly (server-only)
│   ├── actions.ts                Server Actions — save / delete / signOut (ตรวจ auth)
│   ├── site.ts                   สร้าง URL สำหรับ QR
│   └── supabase/                 client / server / middleware
└── middleware.ts                 refresh session + ป้องกัน /admin
supabase/
├── schema.sql                    ตาราง elderly (UUID) + RLS + RPC get_elderly_public + trigger
└── seed.sql                      ข้อมูลตัวอย่าง 10 คน
```

### Data model (`public.elderly`)

`id` (UUID, ใช้ใน URL/QR) · `code` ("001" สำหรับแสดงผล) · `full_name` · `age` · `gender` · `photo_url` (รูปโปรไฟล์ — ลิงก์ หรือ URL จาก Storage) · `phone` · `emergency_contact_name` · `emergency_contact_phone` · `address` · `blood_type` · `health_conditions` · `allergies` · `medications` · `notes` · `custom_fields` (jsonb: `[{id,label,category,value,hidden}]`) · `hidden_fields` (text[]: ฟิลด์มาตรฐานที่ซ่อนจาก public) · `created_at` · `updated_at`

> รูปโปรไฟล์ใช้ column เดียว (`photo_url`) — ทั้งลิงก์ภายนอกและไฟล์ที่อัปโหลด เก็บเป็น URL ที่ column นี้

### สิทธิ์การเข้าถึง (Access model)

|                                    | บุคคลภายนอก (anon)                                         | ผู้ดูแล (ล็อกอิน)                 |
| ---------------------------------- | ---------------------------------------------------------- | --------------------------------- |
| เปิดหน้าข้อมูล **รายคน** (จาก QR)  | ✅ ผ่าน RPC `get_elderly_public(uuid)` — ต้องรู้ UUID เป๊ะ | ✅                                |
| ดูรายชื่อทั้งหมด / ค้นตาราง        | ❌ (RLS ปฏิเสธ + ตัด grant)                                | ✅ `/admin`                       |
| เพิ่ม / แก้ไข / ลบ                 | ❌ (RLS + Server Action ตรวจ session)                      | ✅                                |
| เห็นฟิลด์ที่ผู้ดูแลตั้งเป็น "ซ่อน" | ❌ RPC ตัดออกก่อนส่ง (`allergies` / ชื่อ / อายุ แสดงเสมอ)  | ✅                                |
| อัปโหลดรูปเข้า Storage             | ❌                                                         | ✅ (bucket policy: authenticated) |
