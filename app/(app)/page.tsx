import Link from "next/link"
import {
  AlertTriangle,
  ArrowRight,
  Package,
  PackageMinus,
  PackagePlus,
  Wallet,
} from "lucide-react"

import { prisma } from "@/lib/prisma"
import { getWeekMovement } from "@/lib/queries"
import {
  formatBaht,
  formatDateLong,
  formatNumber,
  formatTime,
} from "@/lib/format"
import { cn } from "@/lib/utils"
import { Panel, PanelHeader } from "@/components/app/panel"
import { StatusBadge } from "@/components/app/status-badge"
import { StatCard } from "@/components/dashboard/stat-card"
import { MovementChart } from "@/components/dashboard/movement-chart"

export const dynamic = "force-dynamic"

export default async function DashboardPage() {
  const [products, week, recent] = await Promise.all([
    prisma.product.findMany({
      orderBy: { quantity: "asc" },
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
    }),
    getWeekMovement(),
    prisma.stockTransaction.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
      include: { product: { select: { name: true, sku: true, unit: true } } },
    }),
  ])

  const totalProducts = products.length
  const stockValue = products.reduce((sum, p) => sum + p.quantity * p.price, 0)
  const todayIn = week[week.length - 1]?.in ?? 0
  const todayOut = week[week.length - 1]?.out ?? 0
  const lowStock = products.filter((p) => p.quantity <= p.reorderPoint)
  const outCount = products.filter((p) => p.quantity <= 0).length
  const now = new Date()

  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm text-muted-foreground">
        {formatDateLong(now)} · อัปเดตล่าสุด {formatTime(now)}
      </p>

      {/* Stat cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={Package}
          label="สินค้าทั้งหมด"
          value={`${formatNumber(totalProducts)} รายการ`}
          tag="รวม"
        />
        <StatCard
          icon={Wallet}
          label="มูลค่าสต็อกคงเหลือ"
          value={formatBaht(stockValue)}
          tag="รวม"
        />
        <StatCard
          icon={PackagePlus}
          label="รับเข้าวันนี้"
          value={`+${formatNumber(todayIn)} ชิ้น`}
          tag="วันนี้"
        />
        <StatCard
          icon={PackageMinus}
          label="เบิกจ่ายวันนี้"
          value={`-${formatNumber(todayOut)} ชิ้น`}
          tag="วันนี้"
        />
      </div>

      {/* Low-stock warning banner */}
      {lowStock.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-warning/30 bg-warning-bg px-4 py-3.5 text-warning-text">
          <AlertTriangle className="size-5 shrink-0" />
          <p className="flex-1 text-sm font-medium">
            มีสินค้า {lowStock.length} รายการที่ยอดคงเหลือต่ำกว่าจุดสั่งซื้อ
            {outCount > 0 && ` และ ${outCount} รายการหมดสต็อกแล้ว`} — ควรเปิด PO
            รับเข้าโดยด่วน
          </p>
          <Link
            href="/products"
            className="rounded-lg bg-warning px-3 py-1.5 text-xs font-bold text-white hover:opacity-90"
          >
            ดูรายการ
          </Link>
        </div>
      )}

      {/* Two-column */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.4fr_1fr]">
        {/* In-stock list */}
        <Panel className="overflow-hidden">
          <PanelHeader>
            <h3 className="text-sm font-bold text-foreground">
              รายการสินค้าในคลัง
            </h3>
            <Link
              href="/products"
              className="flex items-center gap-1 text-xs font-semibold text-primary-dark hover:underline"
            >
              ดูทั้งหมด <ArrowRight className="size-3.5" />
            </Link>
          </PanelHeader>
          <ul className="divide-y divide-border">
            {products.slice(0, 6).map((p) => (
              <li key={p.id} className="flex items-center gap-3 px-5 py-3.5">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {p.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {p.sku} · {p.category}
                  </p>
                </div>
                <div className="text-right text-sm font-bold">
                  {formatNumber(p.quantity)}{" "}
                  <span className="text-xs font-normal text-muted-foreground">
                    {p.unit}
                  </span>
                </div>
                <StatusBadge
                  quantity={p.quantity}
                  reorderPoint={p.reorderPoint}
                />
              </li>
            ))}
          </ul>
        </Panel>

        {/* Recent + chart */}
        <div className="flex flex-col gap-5">
          <Panel className="overflow-hidden">
            <PanelHeader>
              <h3 className="text-sm font-bold text-foreground">
                รายการล่าสุด
              </h3>
              <Link
                href="/history"
                className="flex items-center gap-1 text-xs font-semibold text-primary-dark hover:underline"
              >
                ดูทั้งหมด <ArrowRight className="size-3.5" />
              </Link>
            </PanelHeader>
            <ul className="divide-y divide-border">
              {recent.map((t) => {
                const isIn = t.type === "IN"
                return (
                  <li key={t.id} className="flex items-center gap-3 px-5 py-3">
                    <div
                      className={cn(
                        "flex size-9 shrink-0 items-center justify-center rounded-xl",
                        isIn
                          ? "bg-success-bg text-success"
                          : "bg-primary-tint text-primary-dark",
                      )}
                    >
                      {isIn ? (
                        <PackagePlus className="size-4" />
                      ) : (
                        <PackageMinus className="size-4" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {t.product.name}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {t.note || t.product.sku}
                      </p>
                    </div>
                    <span
                      className={cn(
                        "text-sm font-bold",
                        isIn ? "text-success" : "text-primary-dark",
                      )}
                    >
                      {isIn ? "+" : "-"}
                      {formatNumber(t.quantity)}
                    </span>
                  </li>
                )
              })}
              {recent.length === 0 && (
                <li className="px-5 py-8 text-center text-sm text-muted-foreground">
                  ยังไม่มีการเคลื่อนไหว
                </li>
              )}
            </ul>
          </Panel>

          <MovementChart data={week} />
        </div>
      </div>
    </div>
  )
}
