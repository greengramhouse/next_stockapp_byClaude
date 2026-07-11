"use client"

import Link from "next/link"
import { LogOut, Settings, User } from "lucide-react"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

export function UserMenu({
  name = "พนักงานคลัง",
  role = "ผู้ดูแลระบบ",
}: {
  name?: string
  role?: string
}) {
  const initial = name.trim().charAt(0) || "ก"

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          className="gg-gradient flex size-9 items-center justify-center rounded-full text-sm font-bold text-white shadow-[var(--shadow-button)] outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          aria-label="เมนูผู้ใช้"
        >
          {initial}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="flex flex-col">
          <span className="text-sm font-bold">{name}</span>
          <span className="text-xs font-normal text-muted-foreground">
            {role}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/profile">
            <User className="size-4" />
            แก้ไขโปรไฟล์
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/settings">
            <Settings className="size-4" />
            ตั้งค่า
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          onSelect={(e) => {
            // MVP ไม่มีระบบ login — ปุ่มนี้เป็น placeholder ตาม design
            e.preventDefault()
          }}
        >
          <LogOut className="size-4" />
          ออกจากระบบ
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
