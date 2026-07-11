// ตัวเลือกช่วงเวลาที่ใช้ร่วมกันระหว่างฟิลเตอร์ (client) กับ export CSV (server)

export type RangeKey = "all" | "today" | "7d" | "30d"

export const rangeLabels: Record<RangeKey, string> = {
  all: "ทั้งหมด",
  today: "วันนี้",
  "7d": "7 วันล่าสุด",
  "30d": "30 วันล่าสุด",
}

export function isRangeKey(v: string): v is RangeKey {
  return v === "all" || v === "today" || v === "7d" || v === "30d"
}

// จุดเริ่มของช่วง (คืน null = ไม่จำกัด)
export function rangeStart(key: RangeKey): Date | null {
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  switch (key) {
    case "today":
      return start
    case "7d":
      start.setDate(start.getDate() - 6)
      return start
    case "30d":
      start.setDate(start.getDate() - 29)
      return start
    default:
      return null
  }
}
