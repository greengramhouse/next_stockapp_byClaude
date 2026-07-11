import { AppShell } from "@/components/app/app-shell"
import { prisma } from "@/lib/prisma"

// จำนวนสินค้าใกล้หมด (quantity <= reorderPoint) — ใช้เป็น badge บน sidebar/topbar
async function getLowStockCount(): Promise<number> {
  return prisma.product.count({
    where: { quantity: { lte: prisma.product.fields.reorderPoint } },
  })
}

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const lowStockCount = await getLowStockCount()
  return <AppShell lowStockCount={lowStockCount}>{children}</AppShell>
}
