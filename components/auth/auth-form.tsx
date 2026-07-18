"use client"

import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  type LucideIcon,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"

// ช่องกรอกของหน้า auth — label + ไอคอนซ้ายในกรอบ (ตาม mockup)
export function AuthField({
  id,
  label,
  icon: Icon,
  action,
  className,
  ...props
}: React.ComponentProps<"input"> & {
  id: string
  label: string
  icon: LucideIcon
  action?: React.ReactNode
}) {
  return (
    <div className="space-y-1.75">
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor={id} className="text-[13.5px] font-semibold">
          {label}
        </Label>
        {action}
      </div>
      <div className="relative">
        <Icon
          className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-muted-foreground"
          strokeWidth={1.7}
          aria-hidden
        />
        <Input
          id={id}
          className={cn(
            "h-12 rounded-xl border-[1.5px] pl-11 text-[15px] md:text-[15px]",
            className,
          )}
          {...props}
        />
      </div>
    </div>
  )
}

// ปุ่มหลัก — gradient ชมพูตาม design token
export function AuthSubmit({
  pending,
  icon: Icon,
  children,
}: {
  pending: boolean
  icon?: LucideIcon
  children: React.ReactNode
}) {
  return (
    <Button
      type="submit"
      disabled={pending}
      className="h-12 w-full rounded-xl bg-[linear-gradient(135deg,#FFA8CB,#FF84BA)] text-[15.5px] font-bold text-white shadow-[var(--shadow-button)] transition-opacity hover:opacity-90 [&_svg:not([class*='size-'])]:size-4.75"
    >
      {pending ? <Loader2 className="animate-spin" /> : Icon ? <Icon /> : null}
      {children}
    </Button>
  )
}

export function AuthError({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-xl bg-error-bg px-3.5 py-3 text-[13.5px] text-error-text"
    >
      <AlertCircle className="mt-px size-4.5 shrink-0" strokeWidth={1.9} />
      <span>{message}</span>
    </div>
  )
}

export function AuthSuccess({ message }: { message: string }) {
  return (
    <div
      role="status"
      className="flex items-start gap-2 rounded-xl bg-success-bg px-3.5 py-3 text-[13.5px] text-success-text"
    >
      <CheckCircle2 className="mt-px size-4.5 shrink-0" strokeWidth={1.9} />
      <span>{message}</span>
    </div>
  )
}
