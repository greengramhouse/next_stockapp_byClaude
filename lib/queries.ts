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
