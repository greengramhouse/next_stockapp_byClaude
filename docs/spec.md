# StockApp — เอกสารข้อกำหนดระบบ (Specification)

> ระบบคลังสินค้าเบิกจ่าย · Next.js 16 (App Router) + TypeScript + Prisma + PostgreSQL + Tailwind CSS v4 + shadcn/ui · pnpm

---

## 1. ภาพรวมระบบ (System Overview)

**StockApp** คือระบบจัดการคลังสินค้าเบิกจ่ายสำหรับใช้งานภายในองค์กร/ทีมเล็ก มีหน้าที่หลักในการติดตามจำนวนสินค้าคงคลัง บันทึกการรับเข้า–เบิกจ่าย และแจ้งเตือนเมื่อสินค้าใกล้หมด

**ขอบเขต (Scope):**

- จัดการข้อมูลสินค้า (CRUD) พร้อมรหัส SKU ที่ไม่ซ้ำ
- บันทึกรายการรับสินค้าเข้าคลัง (Stock In)
- บันทึกการเบิกจ่ายสินค้า (Stock Out) พร้อม**กันเบิกเกินจำนวนที่มีในสต็อก**
- Dashboard สรุปภาพรวมสต็อก + แจ้งเตือนสินค้าใกล้หมด
- ประวัติการเคลื่อนไหว, ค้นหา/กรอง, Export CSV
- ระบบยืนยันตัวตน (Auth) ด้วย **Better Auth**: register / login / forgot-password / reset-password และ **guard ทุกหน้าด้วย proxy (Next.js 16)** — ผู้ใช้ที่ล็อกอินแล้วมีสิทธิ์เท่ากันทุกคน

**นอกขอบเขต (Out of Scope) สำหรับ MVP:**

- การแยกสิทธิ์ผู้ใช้ (roles / permissions) — ทุกบัญชีที่ล็อกอินแล้วเข้าถึงได้ทุกฟีเจอร์เท่ากัน
- ระบบอนุมัติเบิกจ่าย (approval workflow) หลายขั้น
- การเชื่อมต่อระบบบัญชี/ERP ภายนอก

**ผู้ใช้งาน:** พนักงานคลัง — ต้องล็อกอินก่อนใช้งาน ทุกบัญชีมีสิทธิ์เท่ากัน (ยังไม่มีการแยก role)

---

## 2. Data Model

### Product

> ตาราง: `products` (`@@map`)

| Field          | Type                | หมายเหตุ                                         |
| -------------- | ------------------- | ------------------------------------------------ |
| `id`           | Int (autoincrement) | Primary Key                                      |
| `sku`          | String              | **Unique** — รหัสสินค้า                          |
| `name`         | String              | ชื่อสินค้า                                       |
| `category`     | String              | หมวดหมู่                                         |
| `unit`         | String              | หน่วยนับ (ชิ้น / กล่อง / แพ็ค)                   |
| `quantity`     | Int                 | จำนวนคงเหลือปัจจุบัน (default 0)                 |
| `reorderPoint` | Int                 | จุดแจ้งเตือนใกล้หมด (กำหนดต่อสินค้า, default 10) |
| `price`        | Int                 | ราคา/ต้นทุน (จำนวนเต็ม, default 0)               |
| `createdAt`    | DateTime            | default now()                                    |
| `updatedAt`    | DateTime            | @updatedAt                                       |

### StockTransaction

> ตาราง: `stock_transactions` (`@@map`)

| Field       | Type                | หมายเหตุ                           |
| ----------- | ------------------- | ---------------------------------- |
| `id`        | Int (autoincrement) | Primary Key                        |
| `productId` | Int                 | FK → Product (`onDelete: Cascade`) |
| `type`      | `TransactionType`   | enum `{ IN, OUT }`                 |
| `quantity`  | Int                 | จำนวนที่เคลื่อนไหว (บวกเสมอ)       |
| `note`      | String?             | หมายเหตุ/เอกสารอ้างอิง (optional)  |
| `createdAt` | DateTime            | default now()                      |

