import { revalidatePath } from "next/cache"
import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))
vi.mock("next/headers", () => ({ headers: vi.fn(async () => new Headers()) }))

// createMovement เรียก getSession เองเพื่อ guard — mock ให้คืน session จริงไว้ก่อน
// เพื่อทดสอบ business logic ส่วน "ไม่มี session" มีเทสต์แยกด้านล่าง
// ต้องใช้ vi.hoisted เพราะ factory ของ vi.mock ถูก hoist ขึ้นบนสุดของไฟล์
const { getSession } = vi.hoisted(() => ({ getSession: vi.fn() }))
vi.mock("@/lib/auth", () => ({ auth: { api: { getSession } } }))

import { prismaMock } from "../mocks/prisma"

import { createMovement } from "@/app/(app)/stock/actions"

// mockReset(prismaMock) ใน __tests__/mocks/prisma.ts รันก่อนทุกเทสต์และล้าง mockImplementation ด้วย
// จึงต้อง set ใหม่ทุกครั้งใน beforeEach ของไฟล์นี้ (ต้อง register หลัง beforeEach ของ mocks/prisma.ts)
beforeEach(() => {
  // $transaction ต้องเรียก callback จริง มิฉะนั้นเทสต์ atomicity จะไม่มีความหมาย
  prismaMock.$transaction.mockImplementation(async (cb) => cb(prismaMock))
  // default: ล็อกอินอยู่ — เทสต์ที่ต้องการ "ไม่มี session" override เป็น null เอง
  getSession.mockResolvedValue({ user: { id: "u1" }, session: {} })
})

function baseProduct(
  overrides: Partial<{
    id: number
    name: string
    quantity: number
    unit: string
  }> = {},
) {
  return {
    id: 1,
    name: "กระดาษ A4",
    quantity: 50,
    unit: "รีม",
    ...overrides,
  }
}

