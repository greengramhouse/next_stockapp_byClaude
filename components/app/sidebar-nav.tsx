"use client"

import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { PanelLeftClose, PanelLeftOpen } from "lucide-react"

import { cn } from "@/lib/utils"
import { navGroups } from "@/lib/nav"
import { useSettings } from "./use-settings"

type SidebarNavProps = {
  collapsed?: boolean
  onToggleCollapse?: () => void
  onNavigate?: () => void
  lowStockCount?: number
}

function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/"
  return pathname === href || pathname.startsWith(href + "/")
}

export function SidebarNav({
  collapsed = false,
  onToggleCollapse,
  onNavigate,
  lowStockCount = 0,
}: SidebarNavProps) {
  const pathname = usePathname()
  const { settings } = useSettings()

  return (
    <div className="gg-sidebar-gradient flex h-full flex-col text-sidebar-foreground">
      {/* Header: logo + wordmark + collapse toggle */}
      <div
        className={cn(
          "flex items-center gap-3 px-4 py-5",
          collapsed && "justify-center px-2",
        )}
      >
        <Image
          src="/greengram-logo.png"
          alt="Green Gram"
          width={40}
          height={40}
          className="size-10 shrink-0 rounded-xl object-cover"
          priority
        />
        {!collapsed && (
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-bold text-white">
              Green Gram
            </p>
            <p className="truncate text-[11px] text-sidebar-foreground/70">
              ระบบคลังสินค้าเบิกจ่าย
            </p>
          </div>
        )}
        {onToggleCollapse && !collapsed && (
          <button
            onClick={onToggleCollapse}
            className="rounded-lg p-1.5 text-sidebar-foreground/70 transition-colors hover:bg-white/10 hover:text-white"
            aria-label="ย่อแถบเมนู"
          >
            <PanelLeftClose className="size-5" />
          </button>
        )}
      </div>

      {onToggleCollapse && collapsed && (
        <button
          onClick={onToggleCollapse}
          className="mx-2 mb-2 flex items-center justify-center rounded-lg py-2 text-sidebar-foreground/70 transition-colors hover:bg-white/10 hover:text-white"
          aria-label="ขยายแถบเมนู"
        >
          <PanelLeftOpen className="size-5" />
        </button>
      )}

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-3 pb-4">
        {navGroups.map((group) => (
          <div key={group.title} className="mb-4">
            {!collapsed && (
              <p className="px-3 pb-2 pt-2 text-[11px] font-bold uppercase tracking-wide text-sidebar-foreground/50">
                {group.title}
              </p>
            )}
            <ul className="space-y-1">
              {group.items.map((item) => {
                const active = isActive(pathname, item.href)
                const Icon = item.icon
                const badge =
                  item.badgeKey === "lowStock" &&
                  settings.lowStockBadge &&
                  lowStockCount > 0
                    ? lowStockCount
                    : undefined
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      title={collapsed ? item.label : undefined}
                      className={cn(
                        "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                        collapsed && "justify-center px-2",
                        active
                          ? "bg-sidebar-accent font-bold text-white"
                          : "text-sidebar-foreground/80 hover:bg-white/5 hover:text-white",
                      )}
                    >
                      <Icon
                        className={cn(
                          "size-5 shrink-0",
                          active
                            ? "text-primary"
                            : "text-sidebar-foreground/70",
                        )}
                      />
                      {!collapsed && (
                        <span className="flex-1 truncate">{item.label}</span>
                      )}
                      {badge !== undefined && !collapsed && (
                        <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-error px-1.5 py-0.5 text-[10px] font-bold text-white">
                          {badge}
                        </span>
                      )}
                      {badge !== undefined && collapsed && (
                        <span className="absolute ml-6 -mt-4 inline-flex size-2 rounded-full bg-error" />
                      )}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </nav>
    </div>
  )
}
