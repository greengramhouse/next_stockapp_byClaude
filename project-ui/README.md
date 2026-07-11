# Handoff: Green Gram Stock — Design System & App UI

## Overview

UI design for **Green Gram Stock**, an internal stock/inventory management system (product CRUD, stock in/out with overdraw protection, dashboard, transaction history + CSV export) per `spec.md`. Designed to be built with **Next.js (App Router) + TypeScript + Prisma + PostgreSQL + Tailwind CSS v4 + shadcn/ui**.

## About the Design Files

The files in this bundle (`design-system.dc.html`, `stock-app.dc.html`) are **design references built in HTML** — interactive prototypes showing the intended look, layout, copy, and behavior. They are **not production code to copy directly** (they use inline styles and a custom runtime, not Tailwind/React components). The task is to **recreate these designs in the target Next.js + Tailwind + shadcn/ui codebase**, translating:

- Inline styles → Tailwind utility classes + a `tailwind.config` theme extension (tokens below)
- Hand-built buttons/inputs/badges/modals → shadcn/ui components (`Button`, `Input`, `Select`, `Dialog`, `Badge`, `Switch`, `Table`, `DropdownMenu`, `Sheet` for the mobile drawer, etc.) styled to match
- The custom SVG icon function → real `hugeicons-react` (or `@hugeicons/core-free-icons`) components using the **Stroke Rounded** style, mapped 1:1 via the name table below
- Client-side mock state (products/history arrays, stock form) → real data from Prisma via server actions/API routes per the data model in `spec.md`

Open both `.dc.html` files directly in a browser to click through the live prototype before implementing.

## Fidelity

**High-fidelity.** Colors, typography, spacing, icons, copy, and interaction states shown are final — recreate pixel-perfectly using the codebase's Tailwind/shadcn setup, not just as a rough guide.

## Files

- `design-system.dc.html` — the full design system reference: color palette (light + dark), typography, icon set, buttons, form controls, cards/badges, spacing/radius/shadow tokens.
- `stock-app.dc.html` — the interactive app prototype: Login / Register / Forgot Password, Dashboard, Products (list + add/edit modal), Stock In, Stock Out, Transaction History + Export CSV, Reports, Users, Profile, Settings. Includes working light/dark toggle, collapsible desktop sidebar, and mobile/tablet drawer navigation.
- `spec.md` — original functional specification (data model, features, acceptance criteria) this UI was built against.
- `assets/greengram-logo.png` — the Green&Gram brand mark used in the sidebar and auth screens.

## Design Tokens

### Colors — Light

| Token               | Hex                               | Usage                                  |
| ------------------- | --------------------------------- | -------------------------------------- |
| Primary             | `#FF84BA`                         | Buttons, links, active nav, brand      |
| Primary Dark        | `#E85D96`                         | Hover/active text, icon accents        |
| Primary Tint        | `#FFE3F0`                         | Light backgrounds behind primary icons |
| Primary Deep        | `#F0568F`                         | Gradient end stop                      |
| Accent Green        | `#4FAF82`                         | Secondary accent (from logo)           |
| Accent Yellow       | `#FFC94D`                         | Secondary accent (from logo)           |
| Accent Blue         | `#6EC3E8`                         | Secondary accent (from logo)           |
| Background          | `#FFF8FA`                         | Page background                        |
| Background Alt      | `#FFF1F6`                         | Table header stripe                    |
| Card/Surface        | `#FFFFFF`                         | Cards, inputs, modals                  |
| Border              | `#F3D9E4`                         | All hairline borders                   |
| Text Dark           | `#2B2230`                         | Headings, primary text                 |
| Text Medium         | `#6B5F68`                         | Secondary text                         |
| Text Subtle         | `#9C8F97`                         | Captions, placeholders                 |
| Success fg/bg/text  | `#1F9D63` / `#DFF6EA` / `#146239` | "ปกติ" stock status                    |
| Warning fg/bg/text  | `#D97706` / `#FFF3D6` / `#8A5D00` | "ใกล้หมด" stock status                 |
| Error fg/bg/text    | `#E5484D` / `#FDE7E8` / `#99201F` | "หมดสต็อก" stock status                |
| Info bg/text        | `#E5F4FB` / `#1B5E82`             | Info badges                            |
| Sidebar bg gradient | `#2B2230` → `#211A26`             | Sidebar background (180deg)            |

### Colors — Dark mode

