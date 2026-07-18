# CLAUDE.md — StockApp

สมองของโปรเจกต์สำหรับ Claude Code และทีม อ่านไฟล์นี้ก่อนเริ่มงานเสมอ
ข้อกำหนดฉบับเต็มอยู่ที่ [`docs/spec.md`](docs/spec.md)

## ภาพรวม

**StockApp** = ระบบคลังสินค้าเบิกจ่ายภายในองค์กร — จัดการสินค้า, รับเข้า (Stock In), เบิกจ่าย (Stock Out) พร้อมกันเบิกเกิน, dashboard แจ้งเตือนใกล้หมด, ประวัติการเคลื่อนไหว, export CSV

ระบบ Auth (Better Auth: login / register / forgot-password / reset-password + guard ทุกหน้าด้วย proxy ของ Next.js 16) **ทำเสร็จแล้ว** ส่วน roles/permissions ยังอยู่นอกขอบเขต (ทุกบัญชีที่ล็อกอินแล้วมีสิทธิ์เท่ากัน)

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
components/auth/        # auth shell + ฟิลด์/ปุ่ม/กล่อง error ของหน้า auth
proxy.ts                # Next.js 16 proxy — guard ทุกหน้าที่ไม่ใช่หน้า auth
lib/
  prisma.ts             # Prisma Client singleton — import จากที่นี่เท่านั้น
  auth.ts               # Better Auth server (prismaAdapter) — import ที่ server เท่านั้น
  email.ts              # sendEmail() ผ่าน Nodemailer/SMTP + เทมเพลตอีเมลรีเซ็ตรหัสผ่าน
  auth-client.ts        # Better Auth client (signIn/signUp/signOut/useSession)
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
- **Auth:** `proxy.ts` เช็คแค่ว่ามี session cookie (optimistic) — หน้า/action ที่ต้องรู้ตัวตนจริงต้องเรียก `auth.api.getSession({ headers: await headers() })` เองที่ฝั่ง server (ทำแล้วใน `app/(app)/layout.tsx`)
- **ห้ามตั้ง `emailAndPassword.autoSignIn: false`** ใน `lib/auth.ts` — Better Auth จะสลับไปโหมดกัน email enumeration แล้วตอบ 200 พร้อม user ปลอมตอนสมัครด้วยอีเมลซ้ำ (ขัด AC F8) หน้า register จึง `signOut()` ทิ้ง session ที่สร้างอัตโนมัติแทน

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
- Auth ต้องมี `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `NEXT_PUBLIC_APP_URL` ใน `.env` ด้วย

## สถานะงาน

Phase 1 (Foundation) + Phase 2 (Core Features) เสร็จครบแล้ว (F1–F8) — ถัดไปคือ Phase 3 (Agentic Quality) ดู checklist ใน `docs/spec.md` §4

**Phase 2 ที่ทำเสร็จ (F1–F7):** หน้าแอปทั้งหมดอยู่ใน route group `app/(app)/` (dashboard, products, stock-in, stock-out, history, reports, users, profile, settings), shell + sidebar/topbar/dark-mode อยู่ใน `components/app/`, server actions อยู่ที่ `app/(app)/products/actions.ts` (CRUD) และ `app/(app)/stock/actions.ts` (รับเข้า/เบิกจ่าย atomic + กันเบิกเกิน), CSV export ที่ `app/api/export/{products,history}/route.ts`, slash commands ที่ `.claude/commands/`. UI ยึดตาม design ใน `project-ui/` (ธีมชมพู Green Gram, ฟอนต์ Inter+Anuphan)

**F8 — Auth (เสร็จแล้ว):** หน้า login / register / forgot-password / reset-password อยู่ใน route group `app/(auth)/` (เลย์เอาต์แผงชมพู 2 คอลัมน์ที่ `components/auth/auth-shell.tsx`), route handler ที่ `app/api/auth/[...all]/route.ts`, guard ที่ `proxy.ts` + เช็ค session จริงอีกชั้นใน `app/(app)/layout.tsx`, ปุ่มออกจากระบบอยู่ใน `components/app/user-menu.tsx`. อีเมลรีเซ็ตรหัสผ่านส่งจริงผ่าน `lib/email.ts` (Nodemailer + SMTP) — ถ้าไม่ได้ตั้ง `SMTP_*` ใน `.env` จะ log ลิงก์ออก console แทน (โหมด dev)

**หน้าเสริมที่ต่อข้อมูลจริงแล้ว:** `/reports` (มูลค่าตามหมวดหมู่, กราฟ 7 วัน, เบิกมากสุด 30 วัน, สินค้าใกล้หมด, ปุ่ม export CSV), `/users` (รายชื่อบัญชีจริงจากตาราง `user` — อ่านอย่างเดียว ไม่มี CRUD เพราะยังไม่มี role), `/settings` (โหมดมืด, เปิด/ปิด badge ใกล้หมด, จำนวนแถวต่อหน้าเริ่มต้น — เก็บใน localStorage ผ่าน `components/app/use-settings.ts` ไม่ผูกกับบัญชี)

`/profile` ต่อ session จริงแล้ว — แก้ชื่อผ่าน `authClient.updateUser()` และเปลี่ยนรหัสผ่านผ่าน `authClient.changePassword()` (ต้องกรอกรหัสเดิม, `revokeOtherSessions: true` เตะอุปกรณ์อื่นออก) อีเมลแก้ไม่ได้ (ยังไม่มี flow ยืนยันอีเมล)
