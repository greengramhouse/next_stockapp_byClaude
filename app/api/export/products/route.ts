import { prisma } from "@/lib/prisma"
import { csvResponse, toCsv } from "@/lib/csv"
import { stockStatus } from "@/lib/format"

export const dynamic = "force-dynamic"

// GET /api/export/products → ดาวน์โหลดรายการสินค้าเป็น CSV
export async function GET() {
  const products = await prisma.product.findMany({ orderBy: { sku: "asc" } })

  const csv = toCsv(
    [
      "SKU",
      "ชื่อสินค้า",
      "หมวดหมู่",
      "หน่วยนับ",
      "คงเหลือ",
      "จุดสั่งซื้อ",
      "ราคา",
      "มูลค่ารวม",
      "สถานะ",
    ],
    products.map((p) => [
      p.sku,
      p.name,
      p.category,
      p.unit,
      p.quantity,
      p.reorderPoint,
      p.price,
      p.quantity * p.price,
      stockStatus(p.quantity, p.reorderPoint).label,
    ]),
  )

  const stamp = new Date().toISOString().slice(0, 10)
  return csvResponse(csv, `products-${stamp}.csv`)
}
