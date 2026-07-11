// Helper รวมสำหรับ format ตัวเลข/เงิน/วันเวลา และคำนวณสถานะสต็อก

export type StockStatus = "out" | "low" | "ok"

export type StockStatusMeta = {
  status: StockStatus
  label: string
}

// สถานะสต็อกตาม spec F4: quantity<=0 → หมดสต็อก, quantity<=reorderPoint → ใกล้หมด, else ปกติ
export function stockStatus(
  quantity: number,
  reorderPoint: number,
): StockStatusMeta {
  if (quantity <= 0) return { status: "out", label: "หมดสต็อก" }
  if (quantity <= reorderPoint) return { status: "low", label: "ใกล้หมด" }
  return { status: "ok", label: "ปกติ" }
}

const baht = new Intl.NumberFormat("th-TH", {
  style: "currency",
  currency: "THB",
  maximumFractionDigits: 0,
})

const number = new Intl.NumberFormat("th-TH")

export function formatBaht(value: number): string {
  return baht.format(value)
}

export function formatNumber(value: number): string {
  return number.format(value)
}

// จำนวนพร้อมเครื่องหมาย (+/-) สำหรับแสดง delta ของ transaction
export function formatSigned(value: number): string {
  const sign = value > 0 ? "+" : value < 0 ? "" : ""
  return `${sign}${number.format(value)}`
}

const dateLong = new Intl.DateTimeFormat("th-TH", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
})

const timeShort = new Intl.DateTimeFormat("th-TH", {
  hour: "2-digit",
  minute: "2-digit",
})

const dateTimeShort = new Intl.DateTimeFormat("th-TH", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
})

export function formatDateLong(date: Date): string {
  return dateLong.format(date)
}

export function formatTime(date: Date): string {
  return `${timeShort.format(date)} น.`
}

export function formatDateTime(date: Date): string {
  return dateTimeShort.format(date)
}
