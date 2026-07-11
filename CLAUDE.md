# CLAUDE.md — StockApp

สมองของโปรเจกต์สำหรับ Claude Code และทีม อ่านไฟล์นี้ก่อนเริ่มงานเสมอ
ข้อกำหนดฉบับเต็มอยู่ที่ [`docs/spec.md`](docs/spec.md)

## ภาพรวม

**StockApp** = ระบบคลังสินค้าเบิกจ่ายภายในองค์กร (ไม่มี login) — จัดการสินค้า, รับเข้า (Stock In), เบิกจ่าย (Stock Out) พร้อมกันเบิกเกิน, dashboard แจ้งเตือนใกล้หมด, ประวัติการเคลื่อนไหว, export CSV

## Tech Stack

| ส่วน            | ใช้                                           | หมายเหตุสำคัญ                                                        |
| --------------- | --------------------------------------------- | -------------------------------------------------------------------- |
| Framework       | **Next.js 16** (App Router, Turbopack)        | ไม่มี `src/` — โค้ดแอปอยู่ที่ `app/`                                 |
| ภาษา            | **TypeScript 5** (strict)                     |                                                                      |
| DB ORM          | **Prisma 7** + PostgreSQL                     | ต่างจาก v6 เยอะ — ดูหัวข้อ "Prisma 7 gotchas"                        |
| DB driver       | `@prisma/adapter-pg` + `pg`                   | Prisma 7 ตัด Rust engine ออกจาก runtime ต้องใช้ driver adapter       |
| Styling         | **Tailwind CSS v4**                           | config อยู่ใน `app/globals.css` (`@theme`) ไม่มี `tailwind.config.*` |
| UI              | **shadcn/ui** (preset `nova`, base **radix**) | เพิ่ม component ด้วย `pnpm dlx shadcn@latest add <name>`             |
| Icons           | `lucide-react`                                |                                                                      |
| Package manager | **pnpm 11**                                   |                                                                      |

## คำสั่งที่ใช้บ่อย

```bash
pnpm dev                       # รัน dev server (Turbopack)
pnpm build                     # production build
pnpm format                    # จัดรูปแบบทั้งโปรเจกต์ (Prettier)
pnpm format:check              # ตรวจ format (ใช้ใน CI)
pnpm lint                      # ESLint

pnpm db:seed                   # seed ข้อมูลตัวอย่าง (SKU-1001..1007) — idempotent
pnpm exec prisma migrate dev   # สร้าง+apply migration ใหม่หลังแก้ schema
pnpm exec prisma generate      # regenerate client ไป src/generated/prisma
pnpm exec prisma studio        # เปิด GUI ดูข้อมูล

pnpm dlx shadcn@latest add button   # เพิ่ม shadcn component
```

## โครงสร้างโฟลเดอร์

```
app/                    # Next.js App Router (pages, layouts, route handlers)
components/ui/          # shadcn/ui components
lib/
  prisma.ts             # Prisma Client singleton — import จากที่นี่เท่านั้น
  utils.ts              # cn() helper
prisma/
  schema.prisma         # data model
  migrations/           # migration history (commit ด้วย)
  seed.ts               # สคริปต์ seed
src/generated/prisma/   # Prisma Client ที่ generate (gitignored — อย่าแก้มือ)
prisma.config.ts        # config ของ Prisma 7 (โหลด .env, ชี้ migrations)
docs/spec.md            # ข้อกำหนดฉบับเต็ม + checklist
```

## Conventions (ต้องทำตาม)

- **ห้ามใส่ semicolon ใน TS/JS ทุกไฟล์** — Prettier (`semi: false`) บังคับใช้ รัน`pnpm format` ก่อน commit
- ใช้ DB ผ่าน **`import { prisma } from "@/lib/prisma"`** เท่านั้น อย่าสร้าง `new PrismaClient()` เอง (กัน connection ซ้ำตอน hot-reload)
- Import type/enum จาก generated client: **`@/src/generated/prisma/client`** (เช่น `PrismaClient`) หรือ `.../enums`
- Path alias: **`@/*` → root** (เช่น `@/components/ui/button`, `@/lib/utils`)
- ทุกการเคลื่อนไหวสต็อกต้องอัปเดต `Product.quantity` + สร้าง `StockTransaction` **ใน `prisma.$transaction` เดียวกัน** (atomic)
- **Stock Out** ต้องกันเบิกเกินแบบ atomic (เช็ค `quantity` แล้วหักภายใน transaction เดียว) — ดู AC ใน spec F3

## Data Model (ย่อ)

- **Product** (`@@map("products")`): `id` Int autoincrement, `sku` unique, `name`, `category`, `unit`, `quantity` (default 0), `reorderPoint` (default 10), `price` Int (default 0), timestamps
- **StockTransaction** (`@@map("stock_transactions")`): `id`, `productId` (FK, `onDelete: Cascade`), `type` enum `IN|OUT`, `quantity` (บวกเสมอ), `note?`, `createdAt`
- **ใกล้หมด** = `quantity <= reorderPoint`
- `price` เป็น **Int** (จำนวนเต็ม ไม่มีทศนิยม), มูลค่าสต็อก = Σ `quantity × price`

## Prisma 7 gotchas (สำคัญ — ต่างจาก v6)

- Generator เป็น **`prisma-client`** (ไม่ใช่ `prisma-client-js`) generate เป็น **TypeScript** ไปที่ `src/generated/prisma` (ไม่ใช่ `node_modules`)
- **`url` ห้ามอยู่ใน `datasource` ของ schema** — connection string อยู่ใน `prisma.config.ts` (โหลดจาก `.env` ผ่าน `dotenv`)
- **Runtime ต้องส่ง driver adapter** เข้า `new PrismaClient({ adapter })` — ดู `lib/prisma.ts`
- หลังแก้ `schema.prisma` ต้อง `prisma migrate dev` (หรือ `prisma generate`) เพื่อ sync client เสมอ
- generated client ถูก gitignore → หลัง clone/CI ต้อง `prisma generate` ก่อน build/typecheck

## Database

- Dev: PostgreSQL ใน Docker ที่ **`localhost:5434`** (map `5434:5432`), user `stockuser` / db `stockdb`
- ตั้งค่าใน `.env` (`DATABASE_URL`) — คัดลอกจาก `.env.example` (ไฟล์เดียวใน `.env*` ที่ commit)

## สถานะงาน

Phase 1 (Foundation) + Phase 2 (Core Features) เสร็จครบแล้ว — ถัดไปคือ Phase 3 (Agentic Quality) ดู checklist ใน `docs/spec.md` §4

**Phase 2 ที่ทำเสร็จ (F1–F6):** หน้าแอปทั้งหมดอยู่ใน route group `app/(app)/` (dashboard, products, stock-in, stock-out, history, reports, users, profile, settings), shell + sidebar/topbar/dark-mode อยู่ใน `components/app/`, server actions อยู่ที่ `app/(app)/products/actions.ts` (CRUD) และ `app/(app)/stock/actions.ts` (รับเข้า/เบิกจ่าย atomic + กันเบิกเกิน), CSV export ที่ `app/api/export/{products,history}/route.ts`, slash commands ที่ `.claude/commands/`. UI ยึดตาม design ใน `project-ui/` (ธีมชมพู Green Gram, ฟอนต์ Inter+Anuphan). หน้า users/profile/settings เป็น UI เสริมนอกขอบเขต MVP (ระบบไม่มี login)