### enum

```prisma
enum TransactionType {
  IN
  OUT
}
```

### Prisma schema (ร่าง)

```prisma
generator client {
  provider            = "prisma-client"
  output              = "../src/generated/prisma"
  runtime             = "nodejs"
  moduleFormat        = "esm"
  importFileExtension = "ts"
}

datasource db {
  provider = "postgresql"
  // connection string อยู่ใน prisma.config.ts (Prisma 7 ย้าย url ออกจาก schema)
}

enum TransactionType {
  IN
  OUT
}

model Product {
  id           Int                @id @default(autoincrement())
  sku          String             @unique
  name         String
  category     String
  unit         String
  quantity     Int                @default(0)
  reorderPoint Int                @default(10)
  price        Int                @default(0)
  createdAt    DateTime           @default(now())
  updatedAt    DateTime           @updatedAt
  transactions StockTransaction[]

  @@map("products")
}

model StockTransaction {
  id        Int             @id @default(autoincrement())
  productId Int
  type      TransactionType
  quantity  Int
  note      String?
  createdAt DateTime        @default(now())
  product   Product         @relation(fields: [productId], references: [id], onDelete: Cascade)

  @@map("stock_transactions")
}
```

**หลักการออกแบบ:** เก็บ `quantity` ปัจจุบันบน Product (denormalized สำหรับอ่านเร็ว) ควบคู่กับ `StockTransaction` เป็น ledger ที่เปลี่ยนแปลงไม่ได้ (immutable) — ทุกการเคลื่อนไหวต้องอัปเดตทั้งสองใน `prisma.$transaction` เดียวกัน

> หมายเหตุ: relation ใช้ `onDelete: Cascade` — การลบ `Product` จะลบ `StockTransaction` ของสินค้านั้นทิ้งด้วย (ledger คงอยู่ตราบที่สินค้ายังไม่ถูกลบ)

> หมายเหตุ (Auth): model ฝั่งยืนยันตัวตน (`user` / `session` / `account` / `verification`) จะถูกเพิ่มโดย Better Auth ตอนลงมือทำ F8 — ยังไม่กำหนดไว้ใน spec รอบนี้

---

## 3. ฟีเจอร์ทั้งหมด + Acceptance Criteria

### F1 — จัดการสินค้า (Product CRUD)

- [x] เพิ่มสินค้าใหม่ได้ครบทุก field
- [x] **AC:** ถ้ากรอก SKU ซ้ำกับที่มีอยู่ → ระบบปฏิเสธและแสดง error ชัดเจน
- [x] แก้ไข/ลบสินค้าได้
- [x] **AC:** ราคา (`price`) และ `quantity`, `reorderPoint` ต้องเป็นค่าที่ไม่ติดลบ
- [x] ค้นหาสินค้าจากชื่อ/SKU และกรองตามหมวดหมู่ได้

### F2 — รับสินค้าเข้าคลัง (Stock In)

- [x] เลือกสินค้า ระบุจำนวน และหมายเหตุ แล้วบันทึกได้
- [x] **AC:** เมื่อบันทึก → `Product.quantity` เพิ่มขึ้นตามจำนวน และมี `StockTransaction (type=IN)` ถูกสร้าง (ภายใน transaction เดียว)
- [x] **AC:** จำนวนที่รับเข้าต้อง > 0

### F3 — เบิกจ่ายสินค้า (Stock Out)

- [x] เลือกสินค้า ระบุจำนวน แล้วเบิกได้
- [x] **AC:** ถ้าจำนวนที่เบิก > `quantity` ที่มี → **ปฏิเสธ** และแจ้งว่าของไม่พอ (ไม่มีการเปลี่ยนแปลงข้อมูลใด ๆ)
- [x] **AC:** การกันเบิกเกินทำแบบ atomic ด้วย `prisma.$transaction` — ป้องกัน race condition เมื่อเบิกพร้อมกัน
- [x] **AC:** เบิกสำเร็จ → `quantity` ลดลง + มี `StockTransaction (type=OUT)`

