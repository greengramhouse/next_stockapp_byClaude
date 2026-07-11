import { HistoryClient, type TxRow } from "@/components/history/history-client"
import { prisma } from "@/lib/prisma"

export const dynamic = "force-dynamic"

export default async function HistoryPage() {
  const txs = await prisma.stockTransaction.findMany({
    orderBy: { createdAt: "desc" },
    include: { product: { select: { sku: true, name: true, unit: true } } },
  })

  const rows: TxRow[] = txs.map((t) => ({
    id: t.id,
    sku: t.product.sku,
    name: t.product.name,
    unit: t.product.unit,
    type: t.type,
    quantity: t.quantity,
    note: t.note,
    createdAt: t.createdAt.toISOString(),
  }))

  return <HistoryClient transactions={rows} />
}
