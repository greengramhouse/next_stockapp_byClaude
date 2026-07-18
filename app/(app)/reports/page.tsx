import Link from "next/link"
import { AlertTriangle, Download, PackageMinus, Wallet } from "lucide-react"

import {
  getLowStockCount,
  getLowStockProducts,
  getStockValueByCategory,
  getTopOutProducts,
  getWeekMovement,
} from "@/lib/queries"
import { formatBaht, formatNumber } from "@/lib/format"
import { Button } from "@/components/ui/button"
import { Panel } from "@/components/app/panel"
import { StatCard } from "@/components/dashboard/stat-card"
import { MovementChart } from "@/components/dashboard/movement-chart"

export const dynamic = "force-dynamic"

export default async function ReportsPage() {
  const [byCategory, week, topOut, lowStock, lowStockCount] = await Promise.all(
    [
      getStockValueByCategory(),
      getWeekMovement(),
      getTopOutProducts(30, 5),
      getLowStockProducts(6),
      getLowStockCount(),
    ],
  )

  // มูลค่ารวม = ผลรวมของทุกหมวดหมู่ (ไม่ต้องยิง query สแกนตาราง Product ซ้ำ)
  const stockValue = byCategory.reduce((sum, c) => sum + c.value, 0)
  const weekOut = week.reduce((sum, d) => sum + d.out, 0)
  const maxValue = Math.max(1, ...byCategory.map((c) => c.value))
  const maxOut = Math.max(1, ...topOut.map((p) => p.total))

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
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
        <StatCard
          icon={AlertTriangle}
          label="สินค้าใกล้หมด"
          value={`${formatNumber(lowStockCount)} รายการ`}
          tag="ถึงจุดสั่งซื้อ"
        />
      </div>

      <Panel className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-sm font-bold text-foreground">
            ดาวน์โหลดรายงาน (CSV)
          </h3>
          <p className="text-xs text-muted-foreground">
            เปิดใน Excel ได้ทันที — ข้อมูล ณ เวลาที่กดดาวน์โหลด
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline">
            <a href="/api/export/products" download>
              <Download />
              รายการสินค้า
            </a>
          </Button>
          <Button asChild variant="outline">
            <a href="/api/export/history" download>
              <Download />
              ประวัติเคลื่อนไหว
            </a>
          </Button>
        </div>
      </Panel>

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

        {/* สินค้าที่ถูกเบิกมากที่สุด */}
        <Panel className="p-5">
          <h3 className="mb-4 text-sm font-bold text-foreground">
            เบิกมากที่สุด (30 วันล่าสุด)
          </h3>
          <ul className="flex flex-col gap-3.5">
            {topOut.map((p) => (
              <li key={p.id}>
                <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
                  <span className="min-w-0 truncate text-foreground">
                    {p.name}
                    <span className="ml-1.5 text-xs text-muted-foreground">
                      {p.sku}
                    </span>
                  </span>
                  <span className="shrink-0 font-semibold text-muted-foreground">
                    {formatNumber(p.total)} {p.unit}
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-background-alt">
                  <div
                    className="h-full rounded-full bg-primary-dark"
                    style={{
                      width: `${Math.max(2, (p.total / maxOut) * 100)}%`,
                    }}
                  />
                </div>
              </li>
            ))}
            {topOut.length === 0 && (
              <li className="py-6 text-center text-sm text-muted-foreground">
                ยังไม่มีการเบิกจ่ายใน 30 วันล่าสุด
              </li>
            )}
          </ul>
        </Panel>

        {/* สินค้าใกล้หมด */}
        <Panel className="p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h3 className="text-sm font-bold text-foreground">
              สินค้าใกล้หมด (ถึงจุดสั่งซื้อ)
            </h3>
            <Link
              href="/products"
              className="shrink-0 text-xs font-semibold text-primary-dark hover:underline"
            >
              จัดการสินค้า
            </Link>
          </div>
          <ul className="flex flex-col divide-y divide-border">
            {lowStock.map((p) => (
              <li
                key={p.id}
                className="flex items-center justify-between gap-3 py-2.5 text-sm first:pt-0 last:pb-0"
              >
                <span className="min-w-0 truncate text-foreground">
                  {p.name}
                  <span className="ml-1.5 text-xs text-muted-foreground">
                    {p.sku}
                  </span>
                </span>
                <span className="shrink-0 text-xs font-semibold text-error-text">
                  เหลือ {formatNumber(p.quantity)} {p.unit} / จุดสั่งซื้อ{" "}
                  {formatNumber(p.reorderPoint)}
                </span>
              </li>
            ))}
            {lowStock.length === 0 && (
              <li className="py-6 text-center text-sm text-muted-foreground">
                ไม่มีสินค้าที่ถึงจุดสั่งซื้อ
              </li>
            )}
          </ul>
        </Panel>
      </div>
    </div>
  )
}
