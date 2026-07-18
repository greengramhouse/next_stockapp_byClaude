---
description: สร้าง CRUD ครบชุด (server actions + zod + query + หน้า list + ฟอร์ม dialog) จาก Prisma model ตาม convention ของโปรเจกต์
argument-hint: <PrismaModelName>
---

สร้าง CRUD ครบชุดสำหรับ Prisma model: **$ARGUMENTS**

ถ้าไม่ได้ระบุชื่อ model มา ให้ถามก่อน แล้วหยุดรอคำตอบ

## 1. อ่านบริบทก่อนเขียนโค้ด (ห้ามข้าม)

- @prisma/schema.prisma — หา `model $ARGUMENTS` แล้วจดไว้: ชื่อ field, ชนิด, `?` (optional), `@unique`, `@default`, relation, `@@map`
  - ถ้าไม่เจอ model นี้ใน schema → บอกผู้ใช้แล้วหยุด อย่าเดา field เอง
  - เช็คว่ามี field `deletedAt` หรือไม่ → ตัวนี้ตัดสินว่าจะทำ soft-delete หรือ hard-delete
- @CLAUDE.md — convention, Prisma 7 gotchas, path alias
- `app/(app)/products/actions.ts` — ใช้เป็นต้นแบบของ server action
- `components/products/product-dialog.tsx` และ `components/products/products-client.tsx` — ใช้เป็นต้นแบบของฟอร์ม dialog + หน้า list

ตั้งชื่อ: `Model` = ชื่อ model ตาม schema (PascalCase), `model_lower` = ชื่อ kebab/lowercase สำหรับ path (เช่น `StockTransaction` → `stock-transaction`)

## 2. Preflight — สร้างของกลางที่ยังไม่มี

ตรวจก่อนว่ามีไฟล์/แพ็กเกจเหล่านี้หรือยัง ถ้ายังไม่มีให้สร้างในขั้นตอนนี้:

- **`lib/types.ts`** — ถ้ายังไม่มี ให้สร้างแล้วย้าย type กลางมาไว้ที่นี่:

  ```ts
  export type ActionResult = { ok: true } | { ok: false; error: string }
  ```

  แล้วแก้ `app/(app)/products/actions.ts` และ `app/(app)/stock/actions.ts` ให้ import จาก `@/lib/types` แทนการประกาศเอง (อย่าประกาศ `ActionResult` ซ้ำสองที่)

- **zod** — ถ้ายังไม่อยู่ใน `package.json` ให้ติดตั้ง: `pnpm add zod`
- **`lib/validations.ts`** — ถ้ายังไม่มีให้สร้างไฟล์เปล่าไว้รวม zod schema ของทุก model

## 3. ไฟล์ที่ต้องสร้าง/แก้

### 3.1 `lib/validations.ts` — เพิ่ม zod schema (ไม่ใช่เขียนทับไฟล์)

- ตั้งชื่อ `<model>Schema` และ export type ที่ infer จาก schema เป็น `<Model>Input`
- แปลง Prisma field → zod ให้ตรงชนิด: `Int` → `z.coerce.number().int()`, `String` → `z.string().min(1, "…")`, optional field → `.optional()`
- ค่าที่เป็นจำนวนนับ/ราคา ต้อง `.nonnegative()` เสมอ (ตาม AC ในโปรเจกต์)
- ข้อความ error เป็นภาษาไทย

### 3.2 `app/actions/<model_lower>.ts` — server actions

- ขึ้นต้นไฟล์ด้วย `"use server"`
- import `prisma` จาก `@/lib/prisma` เท่านั้น, `ActionResult` จาก `@/lib/types`, schema จาก `@/lib/validations`
- export: `create<Model>`, `update<Model>`, `delete<Model>` — ทุกตัวคืน `Promise<ActionResult>`
- ทุก action ต้อง:
  1. `parse` input ด้วย zod ก่อนแตะ DB → ถ้าไม่ผ่านคืน `{ ok: false, error: <ข้อความไทยจาก zod> }`
  2. เรียก Prisma ใน `try/catch` — จับ `P2002` (unique ซ้ำ) แล้วคืน error ที่บอกชัดว่า field ไหนซ้ำ ห้ามปล่อย error ดิบขึ้นหน้า UI
  3. `revalidatePath("/<model_lower>")` **หลัง mutation สำเร็จ** ก่อน return
