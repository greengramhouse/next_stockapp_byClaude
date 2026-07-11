import { PackageMinus, Wallet } from "lucide-react"

import { prisma } from "@/lib/prisma"
import { getStockValueByCategory, getWeekMovement } from "@/lib/queries"
import { formatBaht, formatNumber } from "@/lib/format"
import { Panel } from "@/components/app/panel"
import { StatCard } from "@/components/dashboard/stat-card"
import { MovementChart } from "@/components/dashboard/movement-chart"

export const dynamic = "force-dynamic"

export default async function ReportsPage() {
  const [byCategory, week, agg] = await Promise.all([
    getStockValueByCategory(),
    getWeekMovement(),
    prisma.product.findMany({ select: { quantity: true, price: true } }),
  ])

  const stockValue = agg.reduce((sum, p) => sum + p.quantity * p.price, 0)
  const weekOut = week.reduce((sum, d) => sum + d.out, 0)
  const maxValue = Math.max(1, ...byCategory.map((c) => c.value))

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <StatCard
          icon={Wallet}
          label="มูลค่าสต็อกรวม"
          value={formatBaht(stockValue)}
          tag="รวม"
        />
        <StatCard
          icon={PackageMinus}
          label="เบิกจ่ายสัปดาห์นี้"
          value={`${formatNumber(weekOut)} ชิ้น`}
          tag="7 วัน"
        />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* มูลค่าสต็อกตามหมวดหมู่ */}
        <Panel className="p-5">
          <h3 className="mb-4 text-sm font-bold text-foreground">
            มูลค่าสต็อกตามหมวดหมู่
          </h3>
          <ul className="flex flex-col gap-3.5">
            {byCategory.map((c) => (
              <li key={c.category}>
                <div className="mb-1.5 flex items-center justify-between text-sm">
                  <span className="text-foreground">{c.category}</span>
                  <span className="font-semibold text-muted-foreground">
                    {formatBaht(c.value)}
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-background-alt">
                  <div
                    className="gg-gradient h-full rounded-full"
                    style={{
                      width: `${Math.max(2, (c.value / maxValue) * 100)}%`,
                    }}
                  />
                </div>
              </li>
            ))}
            {byCategory.length === 0 && (
              <li className="py-6 text-center text-sm text-muted-foreground">
                ยังไม่มีข้อมูล
              </li>
            )}
          </ul>
        </Panel>

        <MovementChart data={week} />
      </div>
    </div>
  )
}
