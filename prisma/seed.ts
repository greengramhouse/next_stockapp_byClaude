import "dotenv/config"

import { PrismaPg } from "@prisma/adapter-pg"

import { PrismaClient } from "../src/generated/prisma/client"

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL })
const prisma = new PrismaClient({ adapter })

type Movement = {
  type: "IN" | "OUT"
  quantity: number
  note?: string
}

type SeedProduct = {
  sku: string
  name: string
  category: string
  unit: string
  reorderPoint: number
  price: number
  movements: Movement[]
}

// quantity ของแต่ละสินค้าคำนวณจากผลรวม ledger (IN - OUT) เพื่อให้ข้อมูลสอดคล้องกัน
// จงใจให้ SKU-1002 / SKU-1004 / SKU-1006 มี quantity <= reorderPoint เพื่อโชว์ "ใกล้หมด"
const seedProducts: SeedProduct[] = [
  {
    sku: "SKU-1001",
    name: "ปากกาลูกลื่น สีน้ำเงิน",
    category: "เครื่องเขียน",
    unit: "กล่อง",
    reorderPoint: 20,
    price: 15,
    movements: [
      { type: "IN", quantity: 100, note: "รับเข้าล็อตแรก" },
      { type: "IN", quantity: 50, note: "เติมสต็อกประจำเดือน" },
      { type: "OUT", quantity: 30, note: "เบิกแผนกบัญชี" },
    ],
  },
  {
    sku: "SKU-1002",
    name: "สมุดโน้ต A5 ปกแข็ง",
    category: "เครื่องเขียน",
    unit: "เล่ม",
    reorderPoint: 15,
    price: 45,
    movements: [
      { type: "IN", quantity: 40, note: "รับเข้าล็อตแรก" },
      { type: "OUT", quantity: 32, note: "เบิกใช้อบรมพนักงาน" },
    ],
  },
  {
    sku: "SKU-1003",
    name: "กระดาษถ่ายเอกสาร A4 80g",
    category: "กระดาษ",
    unit: "รีม",
    reorderPoint: 10,
    price: 120,
    movements: [
      { type: "IN", quantity: 60, note: "รับเข้าล็อตแรก" },
      { type: "OUT", quantity: 20, note: "เบิกใช้ทั่วไป" },
    ],
  },
  {
    sku: "SKU-1004",
    name: "เทปใส 1 นิ้ว",
    category: "อุปกรณ์สำนักงาน",
    unit: "ม้วน",
    reorderPoint: 10,
    price: 25,
    movements: [
      { type: "IN", quantity: 24, note: "รับเข้าล็อตแรก" },
      { type: "OUT", quantity: 19, note: "เบิกฝ่ายแพ็คของ" },
    ],
  },
  {
    sku: "SKU-1005",
    name: "หมึกปริ้นเตอร์ ดำ",
    category: "อุปกรณ์ไอที",
    unit: "ตลับ",
    reorderPoint: 5,
    price: 890,
    movements: [
      { type: "IN", quantity: 15, note: "รับเข้าล็อตแรก" },
      { type: "OUT", quantity: 3, note: "เบิกเปลี่ยนเครื่องพิมพ์" },
    ],
  },
  {
    sku: "SKU-1006",
    name: "กล่องเอกสารลูกฟูก",
    category: "อุปกรณ์จัดเก็บ",
    unit: "ใบ",
    reorderPoint: 8,
    price: 60,
    movements: [
      { type: "IN", quantity: 20, note: "รับเข้าล็อตแรก" },
      { type: "OUT", quantity: 20, note: "เบิกจัดเก็บเอกสารสิ้นปี" },
    ],
  },
  {
    sku: "SKU-1007",
    name: "ปากกาไฮไลท์ สีเหลือง",
    category: "เครื่องเขียน",
    unit: "ด้าม",
    reorderPoint: 20,
    price: 22,
    movements: [
      { type: "IN", quantity: 80, note: "รับเข้าล็อตแรก" },
      { type: "OUT", quantity: 20, note: "เบิกแผนกการตลาด" },
    ],
  },
]

function netQuantity(movements: Movement[]): number {
  return movements.reduce(
    (sum, m) => sum + (m.type === "IN" ? m.quantity : -m.quantity),
    0,
  )
}

async function main() {
  // ล้างข้อมูลเดิมก่อน เพื่อให้ seed รันซ้ำได้ (idempotent) — ลบ ledger ก่อนเพราะอ้าง product
  await prisma.stockTransaction.deleteMany()
  await prisma.product.deleteMany()

  // ไล่ timestamp ให้ ledger เรียงตามเวลาอย่างสมจริง (ห่างกันชิ้นละ 1 ชม. ย้อนหลังจากปัจจุบัน)
  const totalMovements = seedProducts.reduce(
    (sum, p) => sum + p.movements.length,
    0,
  )
  let step = 0

  for (const p of seedProducts) {
    const product = await prisma.product.create({
      data: {
        sku: p.sku,
        name: p.name,
        category: p.category,
        unit: p.unit,
        quantity: netQuantity(p.movements),
        reorderPoint: p.reorderPoint,
        price: p.price,
      },
    })

    for (const m of p.movements) {
      const createdAt = new Date(
        Date.now() - (totalMovements - step) * 60 * 60 * 1000,
      )
      step += 1
      await prisma.stockTransaction.create({
        data: {
          productId: product.id,
          type: m.type,
          quantity: m.quantity,
          note: m.note,
          createdAt,
        },
      })
    }
  }

  const productCount = await prisma.product.count()
  const txCount = await prisma.stockTransaction.count()
  const lowStock = await prisma.product.findMany({
    where: { quantity: { lte: prisma.product.fields.reorderPoint } },
    select: { sku: true, quantity: true, reorderPoint: true },
  })

  console.log(
    `✓ seed เสร็จ: ${productCount} สินค้า, ${txCount} รายการเคลื่อนไหว`,
  )
  console.log(
    `  ใกล้หมด (${lowStock.length}):`,
    lowStock.map((p) => `${p.sku}(${p.quantity}/${p.reorderPoint})`).join(", "),
  )
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
