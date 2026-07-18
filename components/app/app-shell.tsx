"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Bell, Menu } from "lucide-react"

import { cn } from "@/lib/utils"
import { metaForPath } from "@/lib/nav"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet"
import { SidebarNav } from "./sidebar-nav"
import { ThemeToggle } from "./theme-toggle"
import { useSettings } from "./use-settings"
import { ToastProvider } from "./toast"
import { UserMenu } from "./user-menu"

export function AppShell({
  children,
  lowStockCount = 0,
  userName,
}: {
  children: React.ReactNode
  lowStockCount?: number
  userName?: string
}) {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const pathname = usePathname()
  const { settings } = useSettings()
  const meta = metaForPath(pathname)

  return (
    <ToastProvider>
      <div className="flex min-h-screen bg-background">
        {/* Desktop sidebar */}
        <aside
          className={cn(
            "sticky top-0 hidden h-screen shrink-0 transition-[width] duration-200 lg:block",
            collapsed ? "w-19" : "w-60",
          )}
        >
          <SidebarNav
            collapsed={collapsed}
            onToggleCollapse={() => setCollapsed((v) => !v)}
            lowStockCount={lowStockCount}
          />
        </aside>

        {/* Mobile / tablet drawer */}
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetContent
            side="left"
            className="w-60 gap-0 border-none p-0 [&>button]:text-white"
          >
            <SheetTitle className="sr-only">เมนูนำทาง</SheetTitle>
            <SidebarNav
              lowStockCount={lowStockCount}
              onNavigate={() => setMobileOpen(false)}
            />
          </SheetContent>
        </Sheet>

        {/* Main column */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Topbar */}
          <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-md">
            <div className="flex items-center gap-3 px-4 py-3 sm:px-6">
              <Button
                variant="outline"
                size="icon"
                className="lg:hidden"
                onClick={() => setMobileOpen(true)}
                aria-label="เปิดเมนู"
              >
                <Menu />
              </Button>
              <div className="min-w-0 flex-1">
                <h1 className="truncate text-lg font-bold leading-tight text-foreground sm:text-xl">
                  {meta.title}
                </h1>
                {meta.subtitle && (
                  <p className="truncate text-xs text-muted-foreground">
                    {meta.subtitle}
                  </p>
                )}
              </div>
              <ThemeToggle />
              <Button
                asChild
                variant="outline"
                size="icon"
                className="relative"
                aria-label={
                  lowStockCount > 0
                    ? `สินค้าใกล้หมด ${lowStockCount} รายการ`
                    : "การแจ้งเตือน"
                }
                title="ดูสินค้าใกล้หมดบนหน้าภาพรวม"
              >
                <Link href="/">
                  <Bell />
                  {settings.lowStockBadge && lowStockCount > 0 && (
                    <span className="absolute top-2 right-2 size-2 rounded-full bg-error" />
                  )}
                </Link>
              </Button>
              <UserMenu name={userName} />
            </div>
          </header>

          <main className="flex-1 px-4 py-5 sm:px-6 sm:py-6">
            <div className="mx-auto w-full max-w-6xl">{children}</div>
          </main>
        </div>
      </div>
    </ToastProvider>
  )
}
