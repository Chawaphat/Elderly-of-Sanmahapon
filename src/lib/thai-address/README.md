# ฐานข้อมูล จังหวัด / อำเภอ / ตำบล / รหัสไปรษณีย์

ข้อมูลนิ่ง (static) ฝังไว้ในโปรเจกต์ ไม่ต้องเรียก API ภายนอกตอนใช้งานจริง

**ที่มา:** `raw_database.json` จาก [earthchie/jquery.Thailand.js](https://github.com/earthchie/jquery.Thailand.js)
(ต้นทางเดียวกับที่ [Sellsuki/thai-address-database](https://github.com/Sellsuki/thai-address-database) ใช้ — repo หลังบีบอัดข้อมูลเป็นรูปแบบพิเศษสำหรับ fuzzy-search
ฝั่ง client จนดึงกลับมาใช้ตรง ๆ ไม่ได้ เลยดึงจากข้อมูลดิบต้นทางแทน) สัญญาอนุญาต WTFPL (ใช้ได้อิสระ)

**การประมวลผลก่อนใช้งาน** (ดูสคริปต์ที่ใช้แปลงได้จาก git history ถ้าต้องอัปเดตในอนาคต):

1. จัดกลุ่มใหม่เป็น 3 ตาราง `provinces.json` (77 แถว) → `amphoes.json` (928 แถว) → `tambons.json` (7,475 แถว)
   โดย "province → amphoe → tambon" อ้างอิงกันด้วย `code` ที่สร้างขึ้นเอง (ไม่ใช่รหัสราชการ) เพื่อความเรียบง่ายและไม่ชนกัน
2. แก้ข้อมูลต้นทางที่ผิด/ขาดหาย 2 จุดที่เจอระหว่างตรวจ: อำเภอ/ตำบลของจังหวัดบึงกาฬและกัลยาณิวัฒนา (เชียงใหม่)
   ที่ต้นทางไม่มีรหัสอำเภอ (เพราะเป็นจังหวัด/อำเภอที่ตั้งใหม่ทีหลังฐานข้อมูลเดิม) และตำบล "ท่าแฝก" จ.อุตรดิตถ์
   ที่ผูกกับอำเภอผิด — ตรวจสอบแล้วว่าปัจจุบันแบ่งกลุ่มถูกต้องครบทั้ง 77 จังหวัด

**รูปแบบข้อมูล:**

```ts
// provinces.json
{ code: string; name: string }[]

// amphoes.json
{ code: string; name: string; provinceCode: string }[]

// tambons.json
{ code: string; name: string; amphoeCode: string; zipcode: string }[]
```

ใช้งานผ่าน [`../thai-address.ts`](../thai-address.ts) — โหลดแบบ dynamic import เฉพาะตอนฟอร์มที่อยู่ถูก mount
(ไฟล์รวมกันหนักประมาณ 750KB ไม่ต้องการให้โหลดในทุกหน้า)
