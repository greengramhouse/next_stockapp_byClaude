"use client"

import { useMemo, useState } from "react"
import { Download, Search } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Panel } from "@/components/app/panel"
import { PaginationBar, usePagination } from "@/components/app/pagination"
import { cn } from "@/lib/utils"
import { formatDateTime, formatNumber } from "@/lib/format"
import { rangeLabels, rangeStart, type RangeKey } from "@/lib/range"

export type TxRow = {
  id: number
  sku: string
  name: string
  unit: string
  type: "IN" | "OUT"
  quantity: number
  note: string | null
  createdAt: string // ISO
}

export function HistoryClient({ transactions }: { transactions: TxRow[] }) {
  const [query, setQuery] = useState("")
  const [type, setType] = useState<"all" | "IN" | "OUT">("all")
  const [range, setRange] = useState<RangeKey>("all")

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const start = rangeStart(range)?.getTime() ?? null
    return transactions.filter((t) => {
      const matchQ =
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.sku.toLowerCase().includes(q) ||
        (t.note ?? "").toLowerCase().includes(q)
      const matchType = type === "all" || t.type === type
      const matchRange =
        start === null || new Date(t.createdAt).getTime() >= start
      return matchQ && matchType && matchRange
    })
  }, [transactions, query, type, range])

  // แบ่งหน้าหลังกรองเสมอ — เปลี่ยนเงื่อนไขค้นหาเมื่อไหร่จะเด้งกลับหน้า 1
  const pagination = usePagination(filtered, `${query}|${type}|${range}`)

  const exportUrl = useMemo(() => {
    const params = new URLSearchParams()
    if (query.trim()) params.set("q", query.trim())
    if (type !== "all") params.set("type", type)
    if (range !== "all") params.set("range", range)
    const qs = params.toString()
    return `/api/export/history${qs ? `?${qs}` : ""}`
  }, [query, type, range])

  return (
    <div className="flex flex-col gap-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-56 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ค้นหาสินค้า SKU หรือหมายเหตุ..."
            className="h-11 pl-9"
          />
        </div>
        <Select value={type} onValueChange={(v) => setType(v as typeof type)}>
          <SelectTrigger className="h-11 min-w-32">
            <SelectValue placeholder="ประเภท" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">ทุกประเภท</SelectItem>
            <SelectItem value="IN">รับเข้า</SelectItem>
            <SelectItem value="OUT">เบิกจ่าย</SelectItem>
          </SelectContent>
        </Select>
        <Select value={range} onValueChange={(v) => setRange(v as RangeKey)}>
          <SelectTrigger className="h-11 min-w-36">
            <SelectValue placeholder="ช่วงเวลา" />
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(rangeLabels) as RangeKey[]).map((k) => (
              <SelectItem key={k} value={k}>
                {rangeLabels[k]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button asChild variant="outline" className="h-11">
          <a href={exportUrl} download>
            <Download />
            Export CSV
          </a>
        </Button>
      </div>

      {/* Table */}
      <Panel className="overflow-hidden">
        <div className="overflow-x-auto">
          <Table className="min-w-190">
            <TableHeader>
              <TableRow className="bg-background-alt hover:bg-background-alt">
                <TableHead className="text-muted-foreground">SKU</TableHead>
                <TableHead className="text-muted-foreground">สินค้า</TableHead>
                <TableHead className="text-muted-foreground">ประเภท</TableHead>
                <TableHead className="text-right text-muted-foreground">
                  จำนวน
                </TableHead>
                <TableHead className="text-muted-foreground">
                  หมายเหตุ
                </TableHead>
                <TableHead className="text-muted-foreground">เวลา</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pagination.pageItems.map((t) => {
                const isIn = t.type === "IN"
                return (
                  <TableRow key={t.id}>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {t.sku}
                    </TableCell>
                    <TableCell className="font-semibold text-foreground">
                      {t.name}
                    </TableCell>
                    <TableCell>
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
                          isIn
                            ? "bg-success-bg text-success-text"
                            : "bg-error-bg text-error-text",
                        )}
                      >
                        <span
                          className={cn(
                            "size-1.5 rounded-full",
                            isIn ? "bg-success" : "bg-error",
                          )}
                        />
                        {isIn ? "รับเข้า" : "เบิกจ่าย"}
                      </span>
                    </TableCell>
                    <TableCell
                      className={cn(
                        "text-right font-bold",
                        isIn ? "text-success" : "text-primary-dark",
                      )}
                    >
                      {isIn ? "+" : "-"}
                      {formatNumber(t.quantity)}
                    </TableCell>
                    <TableCell className="max-w-56 truncate text-sm text-muted-foreground">
                      {t.note || "—"}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                      {formatDateTime(new Date(t.createdAt))}
                    </TableCell>
                  </TableRow>
                )
              })}
              {filtered.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="py-10 text-center text-muted-foreground"
                  >
                    ไม่พบรายการที่ตรงกับเงื่อนไข
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
        <PaginationBar pagination={pagination} unitLabel="รายการ" />
      </Panel>
    </div>
  )
}