### F4 — Dashboard + แจ้งเตือนใกล้หมด

- [x] แสดงการ์ดสรุป: จำนวนสินค้าทั้งหมด, มูลค่าสต็อกรวม (Σ `quantity × price`), จำนวนรายการใกล้หมด
- [x] **AC:** สินค้าที่ `quantity <= reorderPoint` ต้องปรากฏในรายการ "ใกล้หมด" พร้อม badge เตือน
- [x] แสดงรายการเคลื่อนไหวล่าสุด

### F5 — ประวัติการเคลื่อนไหว (Transaction History)

- [x] แสดงรายการ StockTransaction ทั้งหมด เรียงตามเวลาล่าสุด
- [x] กรองตามสินค้า / ประเภท (IN/OUT) / ช่วงเวลาได้

### F6 — Export CSV

- [x] Export รายการสินค้า และประวัติการเคลื่อนไหวเป็นไฟล์ CSV (เปิดใน Excel ได้)

### F7 — Seed ข้อมูลตัวอย่าง

- [x] มีสคริปต์ seed สร้างสินค้า SKU-1001 ถึง SKU-1007 พร้อมข้อมูลเคลื่อนไหวตัวอย่าง

### F8 — ระบบยืนยันตัวตน (Auth — Better Auth)

- [x] สมัครสมาชิก (register) ด้วย email + password
- [x] **AC:** email ซ้ำกับบัญชีที่มีอยู่ → ปฏิเสธและแสดง error ชัดเจน (422 `USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL`)
- [x] เข้าสู่ระบบ (login) / ออกจากระบบ (logout)
- [x] ลืมรหัสผ่าน (forgot-password) → ส่งลิงก์รีเซ็ต + ตั้งรหัสผ่านใหม่ (reset-password)
- [x] **AC:** token รีเซ็ตรหัสผ่านมีวันหมดอายุ (1 ชม.) และใช้ได้ครั้งเดียว
- [x] **AC:** ทุกหน้าใน `app/(app)/` ถูก guard — ผู้ที่ยังไม่ล็อกอินถูก redirect ไปหน้า login (ใช้ proxy ของ Next.js 16)
- [x] **AC:** หน้า auth (login / register / forgot-password / reset-password) เข้าถึงได้โดยไม่ต้องล็อกอิน
- [x] **AC:** ยังไม่มีการแยก role — ทุกบัญชีที่ล็อกอินแล้วมีสิทธิ์เท่ากัน

> ข้อควรระวัง: **ห้ามตั้ง `emailAndPassword.autoSignIn: false`** ใน `lib/auth.ts` — Better Auth ≥1.6 จะสลับไปโหมดกัน email enumeration แล้วตอบ **200 พร้อม user ปลอม** เมื่อสมัครด้วยอีเมลซ้ำ (ไม่มีการสร้าง user จริง) ซึ่งขัดกับ AC ข้างต้น หน้า register จึงใช้ค่า default แล้ว `signOut()` ทิ้ง session ที่ Better Auth สร้างให้อัตโนมัติ ก่อนพาไป `/login`
>
> ลิงก์รีเซ็ตรหัสผ่านยังไม่ต่อ email provider จริง — dev mode จะ log ลิงก์ออก console (ดู `sendResetPassword` ใน `lib/auth.ts`)

---

## 4. แผนการพัฒนา (5 Phases)

### 🏗️ Phase 1 — Foundation (วันที่ 1)

- [x] ตั้งโปรเจกต์ Next.js 16 (App Router) + TypeScript ด้วย pnpm
- [x] ติดตั้ง & ตั้งค่า Tailwind CSS v4 + shadcn/ui
- [x] ติดตั้ง Prisma + สร้าง `schema.prisma` (Product, StockTransaction, enum `TransactionType{IN,OUT}`)
- [x] ตั้งค่า `.env` (`DATABASE_URL`) + เชื่อมต่อ PostgreSQL
- [x] สร้าง Prisma Client singleton (`lib/prisma.ts`)
- [x] รัน migration ครั้งแรก (`prisma migrate dev`)
- [x] เขียน `prisma/seed.ts` — Seed สินค้า **SKU-1001 ถึง SKU-1007** + ผูก `pnpm db:seed`
- [x] วาง `CLAUDE.md` (สมองของโปรเจกต์: tech stack, คำสั่ง, โครงสร้าง, convention)