| Token               | Hex                               |
| ------------------- | --------------------------------- |
| Primary             | `#FF9CC4`                         |
| Background          | `#1C171F`                         |
| Background Alt      | `#221B24`                         |
| Card                | `#2A222C`                         |
| Border              | `#453A47`                         |
| Text Dark           | `#FBF3F7`                         |
| Text Medium         | `#C9B9C4`                         |
| Text Subtle         | `#8F7F8B`                         |
| Success fg/bg/text  | `#4FCE8F` / `#1C3327` / `#7FE3AC` |
| Warning fg/bg/text  | `#FFC94D` / `#3A2E14` / `#FFD873` |
| Error fg/bg/text    | `#FF7B76` / `#3A1D1D` / `#FFA39E` |
| Sidebar bg gradient | `#161119` → `#0F0C13`             |

Gradients used throughout for primary buttons/hero surfaces: `linear-gradient(135deg, #FFA8CB, #FF84BA)`; auth hero panel: `linear-gradient(160deg, #FFA8CB 0%, #FF84BA 55%, #F0568F 100%)`.

### Typography

- **Thai text**: Anuphan (weights 300–700)
- **English/numbers**: Inter (weights 400–800)
- Font stack order: `'Inter','Anuphan',sans-serif` (lets Latin glyphs render in Inter, Thai glyphs fall back to Anuphan automatically)
- Type scale: Display 30/700, Title L 21/700, Title 18/700, Section 14/700, Card Title 13/700, Body 13/400, Label 12/600, Caption 11/400, Micro 10/700

### Spacing / Radius / Shadow

- Radius: 10px (chips/icon boxes), 12px (inputs), 14px (buttons/cards), 16px (cards), 20px (badges/pills), 20–28px (modals/sheets)
- Spacing scale: 4, 6, 8, 12, 14, 16, 24px
- Shadows: card `0 2px 12px rgba(255,132,186,0.08)`; elevated `0 8px 24px rgba(255,132,186,0.16)`; button `0 4px 20px rgba(255,132,186,0.35)`; modal `0 32px 80px rgba(43,34,48,0.35)`

### Icons — Hugeicons Stroke Rounded (free package), 24×24, stroke-width 1.5

Every icon in the prototype is a hand-drawn SVG stand-in for the real Hugeicons component. Map by name when implementing:

| Prototype name        | Hugeicons component                      |
| --------------------- | ---------------------------------------- |
| dashboard             | GridView                                 |
| box                   | PackageOpen                              |
| packageIn             | PackageAdd                               |
| packageOut            | PackageRemove                            |
| chart                 | ChartLineData01                          |
| users                 | UserGroup                                |
| settings              | Settings01                               |
| search                | Search01                                 |
| filter                | FilterHorizontal                         |
| plus                  | Add01                                    |
| edit                  | Edit02                                   |
| trash                 | Delete02                                 |
| download              | Download04                               |
| alertTriangle         | Alert01                                  |
| chevronDown/L/R       | ArrowDown01 / ArrowLeft01 / ArrowRight01 |
| x                     | Cancel01                                 |
| menu                  | Menu01                                   |
| bell                  | Notification03                           |
| calendar              | Calendar03                               |
| history               | Time04                                   |
| mail                  | Mail01                                   |
| user                  | User                                     |
| lock                  | SquareLock02                             |
| eye / eyeOff          | View / ViewOff                           |
| checkCircle / xCircle | CheckmarkCircle02 / CancelCircle         |
| login / logout        | Login03 / Logout03                       |
| sun / moon            | Sun03 / Moon02                           |

## Screens / Views

### 1. Login (`view: 'login'`)

- **Layout**: Two-pane split, 46/54. Left pane: pink gradient hero (`linear-gradient(160deg,#FFA8CB,#FF84BA 55%,#F0568F)`) with decorative blurred circles, logo lockup top-left, headline "จัดการคลังสินค้าอย่างง่ายดาย", 3 checklist bullets, footer copyright. Right pane: centered form, max-width 400px, light/dark toggle button top-right (absolute).
- **Form**: "เข้าสู่ระบบ" heading, subtext, email field (mail icon), password field (lock icon) with inline "ลืมรหัสผ่าน?" link, full-width gradient primary button "เข้าสู่ระบบ" (icon: login), footer link to Register.
- **Mobile (<640px)**: hero pane hidden entirely; a small logo lockup bar replaces it at the top of the form pane.
- **Behavior**: submit → sets `view:'app'`, shows a success toast.

