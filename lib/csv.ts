// สร้างไฟล์ CSV ที่เปิดใน Excel (ภาษาไทย) ได้ถูกต้อง — ใส่ UTF-8 BOM กัน Excel อ่านผิด encoding

function escapeCell(value: unknown): string {
  const s = value == null ? "" : String(value)
  // ครอบด้วย " เมื่อมี comma / quote / newline และ escape " เป็น ""
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`
  }
  return s
}

export function toCsv(
  headers: string[],
  rows: (string | number | null | undefined)[][],
): string {
  const lines = [headers.map(escapeCell).join(",")]
  for (const row of rows) {
    lines.push(row.map(escapeCell).join(","))
  }
  // ﻿ = BOM ให้ Excel รู้ว่าเป็น UTF-8
  return "﻿" + lines.join("\r\n")
}

export function csvResponse(csv: string, filename: string): Response {
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  })
}