### ⚙️ Phase 2 — Core Features (วันที่ 2)

- [x] CRUD สินค้าครบวงจร (Create / Read / Update / Delete) + validation (SKU ซ้ำ, ค่าติดลบ)
- [x] หน้ารายการสินค้า + ค้นหา/กรองหมวดหมู่
- [x] Stock In — เพิ่ม quantity + บันทึก transaction ใน `prisma.$transaction`
- [x] Stock Out — **กันเบิกเกินด้วย `prisma.$transaction`** (atomic guard)
- [x] Dashboard — การ์ดสรุป + รายการสินค้าใกล้หมด (`quantity <= reorderPoint`)
- [x] หน้าประวัติการเคลื่อนไหว + Export CSV
- [x] Custom Slash Commands สำหรับงานที่ทำบ่อย (เช่น `/add-product`, `/migrate`, `/seed`)
- [x] ระบบ Auth (Better Auth): login / register / forgot-password / reset-password + guard ทุกหน้าด้วย proxy (Next.js 16) — ดู F8

### 🤖 Phase 3 — Agentic Quality (วันที่ 3)

- [ ] Sub-agent: **code-reviewer** — ตรวจ diff หา bug/ปรับปรุงคุณภาพ
- [ ] Sub-agent: **test-writer** — เขียน test ครอบ business logic (โดยเฉพาะกันเบิกเกิน)
- [ ] Sub-agent: **security-auditor** — ตรวจช่องโหว่ (input validation, injection, secrets)
- [ ] MCP integration: **PostgreSQL MCP** — query DB ตรงจาก Claude Code
- [ ] MCP integration: **GitHub MCP** — จัดการ issue/PR
- [ ] Hooks: รัน **lint / format / test อัตโนมัติหลังแก้ไขโค้ด** (PostToolUse hook)

### 👥 Phase 4 — Team & Containerization (วันที่ 4)

- [ ] แชร์ `.claude/` config (agents, commands, hooks, settings) ผ่าน Git ให้ทีมใช้ร่วมกัน
- [ ] Git workflow: commit message convention (Conventional Commits)
- [ ] PR template + แนวทาง code review
- [ ] `Dockerfile` **multi-stage build** (ใช้ Next.js `output: 'standalone'`)
- [ ] `docker-compose.yml` (app + postgres)
- [ ] CI ด้วย **GitHub Actions**: build + push image ไป **ghcr.io**

### 🚀 Phase 5 — Production (วันที่ 5)

- [ ] Deploy บน **VPS Ubuntu**: SSH hardening (disable root/password login, key-only) + UFW firewall
- [ ] **Nginx reverse proxy** + HTTPS ด้วย **Let's Encrypt** (certbot auto-renew)
- [ ] CD อัตโนมัติ: pull image ใหม่ + **zero-downtime restart**
- [ ] Backup/Rollback strategy (pg_dump ตามกำหนด + rollback ไป image tag เดิม)
- [ ] Monitoring: **health check endpoint** + alert เมื่อระบบล่ม

---

## 5. สรุป Milestone

| Phase | โฟกัส            | ผลลัพธ์                             |
| ----- | ---------------- | ----------------------------------- |
| 1     | Foundation       | โปรเจกต์รันได้ + DB + seed พร้อม    |
| 2     | Core Features    | ฟีเจอร์หลักครบใช้งานจริง            |
| 3     | Agentic Quality  | อัตโนมัติด้าน quality/security      |
| 4     | Team & Container | ทำงานเป็นทีม + containerize + CI    |
| 5     | Production       | ขึ้น production พร้อม CD/monitoring |
