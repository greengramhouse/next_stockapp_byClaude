import { headers } from "next/headers"

import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { csvResponse, toCsv } from "@/lib/csv"
import { isRangeKey, rangeStart } from "@/lib/range"
import type { Prisma } from "@/src/generated/prisma/client"

export const dynamic = "force-dynamic"

function formatStamp(d: Date): string {
  // รูปแบบ YYYY-MM-DD HH:mm (Excel อ่านเป็นวันที่ได้)
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

// GET /api/export/history?q=&type=IN|OUT&range=today|7d|30d → ดาวน์โหลดประวัติเป็น CSV
export async function GET(request: Request) {
  // proxy ไม่ครอบ /api — route นี้ต้องเช็ค session เอง
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) {
    return new Response("ต้องเข้าสู่ระบบก่อนดาวน์โหลดรายงาน", { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const q = searchParams.get("q")?.trim()
  const type = searchParams.get("type")
  const rangeParam = searchParams.get("range") ?? "all"

  const where: Prisma.StockTransactionWhereInput = {}

  if (type === "IN" || type === "OUT") where.type = type

  if (isRangeKey(rangeParam)) {
    const start = rangeStart(rangeParam)
    if (start) where.createdAt = { gte: start }
  }

  if (q) {
    where.OR = [
      { note: { contains: q, mode: "insensitive" } },
      { product: { name: { contains: q, mode: "insensitive" } } },
      { product: { sku: { contains: q, mode: "insensitive" } } },
    ]
  }

  const txs = await prisma.stockTransaction.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: { product: { select: { sku: true, name: true, unit: true } } },
  })

  const csv = toCsv(
    ["SKU", "สินค้า", "ประเภท", "จำนวน", "หน่วยนับ", "หมายเหตุ", "เวลา"],
    txs.map((t) => [
      t.product.sku,
      t.product.name,
      t.type === "IN" ? "รับเข้า" : "เบิกจ่าย",
      t.type === "IN" ? t.quantity : -t.quantity,
      t.product.unit,
      t.note ?? "",
      formatStamp(t.createdAt),
    ]),
  )

  const stamp = new Date().toISOString().slice(0, 10)
  return csvResponse(csv, `history-${stamp}.csv`)
}
