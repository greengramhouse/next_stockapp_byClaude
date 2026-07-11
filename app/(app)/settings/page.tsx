"use client"

import { useState } from "react"

import { Switch } from "@/components/ui/switch"
import { Panel } from "@/components/app/panel"
import { useTheme } from "@/components/app/use-theme"

function SettingRow({
  title,
  description,
  checked,
  onChange,
}: {
  title: string
  description: string
  checked: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <div className="flex items-center justify-between gap-4 px-5 py-4">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-foreground">{title}</p>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      <Switch checked={checked} onCheckedChange={onChange} />
    </div>
  )
}

export default function SettingsPage() {
  const { isDark, setTheme } = useTheme()
  const [lowStockAlert, setLowStockAlert] = useState(true)
  const [emailAlert, setEmailAlert] = useState(false)

  return (
    <div className="flex flex-col gap-5">
      <Panel className="overflow-hidden">
        <div className="divide-y divide-border">
          <SettingRow
            title="โหมดมืด"
            description="สลับธีมมืด/สว่างของทั้งระบบ"
            checked={isDark}
            onChange={setTheme}
          />
          <SettingRow
            title="แจ้งเตือนสินค้าใกล้หมด"
            description="แสดงแจ้งเตือนเมื่อสินค้ามียอดต่ำกว่าจุดสั่งซื้อ"
            checked={lowStockAlert}
            onChange={setLowStockAlert}
          />
          <SettingRow
            title="แจ้งเตือนทางอีเมล"
            description="ส่งสรุปการเคลื่อนไหวสต็อกทางอีเมล (เดโม)"
            checked={emailAlert}
            onChange={setEmailAlert}
          />
        </div>
      </Panel>
    </div>
  )
}
