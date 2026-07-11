"use client"

import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Panel } from "@/components/app/panel"
import { DemoNote } from "@/components/app/demo-note"
import { useToast } from "@/components/app/toast"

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

export default function ProfilePage() {
  const toast = useToast()
  const [name, setName] = useState("วรุณ ผู้ดูแล")
  const [email, setEmail] = useState("waroon@greengram.co")
  const [phone, setPhone] = useState("081-234-5678")
  const [position, setPosition] = useState("ผู้ดูแลระบบ")

  function save(e: React.FormEvent) {
    e.preventDefault()
    toast.success("บันทึกการเปลี่ยนแปลงแล้ว (เดโม)")
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-5">
      <DemoNote>
        หน้าโปรไฟล์เป็นส่วนเสริม UI — ข้อมูลยังไม่ถูกบันทึกจริงใน MVP นี้
      </DemoNote>

      <Panel className="p-5 sm:p-6">
        <div className="flex items-center gap-4">
          <div className="gg-gradient flex size-16 items-center justify-center rounded-full text-2xl font-bold text-white">
            {name.charAt(0)}
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => toast.info("การอัปโหลดรูปอยู่นอกขอบเขต MVP")}
          >
            เปลี่ยนรูปโปรไฟล์
          </Button>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="ชื่อ-นามสกุล">
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="อีเมล">
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </Field>
          <Field label="เบอร์โทรศัพท์">
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
          </Field>
          <Field label="ตำแหน่ง">
            <Input
              value={position}
              onChange={(e) => setPosition(e.target.value)}
            />
          </Field>
        </div>

        <div className="my-6 border-t border-border" />

        <h3 className="mb-4 text-sm font-bold text-foreground">
          เปลี่ยนรหัสผ่าน
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="รหัสผ่านใหม่">
            <Input type="password" placeholder="••••••••" />
          </Field>
          <Field label="ยืนยันรหัสผ่านใหม่">
            <Input type="password" placeholder="••••••••" />
          </Field>
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <Button type="button" variant="outline">
            ยกเลิก
          </Button>
          <Button type="submit">บันทึกการเปลี่ยนแปลง</Button>
        </div>
      </Panel>
    </form>
  )
}
