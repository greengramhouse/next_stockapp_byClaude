import { prisma } from "@/lib/prisma"
import type { DayMovement } from "@/components/dashboard/movement-chart"

const WEEKDAY_TH = ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"]

function startOfDay(d: Date): Date {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x
}

// การเคลื่อนไหว 7 วันล่าสุด (bucket ต่อวัน) — bucket สุดท้ายคือวันนี้
export async function getWeekMovement(): Promise<DayMovement[]> {
  const today = startOfDay(new Date())
  const start = new Date(today)
  start.setDate(start.getDate() - 6)

  const txs = await prisma.stockTransaction.findMany({
    where: { createdAt: { gte: start } },
    select: { type: true, quantity: true, createdAt: true },
  })

  const buckets: DayMovement[] = []
  for (let i = 0; i < 7; i++) {
    const day = new Date(start)
    day.setDate(start.getDate() + i)
    buckets.push({ label: WEEKDAY_TH[day.getDay()], in: 0, out: 0 })
  }

  for (const t of txs) {
    const idx = Math.floor(
      (startOfDay(t.createdAt).getTime() - start.getTime()) / 86_400_000,
    )
    if (idx >= 0 && idx < 7) {
      if (t.type === "IN") buckets[idx].in += t.quantity
      else buckets[idx].out += t.quantity
    }
  }

  return buckets
}

export type TopMover = {
  id: number
  sku: string
  name: string
  unit: string
  total: number
}

// สินค้าที่ถูกเบิกมากที่สุดใน N วันล่าสุด (Σ quantity ของ transaction type=OUT)
export async function getTopOutProducts(
  days = 30,
  limit = 5,
): Promise<TopMover[]> {
  const since = startOfDay(new Date())
  since.setDate(since.getDate() - (days - 1))

  const grouped = await prisma.stockTransaction.groupBy({
    by: ["productId"],
    where: { type: "OUT", createdAt: { gte: since } },
    _sum: { quantity: true },
    orderBy: { _sum: { quantity: "desc" } },
    take: limit,
  })

  if (grouped.length === 0) return []

  const products = await prisma.product.findMany({
    where: { id: { in: grouped.map((g) => g.productId) } },
    select: { id: true, sku: true, name: true, unit: true },
  })
  const byId = new Map(products.map((p) => [p.id, p]))

  return grouped.flatMap((g) => {
    const product = byId.get(g.productId)
    if (!product) return []
    return [{ ...product, total: g._sum.quantity ?? 0 }]
  })
}

export type LowStockProduct = {
  id: number
  sku: string
  name: string
  unit: string
  quantity: number
  reorderPoint: number
}

// จำนวนสินค้าที่ถึงจุดสั่งซื้อทั้งหมด — ใช้เป็น badge/ตัวเลขสรุป (ไม่ถูก limit ตัด)
export async function getLowStockCount(): Promise<number> {
  return prisma.product.count({
    where: { quantity: { lte: prisma.product.fields.reorderPoint } },
  })
}

// สินค้าที่ถึงจุดสั่งซื้อแล้ว (quantity <= reorderPoint) — ขาดหนักสุดขึ้นก่อน
export async function getLowStockProducts(
  limit = 8,
): Promise<LowStockProduct[]> {
  const products = await prisma.product.findMany({
    where: { quantity: { lte: prisma.product.fields.reorderPoint } },
    select: {
      id: true,
      sku: true,
      name: true,
      unit: true,
      quantity: true,
      reorderPoint: true,
    },
  })

  // ขาดหนักสุด (reorderPoint − quantity มากสุด) ขึ้นก่อน
  const deficit = (p: LowStockProduct) => p.reorderPoint - p.quantity

  return products.sort((a, b) => deficit(b) - deficit(a)).slice(0, limit)
}

// มูลค่าสต็อกแยกตามหมวดหมู่ (Σ quantity × price) เรียงมากไปน้อย
export async function getStockValueByCategory(): Promise<
  { category: string; value: number }[]
> {
  const products = await prisma.product.findMany({
    select: { category: true, quantity: true, price: true },
  })

  const map = new Map<string, number>()
  for (const p of products) {
    map.set(p.category, (map.get(p.category) ?? 0) + p.quantity * p.price)
  }

  return Array.from(map.entries())
    .map(([category, value]) => ({ category, value }))
    .sort((a, b) => b.value - a.value)
}
