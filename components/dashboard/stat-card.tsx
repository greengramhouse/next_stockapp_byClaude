import { type LucideIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Panel } from "@/components/app/panel"

export function StatCard({
  icon: Icon,
  label,
  value,
  tag,
  trend,
}: {
  icon: LucideIcon
  label: string
  value: string
  tag?: string
  trend?: string
}) {
  return (
    <Panel className="p-5">
      <div className="flex items-start justify-between">
        <div className="flex size-11 items-center justify-center rounded-xl bg-primary-tint text-primary-dark">
          <Icon className="size-5" />
        </div>
        {trend ? (
          <span className="text-xs font-bold text-success">▲ {trend}</span>
        ) : tag ? (
          <span className="text-xs font-medium text-muted-foreground">
            {tag}
          </span>
        ) : null}
      </div>
      <p className="mt-4 text-sm text-muted-foreground">{label}</p>
      <p className={cn("mt-1 text-2xl font-bold text-foreground")}>{value}</p>
    </Panel>
  )
}
