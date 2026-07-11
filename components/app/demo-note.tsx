import { Info } from "lucide-react"

// ป้ายกำกับสำหรับหน้าที่เป็นส่วนเสริม UI นอกขอบเขต MVP (spec: ระบบไม่มี login)
export function DemoNote({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2.5 rounded-2xl border border-transparent bg-info-bg px-4 py-3 text-sm text-info-text">
      <Info className="mt-0.5 size-4 shrink-0" />
      <p>{children}</p>
    </div>
  )
}
