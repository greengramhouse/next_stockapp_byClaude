"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Loader2 } from "lucide-react"

import { authClient } from "@/lib/auth-client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Panel } from "@/components/app/panel"
import { useToast } from "@/components/app/toast"

const MIN_PASSWORD_LENGTH = 8

function Field({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label className="text-xs font-semibold text-muted-foreground">
        {label}
      </Label>
      {children}
    </div>
  )
}

export function ProfileForm({
  user,
}: {
  user: { name: string; email: string; createdAt: string }
}) {
  const router = useRouter()
  const toast = useToast()

  const [name, setName] = useState(user.name)
  const [savingName, setSavingName] = useState(false)

  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [changingPassword, setChangingPassword] = useState(false)

  const nameChanged = name.trim() !== user.name && name.trim().length > 0

  async function saveProfile(event: React.FormEvent) {
    event.preventDefault()
    setSavingName(true)

    const { error } = await authClient.updateUser({ name: name.trim() })
    setSavingName(false)

    if (error) {
      toast.error(error.message ?? "บันทึกข้อมูลไม่สำเร็จ")
      return
    }

    toast.success("บันทึกข้อมูลโปรไฟล์แล้ว")
    router.refresh() // ให้ชื่อบนแถบบน/เมนูผู้ใช้อัปเดตตาม
  }

  async function changePassword(event: React.FormEvent) {
    event.preventDefault()

    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      toast.error(`รหัสผ่านใหม่ต้องมีอย่างน้อย ${MIN_PASSWORD_LENGTH} ตัวอักษร`)
      return
    }

    if (newPassword !== confirmPassword) {
      toast.error("รหัสผ่านใหม่ทั้งสองช่องไม่ตรงกัน")
      return
    }

    setChangingPassword(true)
    const { error } = await authClient.changePassword({
      currentPassword,
      newPassword,
      revokeOtherSessions: true, // เตะ session อื่นออก เผื่อรหัสเดิมรั่ว
    })
    setChangingPassword(false)

    if (error) {
      toast.error(
        error.code === "INVALID_PASSWORD"
          ? "รหัสผ่านปัจจุบันไม่ถูกต้อง"
          : (error.message ?? "เปลี่ยนรหัสผ่านไม่สำเร็จ"),
      )
      return
    }

    setCurrentPassword("")
    setNewPassword("")
    setConfirmPassword("")
    toast.success("เปลี่ยนรหัสผ่านแล้ว — อุปกรณ์อื่นถูกออกจากระบบทั้งหมด")
  }

  return (
    <div className="flex flex-col gap-5">
      <Panel className="p-5 sm:p-6">
        <form onSubmit={saveProfile}>
          <div className="flex items-center gap-4">
            <div className="gg-gradient flex size-16 items-center justify-center rounded-full text-2xl font-bold text-white">
              {name.trim().charAt(0) || "?"}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-foreground">
                {user.name}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {user.email}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                สมาชิกตั้งแต่ {user.createdAt}
              </p>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="ชื่อ-นามสกุล">
              <Input
                value={name}
                onChange={(event) => setName(event.target.value)}
                disabled={savingName}
                required
              />
            </Field>
            <Field label="อีเมล (เปลี่ยนไม่ได้)">
              <Input value={user.email} disabled readOnly />
            </Field>
          </div>

          <div className="mt-6 flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={!nameChanged || savingName}
              onClick={() => setName(user.name)}
            >
              ยกเลิก
            </Button>
            <Button type="submit" disabled={!nameChanged || savingName}>
              {savingName && <Loader2 className="animate-spin" />}
              {savingName ? "กำลังบันทึก…" : "บันทึกการเปลี่ยนแปลง"}
            </Button>
          </div>
        </form>
      </Panel>

      <Panel className="p-5 sm:p-6">
        <form onSubmit={changePassword}>
          <h3 className="text-sm font-bold text-foreground">เปลี่ยนรหัสผ่าน</h3>
          <p className="mt-1 mb-4 text-xs text-muted-foreground">
            เมื่อเปลี่ยนสำเร็จ อุปกรณ์อื่นที่ล็อกอินค้างไว้จะถูกออกจากระบบ
          </p>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Field label="รหัสผ่านปัจจุบัน">
              <Input
                type="password"
                autoComplete="current-password"
                placeholder="••••••••"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                disabled={changingPassword}
                required
              />
            </Field>
            <Field
              label={`รหัสผ่านใหม่ (อย่างน้อย ${MIN_PASSWORD_LENGTH} ตัว)`}
            >
              <Input
                type="password"
                autoComplete="new-password"
                placeholder="••••••••"
                minLength={MIN_PASSWORD_LENGTH}
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                disabled={changingPassword}
                required
              />
            </Field>
            <Field label="ยืนยันรหัสผ่านใหม่">
              <Input
                type="password"
                autoComplete="new-password"
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                disabled={changingPassword}
                required
              />
            </Field>
          </div>

          <div className="mt-6 flex justify-end">
            <Button type="submit" disabled={changingPassword}>
              {changingPassword && <Loader2 className="animate-spin" />}
              {changingPassword ? "กำลังเปลี่ยน…" : "เปลี่ยนรหัสผ่าน"}
            </Button>
          </div>
        </form>
      </Panel>
    </div>
  )
}
