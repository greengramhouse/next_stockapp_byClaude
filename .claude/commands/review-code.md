---
description: Review ไฟล์ที่ระบุ 5 ด้าน (correctness, convention, error handling, performance, security) แล้วสรุปเป็น ✅ / ⚠️ / ❌
argument-hint: @path/to/file.ts [@path/to/another.tsx]
---

Review โค้ดในไฟล์: **$ARGUMENTS**

ถ้าไม่ได้ระบุไฟล์มา ให้ถามก่อนว่าจะ review ไฟล์ไหน (ใช้ `@` นำหน้า path) แล้วหยุดรอคำตอบ

## เตรียมบริบทก่อน review

- อ่านไฟล์เป้าหมายให้ครบทั้งไฟล์ (ห้าม review จากชื่อไฟล์หรือบางส่วน)
- อ่าน @CLAUDE.md เพื่อยึด convention ของโปรเจกต์
- ถ้าไฟล์แตะ DB ให้เปิด @prisma/schema.prisma ประกอบด้วย
- ถ้าไฟล์ import อะไรที่ต้องรู้พฤติกรรม (เช่น `lib/prisma.ts`, `lib/auth.ts`, server action ที่ถูกเรียก) ให้เปิดอ่านของจริงก่อน **อย่าเดา**

## ตรวจ 5 ด้าน

**1. Correctness** — ตรรกะทำสิ่งที่ตั้งใจจริงไหม, edge case (ค่าว่าง/0/ติดลบ/รายการว่าง), off-by-one, race condition (การอัปเดตยอดสต็อกต้องอยู่ใน `prisma.$transaction` เดียวกับการสร้าง ledger และกันเบิกเกินแบบ atomic ตาม AC F3), state ที่ derive ผิด

**2. Convention** (ตาม CLAUDE.md)

- **ห้ามมี semicolon** ท้ายบรรทัดใน TS/TSX
- Mutation เป็น Server Action (`"use server"`) และคืน **`ActionResult`** — ห้ามโยน error ดิบขึ้น UI
- มี **`revalidatePath`** หลัง mutation สำเร็จ
- ถ้า model มี **`deletedAt`** → query ต้อง filter `deletedAt: null` และ delete ต้องเป็น soft-delete (ถ้าไฟล์ query model ที่มี `deletedAt` แล้วไม่ filter → เป็น ❌)
- DB เรียกผ่าน `import { prisma } from "@/lib/prisma"` เท่านั้น (ห้าม `new PrismaClient()`)
- TypeScript strict — ห้าม `any` / `@ts-ignore`
- UI ใช้ design token ห้าม hardcode สี hex, ข้อความผู้ใช้เป็นภาษาไทย
- หน้าใน `app/(app)/` ต้องไม่ครอบ `<AppShell>` ซ้ำ (layout ทำให้แล้ว)

**3. Error Handling** — จับ error ครบไหม (โดยเฉพาะ Prisma `P2002` unique ซ้ำ, `P2025` ไม่พบเรคอร์ด), ข้อความ error ที่ผู้ใช้เห็นบอกสาเหตุชัดและเป็นภาษาไทยไหม, มี catch เปล่าที่กลืน error ไหม, loading/pending state ครบไหม

**4. Performance** — N+1 query (loop แล้วยิง query ในลูป), `findMany` ที่ไม่ `select` เฉพาะ field ที่ใช้, การกรอง/นับที่ควรทำใน DB แต่ไปทำใน JS, `useMemo`/`key` ที่หายไปในลิสต์ใหญ่, `force-dynamic` ที่ใส่เกินจำเป็น

**5. Security** — input ที่ยังไม่ validate ฝั่ง server (ห้ามเชื่อ validation ฝั่ง client อย่างเดียว), server action / route handler ที่แตะข้อมูลผู้ใช้แล้วไม่เช็ค session ด้วย `auth.api.getSession()`, ข้อมูลอ่อนไหวรั่วออก client (password hash, token, `.env`), secret ที่ hardcode, การเชื่อ id จาก client โดยไม่ตรวจสิทธิ์

## รูปแบบผลลัพธ์

สรุปด้วยหนึ่งบรรทัดว่าไฟล์นี้โดยรวมเป็นอย่างไร แล้วแยกเป็น 3 กลุ่มนี้ (กลุ่มไหนไม่มีให้เขียนว่า "ไม่มี" — อย่าสร้างประเด็นปลอมมาเติมให้ครบ):

```markdown
### ❌ ต้องแก้ด่วน

- `path/file.ts:42` — <ปัญหา> · **ทำไม:** <พังยังไง/เคสไหน> · **แก้:** <วิธีแก้สั้น ๆ หรือโค้ดตัวอย่าง>

### ⚠️ ควรปรับ

- `path/file.ts:88` — <ปัญหา> · **ทำไม:** ... · **แก้:** ...

### ✅ ดีแล้ว

- <สิ่งที่ทำถูกและควรคงไว้ — ระบุให้เจาะจง ไม่ใช่คำชมลอย ๆ>
```

เกณฑ์จัดระดับ:

- **❌ ต้องแก้ด่วน** — บั๊กจริง, ข้อมูลเสียหาย, ช่องโหว่ security, ละเมิด AC ใน `docs/spec.md`
- **⚠️ ควรปรับ** — ทำงานได้แต่ผิด convention, เสี่ยงพังในอนาคต, performance ที่จะเป็นปัญหาเมื่อข้อมูลโต
- **✅ ดีแล้ว** — จุดที่ทำถูกตามหลักของโปรเจกต์

ทุกข้อต้องอ้าง `file:line` ที่เห็นจริงในไฟล์ **ห้ามรายงานปัญหาที่ไม่ได้ยืนยันจากโค้ดจริง** — ถ้าไม่แน่ใจให้บอกว่าไม่แน่ใจและต้องดูอะไรเพิ่ม

จบด้วยการถามว่าจะให้แก้ข้อไหนต่อ — **อย่าแก้ไฟล์เองโดยไม่ได้รับอนุญาต** คำสั่งนี้คือ review อย่างเดียว
