---
description: เพิ่มสินค้าใหม่ลงฐานข้อมูลผ่าน Prisma (พร้อมตรวจ SKU ซ้ำ + ค่าติดลบ)
argument-hint: <sku> <ชื่อ> <หมวดหมู่> <หน่วย> [qty] [reorderPoint] [price]
---

เพิ่มสินค้าใหม่ลงฐานข้อมูลตามข้อมูลที่ผู้ใช้ระบุ: **$ARGUMENTS**

ขั้นตอน:

1. แยกอาร์กิวเมนต์เป็น field: `sku`, `name`, `category`, `unit`, `quantity` (ดีฟอลต์ 0), `reorderPoint` (ดีฟอลต์ 10), `price` (ดีฟอลต์ 0)
   - ถ้าข้อมูลจำเป็น (sku/name/category/unit) ไม่ครบ ให้ถามผู้ใช้ก่อน
2. ตรวจว่า `quantity`, `reorderPoint`, `price` เป็นจำนวนเต็มที่ไม่ติดลบ
3. เขียนสคริปต์ tsx ชั่วคราวที่ import prisma client แล้วเรียก `prisma.$transaction`:
   - สร้าง `Product`
   - ถ้า `quantity > 0` ให้สร้าง `StockTransaction(type=IN, note="ยอดยกมา (ตั้งต้น)")` ใน transaction เดียวกัน
   - จับ error `P2002` แล้วแจ้งว่า SKU ซ้ำ
   - ใช้ driver adapter ตามแบบใน `prisma/seed.ts`
4. รันสคริปต์ด้วย `npx tsx` แล้วลบไฟล์ชั่วคราวทิ้ง
5. สรุปสินค้าที่เพิ่ม (sku, ชื่อ, คงเหลือ) — ห้ามใส่ semicolon ใน TS ตาม convention โปรเจกต์

หมายเหตุ: ตรรกะเดียวกับ server action `createProduct` ใน `app/(app)/products/actions.ts`
