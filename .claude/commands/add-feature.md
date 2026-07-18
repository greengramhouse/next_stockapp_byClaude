---
description: วางแผนฟีเจอร์ใหม่จาก schema + spec แล้วเสนอ checklist ให้ยืนยันก่อนลงมือเขียนโค้ด
argument-hint: <คำอธิบายฟีเจอร์ที่ต้องการ>
---

เพิ่มฟีเจอร์ใหม่: **$ARGUMENTS**

ถ้าไม่ได้ระบุฟีเจอร์มา ให้ถามก่อนแล้วหยุดรอคำตอบ

## 1. วิเคราะห์ก่อน (ห้ามเขียนโค้ดในขั้นนี้)

อ่านทั้ง 3 ไฟล์ให้ครบก่อนเสมอ:

- @prisma/schema.prisma — model/field/relation/enum ที่มีอยู่จริง
- @CLAUDE.md — tech stack, convention, Prisma 7 gotchas, โครงสร้างโฟลเดอร์
- @docs/spec.md — ขอบเขต (§1), data model (§2), AC ของฟีเจอร์เดิม (§3), checklist phase (§4)

แล้วสรุปให้ผู้ใช้เห็นก่อนตัดสินใจ:

1. **กระทบ model ไหนบ้าง** — ต้องเพิ่ม model/field ใหม่ หรือใช้ของเดิมได้? ถ้าต้องแก้ `schema.prisma` ให้บอกชัดว่าแก้อะไร และต้องมี migration
2. **กระทบไฟล์ไหนบ้าง** — server actions, `lib/queries.ts`, หน้าใน `app/(app)/`, component, `lib/nav.ts` (ถ้ามีหน้าใหม่)
3. **ชนกับขอบเขตหรือ AC เดิมไหม** — โดยเฉพาะ:
   - ฟีเจอร์นี้อยู่ใน **Out of Scope** ของ spec §1 หรือเปล่า (เช่น roles/permissions, approval workflow, ERP) → ถ้าใช่ ต้องบอกผู้ใช้ตรง ๆ แล้วถามว่าจะขยายขอบเขต spec ด้วยไหม
   - ถ้าแตะสต็อก ต้องไม่ทำลาย AC ของ F2/F3 (อัปเดต `Product.quantity` + สร้าง `StockTransaction` ใน `prisma.$transaction` เดียวกัน, กันเบิกเกินแบบ atomic)
4. **ความเสี่ยง/สิ่งที่ยังไม่ชัด** — ถ้ามีจุดที่ตีความได้หลายแบบ ให้ถามก่อน อย่าเดา

## 2. เสนอ plan เป็น checklist แล้ว **รอการยืนยัน**

แสดงเป็น checklist ที่ตรวจสอบได้จริง เช่น:

```markdown
### Plan: <ชื่อฟีเจอร์>

**Data**

- [ ] เพิ่ม field `x` ใน model `Y` (`prisma/schema.prisma`) + `pnpm exec prisma migrate dev`

**Backend**

- [ ] server action `doSomething()` — คืน `ActionResult`, `revalidatePath(...)` หลังสำเร็จ
- [ ] query `getSomething()` ใน `lib/queries.ts`

**UI**

- [ ] หน้า `app/(app)/<feature>/page.tsx` (RSC + `force-dynamic`)
- [ ] component ใน `components/<feature>/`
- [ ] เพิ่มเมนูใน `lib/nav.ts` (`navGroups` + `pageMeta`)

**Docs**

- [ ] อัปเดต `docs/spec.md` — เพิ่มฟีเจอร์ + AC ใน §3, ติ๊ก checklist ใน §4, แก้ §2 ถ้า data model เปลี่ยน
- [ ] อัปเดต `CLAUDE.md` ถ้ามี convention/โครงสร้างใหม่

**ตรวจก่อนปิดงาน**

- [ ] `pnpm format` · `pnpm exec tsc --noEmit` · `pnpm lint` ผ่านทั้งหมด
- [ ] ทดสอบ flow จริงบน dev server (ไม่ใช่แค่ typecheck ผ่าน)
```

**หยุดรอให้ผู้ใช้ยืนยัน plan ก่อน** — ห้ามเริ่มแก้ไฟล์ใด ๆ จนกว่าผู้ใช้จะตอบตกลง ถ้าผู้ใช้ขอแก้ plan ให้ปรับแล้วเสนอใหม่

## 3. ลงมือทำตาม plan ที่ยืนยันแล้ว

ทำทีละข้อในกฎเหล่านี้:

- **ห้ามใส่ semicolon** ใน TS/TSX ทุกไฟล์ (Prettier `semi: false`)
- **TypeScript strict** — ห้าม `any`, ห้าม `@ts-ignore`, ห้าม non-null assertion (`!`) แบบมั่ว ๆ ถ้า type ไม่ตรงให้แก้ที่ต้นเหตุ
- Mutation ทุกอย่างต้องเป็น **Server Action** (`"use server"`) ที่คืน **`ActionResult`** (`{ ok: true } | { ok: false; error: string }` — ดูของจริงที่ `app/(app)/products/actions.ts` หรือ `lib/types.ts` ถ้าถูกย้ายไปแล้ว) ห้ามโยน error ดิบขึ้น UI และต้อง `revalidatePath` หลัง mutation สำเร็จ
- DB ผ่าน `import { prisma } from "@/lib/prisma"` เท่านั้น
- UI ใช้ design token / utility class เท่านั้น ห้าม hardcode สี hex
- ข้อความที่ผู้ใช้เห็นเป็นภาษาไทย

## 4. ปิดงาน

1. รัน `pnpm format` → `pnpm exec tsc --noEmit` → `pnpm lint` ต้องผ่านครบ
2. **อัปเดต `docs/spec.md` เสมอ** — ฟีเจอร์ใหม่ต้องมี AC ใน §3 และติ๊ก checklist ใน §4 (spec คือแหล่งความจริงของโปรเจกต์นี้ ถ้าโค้ดกับ spec ไม่ตรงกันถือว่างานยังไม่เสร็จ)
3. สรุปให้ผู้ใช้: ทำอะไรไปบ้าง, ทดสอบอะไรและผลเป็นอย่างไร, อะไรที่ยังค้าง
