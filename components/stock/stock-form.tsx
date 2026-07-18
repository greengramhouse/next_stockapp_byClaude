"use client"

import { useMemo, useState, useTransition } from "react"
import { CheckCircle2, ShieldCheck } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Panel } from "@/components/app/panel"
import { useToast } from "@/components/app/toast"
import { cn } from "@/lib/utils"
import { formatNumber } from "@/lib/format"
import { createMovement, type MovementType } from "@/app/(app)/stock/actions"

export type StockProduct = {
  id: number
  sku: string
  name: string
  unit: string
  quantity: number
}

export function StockForm({
  type,
  products,
}: {
  type: MovementType
  products: StockProduct[]
}) {
  const isOut = type === "OUT"
  const [productId, setProductId] = useState<string>(
    products[0] ? String(products[0].id) : "",
  )
  const [qtyStr, setQtyStr] = useState("1")
  const [note, setNote] = useState("")
  const [pending, startTransition] = useTransition()
  const toast = useToast()

  const selected = useMemo(
    () => products.find((p) => String(p.id) === productId) ?? null,
    [products, productId],
  )

  const qty = parseInt(qtyStr || "0", 10)
  const validQty = Number.isInteger(qty) && qty > 0
  const current = selected?.quantity ?? 0
  const overdraw = isOut && validQty && qty > current
  const canSubmit = !!selected && validQty && !overdraw && !pending

  const after = useMemo(() => {
    if (!selected || !validQty || overdraw) return null
    return isOut ? current - qty : current + qty
  }, [selected, validQty, overdraw, isOut, current, qty])

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!selected) return
    startTransition(async () => {
      try {
        const res = await createMovement({
          productId: selected.id,
          type,
          quantity: qty,
          note,
        })
        if (res.ok) {
          toast.success(
            isOut
              ? `เบิกจ่าย ${formatNumber(qty)} ${selected.unit} สำเร็จ`
              : `รับเข้า ${formatNumber(qty)} ${selected.unit} สำเร็จ`,
          )
          setQtyStr("1")
          setNote("")
        } else {
          toast.error(res.error)
        }
      } catch {
        toast.error("เกิดข้อผิดพลาดที่ไม่คาดคิด กรุณาลองใหม่อีกครั้ง")
      }
    })
  }

  const accent = isOut ? "text-primary-dark" : "text-success"
  const deltaSign = isOut ? "-" : "+"

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.4fr_1fr]">
      {/* Form card */}
      <Panel className="p-5 sm:p-6">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label className="text-xs font-semibold text-muted-foreground">
              เลือกสินค้า
            </Label>
            <Select value={productId} onValueChange={setProductId}>
              <SelectTrigger className="h-11 w-full">
                <SelectValue placeholder="เลือกสินค้า" />
              </SelectTrigger>
              <SelectContent>
                {products.map((p) => (
                  <SelectItem key={p.id} value={String(p.id)}>
                    {p.sku} · {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {selected && (
              <p className="text-xs text-muted-foreground">
                คงเหลือปัจจุบัน {formatNumber(current)} {selected.unit}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label className="text-xs font-semibold text-muted-foreground">
              {isOut ? "จำนวนที่เบิก" : "จำนวนที่รับเข้า"}
            </Label>
            <Input
              type="number"
              min={1}
              value={qtyStr}
              onChange={(e) => setQtyStr(e.target.value)}
              className={cn(
                "h-11",
                overdraw && "border-error ring-2 ring-error/20",
              )}
              aria-invalid={overdraw}
            />
            {overdraw && (
              <p className="text-xs font-medium text-error">
                เบิกเกินจำนวนคงเหลือ ({formatNumber(current)} {selected?.unit})
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label className="text-xs font-semibold text-muted-foreground">
              หมายเหตุ (ไม่บังคับ)
            </Label>
            <Textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="ระบุผู้เบิก / เอกสารอ้างอิง"
              rows={4}
            />
          </div>

          <Button
            type="submit"
            disabled={!canSubmit}
            className="gg-gradient h-12 w-full text-white shadow-[var(--shadow-button)] hover:opacity-95 disabled:opacity-50"
          >
            <CheckCircle2 />
            {isOut ? "ยืนยันการเบิกจ่าย" : "ยืนยันรับเข้า"}
          </Button>
        </form>
      </Panel>

      {/* Live summary */}
      <div className="flex flex-col gap-4">
        <Panel className="p-5">
          <h3 className="mb-4 text-sm font-bold text-foreground">สรุปรายการ</h3>
          <dl className="flex flex-col gap-3 text-sm">
            <div className="flex items-center justify-between">
              <dt className="text-muted-foreground">คงเหลือปัจจุบัน</dt>
              <dd className="font-semibold">
                {selected ? `${formatNumber(current)} ${selected.unit}` : "—"}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-muted-foreground">
                {isOut ? "จำนวนที่เบิก" : "จำนวนที่รับเข้า"}
              </dt>
              <dd className={cn("font-bold", accent)}>
                {validQty ? `${deltaSign}${formatNumber(qty)}` : "—"}
              </dd>
            </div>
            <div className="border-t border-border pt-3">
              <div className="flex items-center justify-between">
                <dt className="font-semibold text-foreground">
                  คงเหลือหลังทำรายการ
                </dt>
                <dd className="text-lg font-bold text-foreground">
                  {after !== null && selected
                    ? `${formatNumber(after)} ${selected.unit}`
                    : "—"}
                </dd>
              </div>
            </div>
          </dl>
        </Panel>

        <div className="flex items-start gap-2.5 rounded-2xl border border-primary/20 bg-primary-tint px-4 py-3.5 text-sm text-primary-dark">
          <ShieldCheck className="mt-0.5 size-5 shrink-0" />
          <p>
            ทุกการทำรายการอัปเดตยอดคงเหลือและบันทึกประวัติพร้อมกันแบบ atomic
            {isOut && " และกันเบิกเกินจำนวนที่มีในสต็อกโดยอัตโนมัติ"}
          </p>
        </div>
      </div>
    </div>
  )
}
