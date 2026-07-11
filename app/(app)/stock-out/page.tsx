import { StockForm } from "@/components/stock/stock-form"
import { prisma } from "@/lib/prisma"

export const dynamic = "force-dynamic"

export default async function StockOutPage() {
  const products = await prisma.product.findMany({
    orderBy: { sku: "asc" },
    select: { id: true, sku: true, name: true, unit: true, quantity: true },
  })
  return <StockForm type="OUT" products={products} />
}
