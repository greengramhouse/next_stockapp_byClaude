import { cn } from "@/lib/utils"
import { stockStatus, type StockStatus } from "@/lib/format"

const styles: Record<StockStatus, string> = {
  ok: "bg-success-bg text-success-text",
  low: "bg-warning-bg text-warning-text",
  out: "bg-error-bg text-error-text",
}

const dot: Record<StockStatus, string> = {
  ok: "bg-success",
  low: "bg-warning",
  out: "bg-error",
}

export function StatusBadge({
  quantity,
  reorderPoint,
  className,
}: {
  quantity: number
  reorderPoint: number
  className?: string
}) {
  const { status, label } = stockStatus(quantity, reorderPoint)
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
        styles[status],
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", dot[status])} />
      {label}
    </span>
  )
}
