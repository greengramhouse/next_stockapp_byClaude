"use client"

import { Plus } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Panel } from "@/components/app/panel"
import { DemoNote } from "@/components/app/demo-note"
import { useToast } from "@/components/app/toast"

const users = [
  { name: "วรุณ ผู้ดูแล", email: "waroon@greengram.co", role: "ผู้ดูแลระบบ" },
  { name: "สมชาย ใจดี", email: "somchai@greengram.co", role: "พนักงานคลัง" },
  { name: "สุดา รักงาน", email: "suda@greengram.co", role: "พนักงานคลัง" },
]

export default function UsersPage() {
  const toast = useToast()

  return (
    <div className="flex flex-col gap-5">
      <DemoNote>
        ระบบผู้ใช้งานเป็นส่วนเสริม UI — MVP นี้ใช้งานร่วมกันโดยไม่มีระบบ login
        ตามข้อกำหนด
      </DemoNote>

      <div className="flex justify-end">
        <Button
          onClick={() => toast.info("การเพิ่มผู้ใช้งานอยู่นอกขอบเขต MVP")}
        >
          <Plus />
          เพิ่มผู้ใช้งาน
        </Button>
      </div>

      <Panel className="overflow-hidden">
        <ul className="divide-y divide-border">
          {users.map((u) => (
            <li key={u.email} className="flex items-center gap-3 px-5 py-4">
              <div className="gg-gradient flex size-10 items-center justify-center rounded-full text-sm font-bold text-white">
                {u.name.charAt(0)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-foreground">
                  {u.name}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {u.email}
                </p>
              </div>
              <span className="rounded-full bg-primary-tint px-2.5 py-1 text-xs font-semibold text-primary-dark">
                {u.role}
              </span>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  )
}
