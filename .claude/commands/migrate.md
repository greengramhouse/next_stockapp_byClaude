---
description: สร้างและ apply Prisma migration ใหม่หลังแก้ schema.prisma
argument-hint: [migration-name]
allowed-tools: Bash(pnpm exec prisma*)
---

สร้าง migration ใหม่หลังแก้ `prisma/schema.prisma` แล้ว apply ลง dev database:

```bash
pnpm exec prisma migrate dev --name $ARGUMENTS
```

ถ้าไม่ได้ระบุชื่อ migration ให้ถามชื่อสั้น ๆ เป็นภาษาอังกฤษแบบ kebab-case ก่อน (เช่น `add-supplier-field`)

หลัง migrate เสร็จ Prisma จะ regenerate client ไปที่ `src/generated/prisma` ให้อัตโนมัติ
ให้ตรวจว่า migration ใหม่ถูกสร้างใน `prisma/migrations/` และเตือนให้ commit โฟลเดอร์ migration ด้วย
