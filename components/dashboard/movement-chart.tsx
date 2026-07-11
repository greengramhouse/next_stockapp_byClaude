import { Panel } from "@/components/app/panel"

export type DayMovement = { label: string; in: number; out: number }

// กราฟแท่ง 7 วัน: เขียว=รับเข้า / ชมพู=เบิกจ่าย ต่อวัน (presentational ล้วน)
export function MovementChart({ data }: { data: DayMovement[] }) {
  const max = Math.max(1, ...data.flatMap((d) => [d.in, d.out]))

  return (
    <Panel className="p-5">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-sm font-bold text-foreground">
          การเคลื่อนไหว 7 วัน
        </h3>
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-accent-green" /> รับเข้า
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-primary" /> เบิกจ่าย
          </span>
        </div>
      </div>
      <div className="flex h-40 items-end justify-between gap-2">
        {data.map((d, i) => (
          <div key={i} className="flex flex-1 flex-col items-center gap-2">
            <div className="flex h-32 w-full items-end justify-center gap-1">
              <div
                className="w-1/2 max-w-4 rounded-t bg-accent-green transition-all"
                style={{ height: `${(d.in / max) * 100}%` }}
                title={`รับเข้า ${d.in}`}
              />
              <div
                className="w-1/2 max-w-4 rounded-t bg-primary transition-all"
                style={{ height: `${(d.out / max) * 100}%` }}
                title={`เบิกจ่าย ${d.out}`}
              />
            </div>
            <span className="text-[11px] text-muted-foreground">{d.label}</span>
          </div>
        ))}
      </div>
    </Panel>
  )
}
