"use client"

import { useState, useTransition } from "react"

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useToast } from "@/components/app/toast"
import {
  createProduct,
  updateProduct,
  type ProductInput,
} from "@/app/(app)/products/actions"

export type ProductRow = {
  id: number
  sku: string
  name: string
  category: string
  unit: string
  quantity: number
  reorderPoint: number
  price: number
}

type FormState = {
  sku: string
  name: string
  category: string
  unit: string
  quantity: string
  reorderPoint: string
  price: string
}

const empty: FormState = {
  sku: "",
  name: "",
  category: "",
  unit: "",
  quantity: "0",
  reorderPoint: "10",
  price: "0",
}

function toForm(p: ProductRow): FormState {
  return {
    sku: p.sku,
    name: p.name,
    category: p.category,
    unit: p.unit,
    quantity: String(p.quantity),
    reorderPoint: String(p.reorderPoint),
    price: String(p.price),
  }
}

export function ProductDialog({
  open,
  onOpenChange,
  product,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  product?: ProductRow | null
}) {
  const isEdit = !!product
  const [form, setForm] = useState<FormState>(empty)
  const [pending, startTransition] = useTransition()
  const toast = useToast()

  // reset ฟอร์มตอน modal เปลี่ยนเป็นเปิด (adjust state ระหว่าง render — ไม่ใช้ effect)
  const [wasOpen, setWasOpen] = useState(false)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) setForm(product ? toForm(product) : empty)
  }

  function set<K extends keyof FormState>(key: K, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const input: ProductInput = {
      sku: form.sku,
      name: form.name,
      category: form.category,
      unit: form.unit,
      quantity: parseInt(form.quantity || "0", 10),
      reorderPoint: parseInt(form.reorderPoint || "0", 10),
      price: parseInt(form.price || "0", 10),
    }

    startTransition(async () => {
      const res = isEdit
        ? await updateProduct(product!.id, input)
        : await createProduct(input)
      if (res.ok) {
        toast.success(isEdit ? "บันทึกการแก้ไขแล้ว" : "เพิ่มสินค้าใหม่แล้ว")
        onOpenChange(false)
      } else {
        toast.error(res.error)
      }
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[480px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "แก้ไขสินค้า" : "เพิ่มสินค้าใหม่"}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? "แก้ไขข้อมูลสินค้า (ปรับจำนวนคงเหลือผ่านหน้ารับเข้า/เบิกจ่าย)"
              : "กรอกข้อมูลสินค้าให้ครบถ้วน SKU ต้องไม่ซ้ำกับที่มีอยู่"}
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 gap-4 sm:grid-cols-2"
        >
          <Field label="รหัส SKU">
            <Input
              value={form.sku}
              onChange={(e) => set("sku", e.target.value)}
              placeholder="SKU-1008"
              autoFocus={!isEdit}
            />
          </Field>
          <Field label="ชื่อสินค้า">
            <Input
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              placeholder="ชื่อสินค้า"
            />
          </Field>
          <Field label="หมวดหมู่">
            <Input
              value={form.category}
              onChange={(e) => set("category", e.target.value)}
              placeholder="หมวดหมู่"
            />
          </Field>
          <Field label="หน่วยนับ">
            <Input
              value={form.unit}
              onChange={(e) => set("unit", e.target.value)}
              placeholder="ชิ้น / กล่อง"
            />
          </Field>
          <Field label="จำนวนคงเหลือ">
            <Input
              type="number"
              min={0}
              value={form.quantity}
              onChange={(e) => set("quantity", e.target.value)}
              disabled={isEdit}
              title={isEdit ? "ปรับผ่านรับเข้า/เบิกจ่าย" : undefined}
            />
          </Field>
          <Field label="จุดสั่งซื้อ (Reorder Point)">
            <Input
              type="number"
              min={0}
              value={form.reorderPoint}
              onChange={(e) => set("reorderPoint", e.target.value)}
            />
          </Field>
          <div className="sm:col-span-2">
            <Field label="ราคา/ต้นทุน (บาท)">
              <Input
                type="number"
                min={0}
                value={form.price}
                onChange={(e) => set("price", e.target.value)}
              />
            </Field>
          </div>

          <DialogFooter className="sm:col-span-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={pending}
            >
              ยกเลิก
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "กำลังบันทึก..." : isEdit ? "บันทึก" : "เพิ่มสินค้า"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function Field({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label className="text-xs font-semibold text-muted-foreground">
        {label}
      </Label>
      {children}
    </div>
  )
}