### 2. Register (`view: 'register'`)

Same shell as Login. Fields: ชื่อ-นามสกุล (user icon), อีเมล (mail icon), รหัสผ่าน (lock icon, "อย่างน้อย 8 ตัว" hint). Primary button "สมัครสมาชิก" → returns to Login view with a success toast.

### 3. Forgot Password (`view: 'forgot'`)

Same shell. Icon tile (lock, on primary-tint bg) + heading "ลืมรหัสผ่าน?" + description + single email field + primary button "ส่งลิงก์รีเซ็ต" (shows info-colored toast) + "กลับไปเข้าสู่ระบบ" back-link with chevron-left icon.

### 4. App Shell (all pages below `view:'app'`)

- **Sidebar** (desktop ≥1024px): 240px wide, dark gradient background, logo+wordmark header with an inline collapse toggle button (chevron) next to it. Collapsing shrinks sidebar to 76px, hides all text labels, centers icons, shows a full-width expand chevron button. Nav grouped into "เมนูหลัก" (ภาพรวม, สินค้า, รับสินค้าเข้า, เบิกจ่ายสินค้า, ประวัติ/Export with a red count badge) and "อื่นๆ" (รายงาน, ผู้ใช้งาน). Active item: pink-tinted background (`rgba(255,132,186,0.16)`) + pink icon + white bold text.
- **Sidebar (tablet/mobile <1024px)**: becomes a fixed, full-height overlay drawer (240px wide) that slides in/out via `translateX`, with a semi-transparent backdrop that closes it on tap. Opened via a hamburger button in the topbar. Sidebar itself is independently scrollable (`overflow-y:auto`) so all nav items stay reachable regardless of viewport height.
- **Topbar**: page title + subtitle (left), hamburger menu button (mobile/tablet only), dark/light toggle, notification bell (with dot), and a user avatar button (right). Avatar opens a dropdown (click-outside-to-close via invisible full-screen backdrop) containing: user name/role header, "แก้ไขโปรไฟล์" (profile icon), "ตั้งค่า" (settings icon), "ออกจากระบบ" (logout icon, red text) — logging out returns to `view:'login'`.
- **Toast**: bottom-right (bottom-left-to-right full width on mobile) floating pill, colored by kind (success=green, error=red, info=blue), auto-dismisses after ~2.6s.

### 5. Dashboard (`page:'dashboard'`)

- 4 stat cards in a responsive grid (4 cols desktop → 2 cols tablet → 1 col mobile): สินค้าทั้งหมด, มูลค่าสต็อกคงเหลือ (with a green ▲% tag), รับเข้าวันนี้, เบิกจ่ายวันนี้.
- Conditional warning banner (amber) when any product is low/out of stock, with a "ดูรายการ" CTA to Products.
- Two-column layout (stacks to 1 column <1024px): left = "รายการสินค้าในคลัง" table-like list (SKU, name+category, quantity, status badge) with "ดูทั้งหมด →" link; right column stacks "รายการล่าสุด" (last 5 transactions, colored icon tile + name/note + signed quantity) above a **7-day stock movement bar chart** (grouped green=IN / pink=OUT bars per weekday, legend at top).

### 6. Products (`page:'products'`)

- Toolbar: search input (search icon), "หมวดหมู่" filter button, primary "+ เพิ่มสินค้า" button — wraps on narrow widths.
- Table (horizontally scrollable, `min-width:840px` inner wrapper so columns never clip): SKU, ชื่อสินค้า+category, คงเหลือ+unit, จุดสั่งซื้อ, มูลค่ารวม, สถานะ badge, and edit/delete icon-button pair.
- Status derivation: `quantity<=0` → "หมดสต็อก" (red); `quantity<=reorderPoint` → "ใกล้หมด" (amber); else "ปกติ" (green).
- **Add/Edit modal**: centered overlay (dark scrim), rounded card (max-width 480px, `max-height:90vh` scrollable), 2-column field grid (1 column on mobile) for SKU, name, category, unit, quantity, reorder point, and a full-width price field; footer ยกเลิก/บันทึก buttons.

### 7. Stock In / Stock Out (`page:'stockin'` / `'stockout'`)

