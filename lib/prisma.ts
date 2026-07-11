import { PrismaPg } from "@prisma/adapter-pg"

import { PrismaClient } from "@/src/generated/prisma/client"

// Prisma 7 ต้องใช้ driver adapter — connection string มาจาก DATABASE_URL
const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL })

// กัน hot-reload ใน dev สร้าง PrismaClient ซ้ำจนต่อ DB เกิน
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const prisma = globalForPrisma.prisma ?? new PrismaClient({ adapter })

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma
}
