"use server"

import { headers } from "next/headers"
import { revalidatePath } from "next/cache"

import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export type ActionResult = { ok: true } | { ok: false; error: string }

// เช็ค session จริงกับ DB — Server Action ถูก POST ตรงจากภายนอกได้ ต้อง guard เอง
// (proxy.ts เช็คแค่ cookie แบบ optimistic เชื่อไม่ได้)
async function requireSession(): Promise<ActionResult | null> {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) return { ok: false, error: "กรุณาเข้าสู่ระบบก่อนทำรายการ" }
  return null
}

export type ProductInput = {
  sku: string
  name: string
  category: string
  unit: string
  quantity: number
  reorderPoint: number
  price: number
}

// ตรวจ input ฝั่ง server (อย่าเชื่อ client) — คืน error message แรกที่เจอ
function validate(
  input: ProductInput,
  opts: { requireQuantity: boolean },
): string | null {
  const required: [keyof ProductInput, string][] = [
    ["sku", "กรุณากรอกรหัส SKU"],
    ["name", "กรุณากรอกชื่อสินค้า"],
    ["category", "กรุณากรอกหมวดหมู่"],
    ["unit", "กรุณากรอกหน่วยนับ"],
  ]
  for (const [key, msg] of required) {
    if (!String(input[key] ?? "").trim()) return msg
  }

  const nonNeg: [keyof ProductInput, string][] = [
    ["reorderPoint", "จุดสั่งซื้อ"],
    ["price", "ราคา/ต้นทุน"],
  ]
  if (opts.requireQuantity) nonNeg.push(["quantity", "จำนวนคงเหลือ"])

  for (const [key, label] of nonNeg) {
    const v = input[key] as number
    if (!Number.isFinite(v) || !Number.isInteger(v) || v < 0) {
      return `${label} ต้องเป็นจำนวนเต็มที่ไม่ติดลบ`
    }
  }
  return null
}

function revalidateAll() {
  revalidatePath("/")
  revalidatePath("/products")
  revalidatePath("/history")
  revalidatePath("/reports")
  revalidatePath("/stock-in")
  revalidatePath("/stock-out")
}

export async function createProduct(
  input: ProductInput,
): Promise<ActionResult> {
  const unauth = await requireSession()
  if (unauth) return unauth

  const err = validate(input, { requireQuantity: true })
  if (err) return { ok: false, error: err }

  const sku = input.sku.trim()
  const existing = await prisma.product.findUnique({ where: { sku } })
  if (existing) return { ok: false, error: `SKU "${sku}" มีอยู่แล้วในระบบ` }

  try {
    await prisma.$transaction(async (tx) => {
      const product = await tx.product.create({
        data: {
          sku,
          name: input.name.trim(),
          category: input.category.trim(),
          unit: input.unit.trim(),
          quantity: input.quantity,
          reorderPoint: input.reorderPoint,
          price: input.price,
        },
      })
      // ถ้าตั้งยอดตั้งต้น > 0 บันทึกเป็นรายการรับเข้า "ยอดยกมา" เพื่อให้ ledger ตรงกับ quantity
      if (input.quantity > 0) {
        await tx.stockTransaction.create({
          data: {
            productId: product.id,
            type: "IN",
            quantity: input.quantity,
            note: "ยอดยกมา (ตั้งต้น)",
          },
        })
      }
    })
  } catch (e) {
    // เผื่อชน unique constraint จาก race condition
    if (e && typeof e === "object" && "code" in e && e.code === "P2002") {
      return { ok: false, error: `SKU "${sku}" มีอยู่แล้วในระบบ` }
    }
    throw e
  }

  revalidateAll()
  return { ok: true }
}

export async function updateProduct(
  id: number,
  input: ProductInput,
): Promise<ActionResult> {
  const unauth = await requireSession()
  if (unauth) return unauth

  // quantity แก้ผ่านรับเข้า/เบิกจ่ายเท่านั้น จึงไม่บังคับตรวจในนี้
  const err = validate(input, { requireQuantity: false })
  if (err) return { ok: false, error: err }

  const sku = input.sku.trim()
  const clash = await prisma.product.findFirst({
    where: { sku, id: { not: id } },
  })
  if (clash) return { ok: false, error: `SKU "${sku}" ถูกใช้กับสินค้าอื่นแล้ว` }

  try {
    await prisma.product.update({
      where: { id },
      data: {
        sku,
        name: input.name.trim(),
        category: input.category.trim(),
        unit: input.unit.trim(),
        reorderPoint: input.reorderPoint,
        price: input.price,
      },
    })
  } catch (e) {
    if (e && typeof e === "object" && "code" in e && e.code === "P2002") {
      return { ok: false, error: `SKU "${sku}" ถูกใช้กับสินค้าอื่นแล้ว` }
    }
    throw e
  }

  revalidateAll()
  return { ok: true }
}

export async function deleteProduct(id: number): Promise<ActionResult> {
  const unauth = await requireSession()
  if (unauth) return unauth

  try {
    // onDelete: Cascade จะลบ StockTransaction ของสินค้านี้ให้เอง
    await prisma.product.delete({ where: { id } })
  } catch {
    return { ok: false, error: "ไม่สามารถลบสินค้าได้ (อาจถูกลบไปแล้ว)" }
  }
  revalidateAll()
  return { ok: true }
}