- Two-column layout (stacks on <1024px): left = form card (select product w/ current-quantity helper text, quantity input, optional note textarea, submit button); right = "สรุปรายการ" live summary card (current qty, signed delta, computed after-quantity) plus a pink info callout about atomic transaction protection.
- **Stock Out validation**: if requested qty > current stock, input border turns red, an inline error appears, computed "คงเหลือหลังทำรายการ" shows "—", and the submit button is disabled/greyed — mirrors the required overdraw guard from `spec.md` F3.

### 8. History / Export (`page:'history'`)

Toolbar (search, "ช่วงเวลา" date filter, "Export CSV" button) + horizontally-scrollable table (SKU, สินค้า, ประเภท badge IN/OUT, signed quantity, หมายเหตุ, เวลา).

### 9. Reports (`page:'reports'`)

2 stat cards (มูลค่าสต็อกรวม, เบิกจ่ายสัปดาห์นี้) + 2-column grid (stacks on mobile): "มูลค่าสต็อกตามหมวดหมู่" horizontal bar list (gradient fill bars) + the same 7-day movement chart component reused from the Dashboard.

### 10. Users (`page:'users'`)

"+ เพิ่มผู้ใช้งาน" button + simple list card: avatar-initial circle, name + email, role badge (pink tint).

### 11. Profile (`page:'profile'`)

Avatar + "เปลี่ยนรูปโปรไฟล์" button, 2-column field grid (ชื่อ-นามสกุล, อีเมล, เบอร์โทรศัพท์, ตำแหน่ง), divider, "เปลี่ยนรหัสผ่าน" section (2 password fields), ยกเลิก/บันทึกการเปลี่ยนแปลง footer buttons.

### 12. Settings (`page:'settings'`)

Simple card with 3 toggle rows: โหมดมืด (wired to real dark-mode state), แจ้งเตือนสินค้าใกล้หมด, แจ้งเตือนทางอีเมล.

## Interactions & Behavior

- **Light/dark mode**: single `dark` boolean flips every color token via a merged palette object; toggle available on both the auth screens and the app topbar/settings page.
- **Sidebar collapse** (desktop only): toggles a `sidebarCollapsed` boolean; width animates 240px ↔ 76px, labels fade via conditional render, icons stay centered.
- **Mobile/tablet nav drawer**: `mobileNavOpen` boolean; sidebar `translateX(-100%)` ↔ `translateX(0)` with a `.22s ease` transition; backdrop `opacity`/`pointer-events` fade.
- **User dropdown**: `userMenuOpen` boolean; closes via an invisible full-screen backdrop click or picking a menu item.
- **Toasts**: transient `{msg, kind}` state auto-cleared via `setTimeout` after 2.6s.
- **Responsive breakpoints used throughout**: mobile `<640px`, tablet `640–1023px`, desktop `≥1024px`. Below 1024px the sidebar always becomes the overlay drawer regardless of the collapse setting.

## State Management (for the real implementation)

Replace prototype's local React state with real data per `spec.md`'s Prisma schema (`Product`, `StockTransaction`, enum `TransactionType{IN,OUT}`):

- Product list/detail, create/update/delete — with SKU-uniqueness and non-negative-value validation (F1)
- Stock In — increment `quantity` + create `StockTransaction(type=IN)` inside one `prisma.$transaction` (F2)
- Stock Out — atomic overdraw guard: reject if `qty > quantity` with no partial writes, else decrement + create `StockTransaction(type=OUT)` (F3)
- Dashboard aggregates: total product count, Σ`quantity×price`, low-stock list where `quantity<=reorderPoint` (F4)
- History: paginated/filterable `StockTransaction` list by product/type/date range (F5), CSV export (F6)
- Auth (Login/Register/Forgot Password) is **out of spec.md's original MVP scope** — these screens were requested as an addition; wire them to whatever auth approach the target codebase uses (e.g. NextAuth/Auth.js), since `spec.md` explicitly ships without login for the MVP.

## Screenshots

The `screenshots/` folder contains reference captures of every screen (light + one dark-mode example + mobile drawer), plus a scroll-through of the design system reference page, for quick visual lookup without opening the HTML files.

## Assets

- `assets/greengram-logo.png` — Green&Gram brand mark (user-provided), used at small sizes (26–56px) in the sidebar header and auth hero panel. Source the highest-resolution version available for production use.
- All icons are stand-in SVGs for real **Hugeicons Stroke Rounded** (free package) components — see mapping table above.