describe("createMovement — เบิกจ่าย (OUT)", () => {
  it("เบิกปกติเมื่อของพอ ต้องลด quantity และสร้าง StockTransaction type OUT ใน transaction เดียวกัน", async () => {
    // arrange
    prismaMock.product.findUnique.mockResolvedValue(
      baseProduct({ quantity: 50 }) as never,
    )
    prismaMock.product.updateMany.mockResolvedValue({ count: 1 })
    prismaMock.stockTransaction.create.mockResolvedValue({} as never)
    prismaMock.product.findUniqueOrThrow.mockResolvedValue({
      quantity: 30,
    } as never)

    // act
    const result = await createMovement({
      productId: 1,
      type: "OUT",
      quantity: 20,
    })

    // assert
    expect(result).toEqual({ ok: true, newQuantity: 30 })
    expect(prismaMock.product.updateMany).toHaveBeenCalledWith({
      where: { id: 1, quantity: { gte: 20 } },
      data: { quantity: { decrement: 20 } },
    })
    expect(prismaMock.stockTransaction.create).toHaveBeenCalledWith({
      data: { productId: 1, type: "OUT", quantity: 20, note: null },
    })
  })

  it("เบิกเกินจำนวนคงเหลือต้อง rollback ทั้งก้อน — ไม่มี StockTransaction ถูกสร้าง และคืน error ภาษาไทย", async () => {
    // arrange
    prismaMock.product.findUnique.mockResolvedValue(
      baseProduct({ quantity: 5, name: "ปากกา", unit: "ด้าม" }) as never,
    )
    // updateMany ไม่เจอแถวที่ quantity >= qty เพราะของไม่พอ → count 0
    prismaMock.product.updateMany.mockResolvedValue({ count: 0 })

    // act
    const result = await createMovement({
      productId: 1,
      type: "OUT",
      quantity: 10,
    })

    // assert
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.error).toContain("สต็อกไม่พอ")
      expect(result.error).toContain("ปากกา")
    }
    expect(prismaMock.stockTransaction.create).not.toHaveBeenCalled()
    expect(prismaMock.product.findUniqueOrThrow).not.toHaveBeenCalled()
  })

  it("boundary: เบิกพอดีเท่าจำนวนที่มี (quantity === qty) ต้องผ่านและเหลือ 0", async () => {
    // arrange
    prismaMock.product.findUnique.mockResolvedValue(
      baseProduct({ quantity: 10 }) as never,
    )
    prismaMock.product.updateMany.mockResolvedValue({ count: 1 })
    prismaMock.stockTransaction.create.mockResolvedValue({} as never)
    prismaMock.product.findUniqueOrThrow.mockResolvedValue({
      quantity: 0,
    } as never)

    // act
    const result = await createMovement({
      productId: 1,
      type: "OUT",
      quantity: 10,
    })

    // assert
    expect(result).toEqual({ ok: true, newQuantity: 0 })
    expect(prismaMock.product.updateMany).toHaveBeenCalledWith({
      where: { id: 1, quantity: { gte: 10 } },
      data: { quantity: { decrement: 10 } },
    })
  })

  it("boundary: เบิกเกินที่มีอยู่ไป 1 หน่วย (qty === quantity + 1) ต้องไม่ผ่านและไม่สร้าง StockTransaction", async () => {
    // arrange
    prismaMock.product.findUnique.mockResolvedValue(
      baseProduct({ quantity: 10 }) as never,
    )
    // จำลองพฤติกรรมจริงของ updateMany({ where: { quantity: { gte: 11 } } }) เมื่อ quantity จริงคือ 10 → ไม่เจอแถว
    prismaMock.product.updateMany.mockResolvedValue({ count: 0 })

    // act
    const result = await createMovement({
      productId: 1,
      type: "OUT",
      quantity: 11,
    })

    // assert
    expect(result.ok).toBe(false)
    expect(prismaMock.stockTransaction.create).not.toHaveBeenCalled()
  })

  it("กัน race condition: findUnique ตอนแรกเห็นว่าของพอ แต่มีคนตัดสต็อกไปก่อนจน updateMany คืน count 0 ต้อง rollback ไม่ตัดติดลบ", async () => {
    // arrange — findUnique เห็น quantity 15 (พอสำหรับขอเบิก 10) แต่ระหว่างนั้นมี transaction คู่แข่งตัดสต็อกไปจนเหลือไม่พอ
    // ทำให้ updateMany({ where: { quantity: { gte: 10 } } }) ไม่เจอแถวที่ตรงเงื่อนไขอีกต่อไป (count: 0)
    prismaMock.product.findUnique.mockResolvedValue(
      baseProduct({ quantity: 15 }) as never,
    )
    prismaMock.product.updateMany.mockResolvedValue({ count: 0 })

    // act
    const result = await createMovement({
      productId: 1,
      type: "OUT",
      quantity: 10,
    })

    // assert
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toContain("สต็อกไม่พอ")
    // ต้องไม่มีการเขียนใด ๆ ค้างจากฝั่งที่แพ้ race — ไม่สร้าง transaction และไม่อ่านค่าหลังตัด
    expect(prismaMock.stockTransaction.create).not.toHaveBeenCalled()
    expect(prismaMock.product.findUniqueOrThrow).not.toHaveBeenCalled()
  })

  it("จำลอง 2 คำขอเบิกพร้อมกันที่ของไม่พอสำหรับทั้งคู่ ต้องสำเร็จได้แค่รายการเดียว (พิสูจน์ว่าใช้ atomic conditional update ไม่ใช่ read-then-write)", async () => {
    // arrange — สต็อกจริงในฐานข้อมูลเหลือ 10 มี 2 คำขอยิงพร้อมกัน ขอเบิกคำขอละ 6 (รวมกันเกิน 10 แต่แต่ละคำขอเดี่ยว ๆ ดูเหมือนพอ)
    // จำลองพฤติกรรมของ DB จริงที่ updateMany({ where: { quantity: { gte } } }) เป็น atomic conditional update:
    // คำขอไหนถึงคิวก่อนจะเห็น state ล่าสุดเสมอ (ไม่ใช่ state ที่ค้างจาก findUnique ตอนต้น) จึงมีแค่คำขอเดียวที่หักผ่าน
    let stockInDb = 10
    prismaMock.product.findUnique.mockResolvedValue(
      baseProduct({ quantity: stockInDb }) as never,
    )
    prismaMock.product.updateMany.mockImplementation(((args: {
      where?: { quantity?: { gte?: number } }
    }) => {
      const gte = args.where?.quantity?.gte ?? 0
      if (stockInDb >= gte) {
        stockInDb -= gte
        return Promise.resolve({ count: 1 })
      }
      return Promise.resolve({ count: 0 })
    }) as never)
    prismaMock.stockTransaction.create.mockResolvedValue({} as never)
    prismaMock.product.findUniqueOrThrow.mockImplementation(
      (() => Promise.resolve({ quantity: stockInDb })) as never,
    )

    // act — ยิงสองคำขอพร้อมกันด้วย Promise.all จำลอง concurrent request
    const [r1, r2] = await Promise.all([
      createMovement({ productId: 1, type: "OUT", quantity: 6 }),
      createMovement({ productId: 1, type: "OUT", quantity: 6 }),
    ])

    // assert — ต้องมีแค่รายการเดียวที่สำเร็จ อีกรายการต้อง fail ด้วยข้อความ "สต็อกไม่พอ" และไม่ตัดสต็อกซ้ำ/ติดลบ
    const results = [r1, r2]
    const succeeded = results.filter((r) => r.ok)
    const failed = results.filter((r) => !r.ok)
    expect(succeeded).toHaveLength(1)
    expect(failed).toHaveLength(1)
    if (!failed[0].ok) expect(failed[0].error).toContain("สต็อกไม่พอ")
    expect(prismaMock.stockTransaction.create).toHaveBeenCalledTimes(1)
    expect(stockInDb).toBe(4)
  })

  it.each([0, -5, 1.5])(
    "จำนวนไม่ถูกต้อง (%s) ต้องคืน error ภาษาไทยโดยไม่แตะฐานข้อมูลเลย",
    async (invalidQty) => {
      // arrange — ไม่ต้อง mock findUnique เพราะคาดว่าจะไม่ถูกเรียก

      // act
      const result = await createMovement({
        productId: 1,
        type: "OUT",
        quantity: invalidQty,
      })

      // assert
      expect(result).toEqual({
        ok: false,
        error: "จำนวนต้องเป็นจำนวนเต็มที่มากกว่า 0",
      })
      expect(prismaMock.product.findUnique).not.toHaveBeenCalled()
      expect(prismaMock.$transaction).not.toHaveBeenCalled()
    },
  )

  it("เบิกสินค้าที่ไม่มีอยู่จริงต้องคืน error ภาษาไทยและไม่เข้า transaction", async () => {
    // arrange
    prismaMock.product.findUnique.mockResolvedValue(null)

    // act
    const result = await createMovement({
      productId: 999,
      type: "OUT",
      quantity: 5,
    })

    // assert
    expect(result).toEqual({ ok: false, error: "ไม่พบสินค้าที่เลือก" })
    expect(prismaMock.$transaction).not.toHaveBeenCalled()
  })

  it("ไม่มี session ต้องถูกปฏิเสธและไม่แตะฐานข้อมูลเลย", async () => {
    // arrange
    getSession.mockResolvedValue(null as never)

    // act
    const result = await createMovement({
      productId: 1,
      type: "OUT",
      quantity: 5,
    })

    // assert
    expect(result).toEqual({
      ok: false,
      error: "กรุณาเข้าสู่ระบบก่อนทำรายการ",
    })
    expect(prismaMock.product.findUnique).not.toHaveBeenCalled()
    expect(prismaMock.$transaction).not.toHaveBeenCalled()
  })

  it("สำเร็จแล้วต้อง revalidate หน้าที่แสดงจำนวนสต็อก", async () => {
    // arrange
    prismaMock.product.findUnique.mockResolvedValue(
      baseProduct({ quantity: 50 }) as never,
    )
    prismaMock.product.updateMany.mockResolvedValue({ count: 1 })
    prismaMock.stockTransaction.create.mockResolvedValue({} as never)
    prismaMock.product.findUniqueOrThrow.mockResolvedValue({
      quantity: 30,
    } as never)

    // act
    await createMovement({ productId: 1, type: "OUT", quantity: 20 })

    // assert
    expect(revalidatePath).toHaveBeenCalledWith("/products")
    expect(revalidatePath).toHaveBeenCalledWith("/history")
  })
})