- **delete**: ถ้า model มี `deletedAt` → soft-delete ด้วย `update({ data: { deletedAt: new Date() } })` **ห้าม** `delete()` จริง; ถ้าไม่มี `deletedAt` → `delete()` ตามปกติ
- ถ้า action นี้แตะยอดสต็อก ต้องอัปเดตยอด + สร้าง ledger ใน `prisma.$transaction` เดียวกัน (ดู `app/(app)/stock/actions.ts`)

### 3.3 `lib/queries.ts` — เพิ่ม read query (ไม่ใช่เขียนทับไฟล์)

- `get<Model>s()` คืนรายการเรียงตามที่เหมาะสม (ปกติ `createdAt: "desc"`)
- ถ้า model มี `deletedAt` → ทุก query ต้องมี `where: { deletedAt: null }` เสมอ
- `select` เฉพาะ field ที่หน้า UI ใช้จริง

### 3.4 `app/(app)/<model_lower>/page.tsx` — หน้า list (RSC)

- **ต้องอยู่ใน route group `(app)`** — `app/(app)/layout.tsx` เป็นคนใส่ `AppShell` + guard session ให้แล้ว ดังนั้น **ห้าม** import `<AppShell>` มาครอบซ้ำในหน้านี้ (ถ้าวางหน้าไว้นอก `(app)` จะไม่มีทั้ง shell และ auth guard)
- เป็น async server component: `export const dynamic = "force-dynamic"` แล้วเรียก query จาก `lib/queries.ts` ส่งเป็น prop ให้ client component
- เพิ่มรายการเมนูของหน้านี้ใน `lib/nav.ts` (ทั้ง `navGroups` และ `pageMeta`) ให้ topbar/sidebar รู้จัก

### 3.5 `components/<model_lower>/` — UI

- `<model_lower>-client.tsx` (`"use client"`) — ตาราง + ค้นหา/กรอง + ปุ่มเพิ่ม/แก้ไข/ลบ, ใช้ `usePagination` + `PaginationBar` จาก `@/components/app/pagination`, แจ้งผลด้วย `useToast` จาก `@/components/app/toast`
- `<model_lower>-dialog.tsx` (`"use client"`) — ฟอร์มเพิ่ม/แก้ไขใน `Dialog` ของ shadcn/ui, เรียก server action ผ่าน `useTransition`, แสดง error จาก `ActionResult` ในฟอร์ม (ไม่ใช่แค่ toast)
- ยืนยันก่อนลบเสมอ (dialog ยืนยัน)

## 4. กฎที่ห้ามละเมิด

- **ห้ามใส่ semicolon** ใน TS/TSX ทุกไฟล์ (Prettier `semi: false`)
- ใช้ **design token / utility class ของ Tailwind เท่านั้น** — ห้าม hardcode สี hex หรือ inline style สี (ใช้ `bg-primary`, `text-muted-foreground`, `bg-error-bg`, `gg-gradient` ฯลฯ ดูที่ `app/globals.css`)
- DB ต้องเรียกผ่าน `import { prisma } from "@/lib/prisma"` เท่านั้น ห้าม `new PrismaClient()`
- `revalidatePath` หลัง mutation ทุกครั้ง ไม่งั้นหน้า list จะค้างข้อมูลเก่า
- ข้อความที่ผู้ใช้เห็นเป็นภาษาไทย

## 5. ปิดงาน

1. `pnpm format` แล้ว `pnpm exec tsc --noEmit` และ `pnpm lint` ต้องผ่านทั้งหมด
2. ถ้าแก้ `schema.prisma` ด้วย ให้รัน `pnpm exec prisma migrate dev` (ดู `/migrate`)
3. สรุปให้ผู้ใช้: ไฟล์ที่สร้าง/แก้, ใช้ soft-delete หรือ hard-delete (พร้อมเหตุผลว่า model มี `deletedAt` หรือไม่), และสิ่งที่ยังต้องทำต่อด้วยมือ
