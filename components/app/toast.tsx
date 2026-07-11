"use client"

import { createContext, useCallback, useContext, useRef, useState } from "react"
import { CheckCircle2, Info, XCircle } from "lucide-react"

import { cn } from "@/lib/utils"

type ToastKind = "success" | "error" | "info"
type ToastState = { id: number; msg: string; kind: ToastKind }

type ToastApi = {
  toast: (msg: string, kind?: ToastKind) => void
  success: (msg: string) => void
  error: (msg: string) => void
  info: (msg: string) => void
}

const ToastContext = createContext<ToastApi | null>(null)

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error("useToast ต้องอยู่ภายใน <ToastProvider>")
  return ctx
}

const kindStyles: Record<ToastKind, string> = {
  success: "bg-success-bg text-success-text border-success/30",
  error: "bg-error-bg text-error-text border-error/30",
  info: "bg-info-bg text-info-text border-transparent",
}

const kindIcon = {
  success: CheckCircle2,
  error: XCircle,
  info: Info,
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastState[]>([])
  const idRef = useRef(0)

  const push = useCallback((msg: string, kind: ToastKind = "success") => {
    const id = ++idRef.current
    setToasts((prev) => [...prev, { id, msg, kind }])
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 2600)
  }, [])

  const api: ToastApi = {
    toast: push,
    success: (msg) => push(msg, "success"),
    error: (msg) => push(msg, "error"),
    info: (msg) => push(msg, "info"),
  }

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="pointer-events-none fixed inset-x-3 bottom-4 z-[100] flex flex-col items-stretch gap-2 sm:inset-x-auto sm:right-4 sm:items-end">
        {toasts.map((t) => {
          const Icon = kindIcon[t.kind]
          return (
            <div
              key={t.id}
              className={cn(
                "pointer-events-auto flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-sm font-medium shadow-[var(--shadow-elevated)] animate-in slide-in-from-bottom-2 fade-in sm:min-w-64",
                kindStyles[t.kind],
              )}
            >
              <Icon className="size-5 shrink-0" />
              <span>{t.msg}</span>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}