describe("createMovement — รับเข้า (IN)", () => {
  it("รับเข้าปกติ ต้องเพิ่ม quantity และสร้าง StockTransaction type IN ใน transaction เดียวกัน (ไม่ผ่าน updateMany แบบฝั่งเบิก)", async () => {
    // arrange
    prismaMock.product.findUnique.mockResolvedValue(
      baseProduct({ quantity: 50 }) as never,
    )
    prismaMock.product.update.mockResolvedValue({} as never)
    prismaMock.stockTransaction.create.mockResolvedValue({} as never)
    prismaMock.product.findUniqueOrThrow.mockResolvedValue({
      quantity: 70,
    } as never)

    // act
    const result = await createMovement({
      productId: 1,
      type: "IN",
      quantity: 20,
      note: "รับจากผู้จัดจำหน่าย",
    })

    // assert
    expect(result).toEqual({ ok: true, newQuantity: 70 })
    expect(prismaMock.product.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: { quantity: { increment: 20 } },
    })
    // ฝั่งรับเข้าต้องไม่ผ่าน path กันเบิกเกินของฝั่งเบิก (updateMany ไม่ควรถูกเรียก)
    expect(prismaMock.product.updateMany).not.toHaveBeenCalled()
    expect(prismaMock.stockTransaction.create).toHaveBeenCalledWith({
      data: {
        productId: 1,
        type: "IN",
        quantity: 20,
        note: "รับจากผู้จัดจำหน่าย",
      },
    })
  })

  it("boundary: รับเข้าสินค้าที่ quantity เป็น 0 ต้องเพิ่มได้ปกติ ไม่ติด guard ของฝั่งเบิก", async () => {
    // arrange
    prismaMock.product.findUnique.mockResolvedValue(
      baseProduct({ quantity: 0 }) as never,
    )
    prismaMock.product.update.mockResolvedValue({} as never)
    prismaMock.stockTransaction.create.mockResolvedValue({} as never)
    prismaMock.product.findUniqueOrThrow.mockResolvedValue({
      quantity: 5,
    } as never)

    // act
    const result = await createMovement({
      productId: 1,
      type: "IN",
      quantity: 5,
    })

    // assert
    expect(result).toEqual({ ok: true, newQuantity: 5 })
  })

  it.each([0, -3, 2.2])(
    "จำนวนไม่ถูกต้อง (%s) สำหรับรับเข้าต้องคืน error ภาษาไทยโดยไม่แตะฐานข้อมูลเลย",
    async (invalidQty) => {
      // act
      const result = await createMovement({
        productId: 1,
        type: "IN",
        quantity: invalidQty,
      })

      // assert
      expect(result).toEqual({
        ok: false,
        error: "จำนวนต้องเป็นจำนวนเต็มที่มากกว่า 0",
      })
      expect(prismaMock.product.findUnique).not.toHaveBeenCalled()
      expect(prismaMock.$transaction).not.toHaveBeenCalled()
    },
  )

  it("รับเข้าสินค้าที่ไม่มีอยู่จริงต้องคืน error ภาษาไทยและไม่เข้า transaction", async () => {
    // arrange
    prismaMock.product.findUnique.mockResolvedValue(null)

    // act
    const result = await createMovement({
      productId: 999,
      type: "IN",
      quantity: 5,
    })

    // assert
    expect(result).toEqual({ ok: false, error: "ไม่พบสินค้าที่เลือก" })
    expect(prismaMock.$transaction).not.toHaveBeenCalled()
  })
})
