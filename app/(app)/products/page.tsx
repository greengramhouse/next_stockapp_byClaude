import { ProductsClient } from "@/components/products/products-client"
import { prisma } from "@/lib/prisma"

export const dynamic = "force-dynamic"

export default async function ProductsPage() {
  const products = await prisma.product.findMany({
    orderBy: { sku: "asc" },
    select: {
      id: true,
      sku: true,
      name: true,
      category: true,
      unit: true,
      quantity: true,
      reorderPoint: true,
      price: true,
    },
  })

  return <ProductsClient products={products} />
}
