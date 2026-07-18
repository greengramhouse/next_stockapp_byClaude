"use client"

import { useState } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { formatNumber } from "@/lib/format"
import { cn } from "@/lib/utils"
import { useSettings } from "./use-settings"

export const PAGE_SIZES = [10, 20, 50, 100]

export type Pagination<T> = {
  pageItems: T[]
  page: number
  totalPages: number
  total: number
  pageSize: number
  from: number
  to: number
  goTo: (page: number) => void
  changePageSize: (size: number) => void
}

/**
 * แบ่งหน้าจากรายการที่ "กรองมาแล้ว" — ผู้เรียกต้อง filter ก่อนแล้วค่อยส่งเข้ามา
 * resetKey = ลายเซ็นของเงื่อนไขค้นหา/กรอง เปลี่ยนเมื่อไหร่จะเด้งกลับหน้า 1
 */
export function usePagination<T>(items: T[], resetKey: string): Pagination<T> {
  const { settings } = useSettings()
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(settings.defaultPageSize)
  const [prevKey, setPrevKey] = useState(resetKey)
  const [prevDefault, setPrevDefault] = useState(settings.defaultPageSize)

  // ค่าเริ่มต้นจากหน้าตั้งค่าเปลี่ยน (หรือเพิ่งอ่าน localStorage เสร็จหลัง hydrate) → ใช้ค่าใหม่
  if (settings.defaultPageSize !== prevDefault) {
    setPrevDefault(settings.defaultPageSize)
    setPageSize(settings.defaultPageSize)
    setPage(1)
  }

  // เงื่อนไขค้นหาเปลี่ยน → กลับหน้า 1 (กันค้างอยู่หน้าที่ไม่มีข้อมูลแล้ว)
  if (resetKey !== prevKey) {
    setPrevKey(resetKey)
    setPage(1)
  }

  const total = items.length
  const totalPages = Math.max(1, Math.ceil(total / pageSize))

  // หน้าปัจจุบันเกินจำนวนหน้าได้ถ้ารายการหดลง (เช่น ลบสินค้าแถวสุดท้าย) → หนีบไว้
  const current = Math.min(page, totalPages)
  if (current !== page) setPage(current)

  const start = (current - 1) * pageSize
  const pageItems = items.slice(start, start + pageSize)

  return {
    pageItems,
    page: current,
    totalPages,
    total,
    pageSize,
    from: total === 0 ? 0 : start + 1,
    to: start + pageItems.length,
    goTo: (p) => setPage(Math.min(Math.max(1, p), totalPages)),
    changePageSize: (size) => {
      setPageSize(size)
      setPage(1)
    },
  }
}

// เลขหน้าแบบย่อ: 1 … 4 5 6 … 20 (ใช้ "…" คั่นเมื่อหน้าถูกข้าม)
function pageList(page: number, totalPages: number): (number | "gap")[] {
  if (totalPages <= 7)
    return Array.from({ length: totalPages }, (_, i) => i + 1)

  const pages = new Set([1, totalPages, page, page - 1, page + 1])
  if (page <= 3) [2, 3, 4].forEach((p) => pages.add(p))
  if (page >= totalPages - 2)
    [totalPages - 3, totalPages - 2, totalPages - 1].forEach((p) =>
      pages.add(p),
    )

  const sorted = [...pages]
    .filter((p) => p >= 1 && p <= totalPages)
    .sort((a, b) => a - b)
  const out: (number | "gap")[] = []
  let last = 0
  for (const p of sorted) {
    if (last && p - last > 1) out.push("gap")
    out.push(p)
    last = p
  }
  return out
}

export function PaginationBar<T>({
  pagination,
  unitLabel = "รายการ",
  className,
}: {
  pagination: Pagination<T>
  unitLabel?: string
  className?: string
}) {
  const { page, totalPages, total, pageSize, from, to, goTo, changePageSize } =
    pagination

  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-3.5",
        className,
      )}
    >
      <p className="text-xs text-muted-foreground">
        {total === 0
          ? `ไม่มี${unitLabel}`
          : `แสดง ${formatNumber(from)}–${formatNumber(to)} จาก ${formatNumber(total)} ${unitLabel}`}
      </p>

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">แสดงต่อหน้า</span>
          <Select
            value={String(pageSize)}
            onValueChange={(v) => changePageSize(Number(v))}
          >
            <SelectTrigger size="sm" className="w-20">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PAGE_SIZES.map((s) => (
                <SelectItem key={s} value={String(s)}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="icon-sm"
            onClick={() => goTo(page - 1)}
            disabled={page <= 1}
            aria-label="หน้าก่อนหน้า"
          >
            <ChevronLeft />
          </Button>

          {pageList(page, totalPages).map((p, i) =>
            p === "gap" ? (
              <span
                key={`gap-${i}`}
                className="px-1 text-xs text-muted-foreground"
              >
                …
              </span>
            ) : (
              <Button
                key={p}
                variant={p === page ? "default" : "ghost"}
                size="icon-sm"
                onClick={() => goTo(p)}
                aria-label={`หน้า ${p}`}
                aria-current={p === page ? "page" : undefined}
                className="text-xs font-semibold"
              >
                {p}
              </Button>
            ),
          )}

          <Button
            variant="outline"
            size="icon-sm"
            onClick={() => goTo(page + 1)}
            disabled={page >= totalPages}
            aria-label="หน้าถัดไป"
          >
            <ChevronRight />
          </Button>
        </div>
      </div>
    </div>
  )
}
