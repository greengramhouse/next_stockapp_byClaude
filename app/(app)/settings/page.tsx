"use client"

import Link from "next/link"
import { ChevronRight, ShieldCheck, Users } from "lucide-react"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Panel } from "@/components/app/panel"
import { PAGE_SIZES } from "@/components/app/pagination"
import { useSettings } from "@/components/app/use-settings"
import { useTheme } from "@/components/app/use-theme"

function SettingRow({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: React.ReactNode
}) {
  return (
    <div className="flex items-center justify-between gap-4 px-5 py-4">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-foreground">{title}</p>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      {children}
    </div>
  )
}

export default function SettingsPage() {
  const { isDark, setTheme } = useTheme()
  const { settings, update } = useSettings()

  return (
    <div className="flex flex-col gap-5">
      <Panel className="overflow-hidden">
        <div className="divide-y divide-border">
          <SettingRow title="โหมดมืด" description="สลับธีมมืด/สว่างของทั้งระบบ">
            <Switch checked={isDark} onCheckedChange={setTheme} />
          </SettingRow>

          <SettingRow
            title="แจ้งเตือนสินค้าใกล้หมด"
            description="แสดงจำนวนสินค้าที่ถึงจุดสั่งซื้อบนเมนูและแถบบน"
          >
            <Switch
              checked={settings.lowStockBadge}
              onCheckedChange={(value) => update({ lowStockBadge: value })}
            />
          </SettingRow>

          <SettingRow
            title="จำนวนแถวต่อหน้า"
            description="ค่าเริ่มต้นของตารางสินค้าและประวัติการเคลื่อนไหว"
          >
            <Select
              value={String(settings.defaultPageSize)}
              onValueChange={(value) =>
                update({ defaultPageSize: Number(value) })
              }
            >
              <SelectTrigger className="w-28">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PAGE_SIZES.map((size) => (
                  <SelectItem key={size} value={String(size)}>
                    {size} แถว
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </SettingRow>
        </div>
      </Panel>

      <p className="px-1 text-xs text-muted-foreground">
        ค่าเหล่านี้เก็บไว้ในเบราว์เซอร์ของคุณ (localStorage) ไม่ได้ผูกกับบัญชี —
        เปลี่ยนเครื่องหรือล้างข้อมูลเบราว์เซอร์แล้วจะกลับเป็นค่าเริ่มต้น
      </p>

      <Panel className="overflow-hidden">
        <div className="divide-y divide-border">
          <Link
            href="/profile"
            className="flex items-center gap-3 px-5 py-4 transition-colors hover:bg-background-alt"
          >
            <ShieldCheck className="size-5 text-primary-dark" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-foreground">
                บัญชีและรหัสผ่าน
              </p>
              <p className="text-xs text-muted-foreground">
                แก้ไขข้อมูลส่วนตัวและเปลี่ยนรหัสผ่าน
              </p>
            </div>
            <ChevronRight className="size-4 text-muted-foreground" />
          </Link>

          <Link
            href="/users"
            className="flex items-center gap-3 px-5 py-4 transition-colors hover:bg-background-alt"
          >
            <Users className="size-5 text-primary-dark" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-foreground">ผู้ใช้งาน</p>
              <p className="text-xs text-muted-foreground">
                ดูรายชื่อบัญชีที่เข้าใช้งานระบบได้
              </p>
            </div>
            <ChevronRight className="size-4 text-muted-foreground" />
          </Link>
        </div>
      </Panel>
    </div>
  )
}
