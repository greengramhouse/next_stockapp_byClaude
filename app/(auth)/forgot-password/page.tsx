"use client"

import { useState } from "react"
import Link from "next/link"
import { ChevronLeft, Lock, Mail, Send } from "lucide-react"

import { authClient } from "@/lib/auth-client"
import {
  AuthError,
  AuthField,
  AuthSubmit,
  AuthSuccess,
} from "@/components/auth/auth-form"
import { Card, CardContent, CardHeader } from "@/components/ui/card"

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const [pending, setPending] = useState(false)

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setSent(false)
    setPending(true)

    const { error: resetError } = await authClient.requestPasswordReset({
      email,
      redirectTo: "/reset-password",
    })

    if (resetError) {
      setError(resetError.message ?? "ส่งลิงก์รีเซ็ตไม่สำเร็จ กรุณาลองใหม่")
      setPending(false)
      return
    }

    setSent(true)
    setPending(false)
  }

  return (
    <Card className="gap-0 bg-transparent px-0 py-0 ring-0">
      <CardHeader className="gap-1.5 px-0">
        <div className="mb-4.5 flex size-12 items-center justify-center rounded-2xl bg-primary-tint">
          <Lock className="size-5.5 text-primary-dark" strokeWidth={1.8} />
        </div>
        <h1 className="font-heading text-[26px] font-extrabold">
          ลืมรหัสผ่าน?
        </h1>
        <p className="text-[13.5px] leading-relaxed text-muted-foreground">
          กรอกอีเมลที่ลงทะเบียนไว้ เราจะส่งลิงก์รีเซ็ตรหัสผ่านให้คุณ
        </p>
      </CardHeader>

      <CardContent className="px-0 pt-7">
        <form onSubmit={onSubmit} className="flex flex-col gap-4.5" noValidate>
          {error ? <AuthError message={error} /> : null}
          {sent ? (
            <AuthSuccess message="ส่งลิงก์รีเซ็ตรหัสผ่านแล้ว ตรวจสอบอีเมลของคุณ" />
          ) : null}

          <AuthField
            id="email"
            label="อีเมล"
            icon={Mail}
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            required
            disabled={pending}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />

          <div className="pt-2.5">
            <AuthSubmit pending={pending} icon={Send}>
              {pending ? "กำลังส่งลิงก์…" : "ส่งลิงก์รีเซ็ต"}
            </AuthSubmit>
          </div>
        </form>

        <div className="pt-5.5 text-center text-[13.5px]">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 font-bold text-primary-dark hover:underline"
          >
            <ChevronLeft className="size-3.75" strokeWidth={2} />
            กลับไปเข้าสู่ระบบ
          </Link>
        </div>
      </CardContent>
    </Card>
  )
}
