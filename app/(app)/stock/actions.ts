"use server"

import { headers } from "next/headers"
import { revalidatePath } from "next/cache"

import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export type MovementType = "IN" | "OUT"

export type MovementInput = {
  productId: number
  type: MovementType
  quantity: number
  note?: string
}

export type MovementResult =
  { ok: true; newQuantity: number } | { ok: false; error: string }

// ใช้ throw ภายใน $transaction เพื่อ rollback เมื่อสต็อกไม่พอ (ไม่มีการเขียนใด ๆ ค้าง)
class OverdrawError extends Error {}

export async function createMovement(
  input: MovementInput,
): Promise<MovementResult> {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) return { ok: false, error: "กรุณาเข้าสู่ระบบก่อนทำรายการ" }

  const qty = input.quantity
  if (!Number.isInteger(qty) || qty <= 0) {
    return { ok: false, error: "จำนวนต้องเป็นจำนวนเต็มที่มากกว่า 0" }
  }

  const product = await prisma.product.findUnique({
    where: { id: input.productId },
    select: { id: true, name: true, quantity: true, unit: true },
  })
  if (!product) return { ok: false, error: "ไม่พบสินค้าที่เลือก" }

  const note = input.note?.trim() || null

  try {
    const newQuantity = await prisma.$transaction(async (tx) => {
      if (input.type === "OUT") {
        // กันเบิกเกินแบบ atomic: หักเฉพาะเมื่อ quantity >= qty ในคำสั่งเดียว
        // ถ้า count === 0 แปลว่าของไม่พอ (หรือมีคนตัดไปก่อน) → โยน error เพื่อ rollback
        const res = await tx.product.updateMany({
          where: { id: input.productId, quantity: { gte: qty } },
          data: { quantity: { decrement: qty } },
        })
        if (res.count === 0) throw new OverdrawError()
      } else {
        await tx.product.update({
          where: { id: input.productId },
          data: { quantity: { increment: qty } },
        })
      }

      await tx.stockTransaction.create({
        data: {
          productId: input.productId,
          type: input.type,
          quantity: qty,
          note,
        },
      })

      const updated = await tx.product.findUniqueOrThrow({
        where: { id: input.productId },
        select: { quantity: true },
      })
      return updated.quantity
    })

    revalidatePath("/")
    revalidatePath("/products")
    revalidatePath("/history")
    revalidatePath("/reports")
    revalidatePath("/stock-in")
    revalidatePath("/stock-out")

    return { ok: true, newQuantity }
  } catch (e) {
    if (e instanceof OverdrawError) {
      return {
        ok: false,
        error: `สต็อกไม่พอ — "${product.name}" คงเหลือ ${product.quantity} ${product.unit} แต่ขอเบิก ${qty}`,
      }
    }
    // สินค้าถูกลบไประหว่างทำรายการ (updateManyเจอ แต่ create/findUniqueOrThrow ไม่เจอ)
    if (e && typeof e === "object" && "code" in e && e.code === "P2025") {
      return { ok: false, error: "ไม่พบสินค้านี้ในระบบ (อาจถูกลบไปแล้ว)" }
    }
    return { ok: false, error: "บันทึกรายการไม่สำเร็จ กรุณาลองใหม่อีกครั้ง" }
  }
}
