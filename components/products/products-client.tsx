"use client"

import { useMemo, useState, useTransition } from "react"
import { Pencil, Plus, Search, Trash2 } from "lucide-react"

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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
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
import { StatusBadge } from "@/components/app/status-badge"
import { useToast } from "@/components/app/toast"
import { formatBaht, formatNumber } from "@/lib/format"
import { ProductDialog, type ProductRow } from "./product-dialog"
import { deleteProduct } from "@/app/(app)/products/actions"

export function ProductsClient({ products }: { products: ProductRow[] }) {
  const [query, setQuery] = useState("")
  const [category, setCategory] = useState("all")
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<ProductRow | null>(null)
  const [deleting, setDeleting] = useState<ProductRow | null>(null)
  const [pending, startTransition] = useTransition()
  const toast = useToast()

  const categories = useMemo(
    () => Array.from(new Set(products.map((p) => p.category))).sort(),
    [products],
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return products.filter((p) => {
      const matchQ =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q)
      const matchCat = category === "all" || p.category === category
      return matchQ && matchCat
    })
  }, [products, query, category])

  // แบ่งหน้าหลังกรองเสมอ — เปลี่ยนเงื่อนไขค้นหาเมื่อไหร่จะเด้งกลับหน้า 1
  const pagination = usePagination(filtered, `${query}|${category}`)

  function openAdd() {
    setEditing(null)
    setDialogOpen(true)
  }

  function openEdit(p: ProductRow) {
    setEditing(p)
    setDialogOpen(true)
  }

  function confirmDelete() {
    if (!deleting) return
    const target = deleting
    startTransition(async () => {
      const res = await deleteProduct(target.id)
      if (res.ok) {
        toast.success(`ลบ "${target.name}" แล้ว`)
        setDeleting(null)
      } else {
        toast.error(res.error)
      }
    })
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-56 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ค้นหาชื่อสินค้า หรือ SKU..."
            className="h-11 pl-9"
          />
        </div>
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger className="h-11 min-w-40">
            <SelectValue placeholder="หมวดหมู่" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">ทุกหมวดหมู่</SelectItem>
            {categories.map((c) => (
              <SelectItem key={c} value={c}>
                {c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button className="h-11" onClick={openAdd}>
          <Plus />
          เพิ่มสินค้า
        </Button>
      </div>

      {/* Table */}
      <Panel className="overflow-hidden">
        <div className="overflow-x-auto">
          <Table className="min-w-[840px]">
            <TableHeader>
              <TableRow className="bg-background-alt hover:bg-background-alt">
                <TableHead className="text-muted-foreground">SKU</TableHead>
                <TableHead className="text-muted-foreground">
                  ชื่อสินค้า
                </TableHead>
                <TableHead className="text-right text-muted-foreground">
                  คงเหลือ
                </TableHead>
                <TableHead className="text-right text-muted-foreground">
                  จุดสั่งซื้อ
                </TableHead>
                <TableHead className="text-right text-muted-foreground">
                  มูลค่ารวม
                </TableHead>
                <TableHead className="text-muted-foreground">สถานะ</TableHead>
                <TableHead className="text-right text-muted-foreground">
                  จัดการ
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pagination.pageItems.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {p.sku}
                  </TableCell>
                  <TableCell>
                    <div className="font-semibold text-foreground">
                      {p.name}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {p.category}
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <span className="font-bold">
                      {formatNumber(p.quantity)}
                    </span>{" "}
                    <span className="text-xs text-muted-foreground">
                      {p.unit}
                    </span>
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground">
                    {formatNumber(p.reorderPoint)}
                  </TableCell>
                  <TableCell className="text-right font-semibold">
                    {formatBaht(p.quantity * p.price)}
                  </TableCell>
                  <TableCell>
                    <StatusBadge
                      quantity={p.quantity}
                      reorderPoint={p.reorderPoint}
                    />
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1.5">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="text-primary hover:bg-primary-tint hover:text-primary-dark"
                        onClick={() => openEdit(p)}
                        aria-label={`แก้ไข ${p.name}`}
                      >
                        <Pencil />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="text-error hover:bg-error-bg hover:text-error"
                        onClick={() => setDeleting(p)}
                        aria-label={`ลบ ${p.name}`}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {filtered.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    className="py-10 text-center text-muted-foreground"
                  >
                    ไม่พบสินค้าที่ตรงกับเงื่อนไข
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
        <PaginationBar pagination={pagination} unitLabel="รายการ" />
      </Panel>

      <ProductDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        product={editing}
      />

      {/* Delete confirm */}
      <Dialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <DialogContent className="max-w-[420px]">
          <DialogHeader>
            <DialogTitle>ลบสินค้า</DialogTitle>
            <DialogDescription>
              ยืนยันการลบ &ldquo;{deleting?.name}&rdquo; ({deleting?.sku})?
              ประวัติการ เคลื่อนไหวของสินค้านี้จะถูกลบไปด้วย
              และไม่สามารถกู้คืนได้
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleting(null)}
              disabled={pending}
            >
              ยกเลิก
            </Button>
            <Button
              className="bg-error text-white hover:bg-error/90"
              onClick={confirmDelete}
              disabled={pending}
            >
              {pending ? "กำลังลบ..." : "ลบสินค้า"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
