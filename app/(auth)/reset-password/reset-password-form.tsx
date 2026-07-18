"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ChevronLeft, CheckCircle2, KeyRound, Lock } from "lucide-react"

import { authClient } from "@/lib/auth-client"
import {
  AuthError,
  AuthField,
  AuthSubmit,
  AuthSuccess,
} from "@/components/auth/auth-form"
import { Card, CardContent, CardHeader } from "@/components/ui/card"

const MIN_PASSWORD_LENGTH = 8
const REDIRECT_DELAY_SECONDS = 5

export function ResetPasswordForm({
  token,
  invalidToken,
}: {
  token: string
  invalidToken: boolean
}) {
  const router = useRouter()
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [error, setError] = useState<string | null>(
    invalidToken || !token
      ? "ลิงก์รีเซ็ตรหัสผ่านไม่ถูกต้องหรือหมดอายุแล้ว กรุณาขอลิงก์ใหม่"
      : null,
  )
  const [pending, setPending] = useState(false)
  const [done, setDone] = useState(false)
  const [countdown, setCountdown] = useState(REDIRECT_DELAY_SECONDS)

  const tokenMissing = invalidToken || !token

  // สำเร็จแล้วนับถอยหลังพาไปหน้าเข้าสู่ระบบ — ผู้ใช้กดปุ่มไปเองก่อนได้
  useEffect(() => {
    if (!done) return

    if (countdown <= 0) {
      router.push("/login")
      return
    }

    const timer = setTimeout(() => setCountdown((value) => value - 1), 1000)
    return () => clearTimeout(timer)
  }, [done, countdown, router])

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(`รหัสผ่านต้องมีอย่างน้อย ${MIN_PASSWORD_LENGTH} ตัวอักษร`)
      return
    }

    if (password !== confirm) {
      setError("รหัสผ่านทั้งสองช่องไม่ตรงกัน")
      return
    }

    setPending(true)
    const { error: resetError } = await authClient.resetPassword({
      newPassword: password,
      token,
    })

    if (resetError) {
      setError(
        resetError.message ??
          "รีเซ็ตรหัสผ่านไม่สำเร็จ ลิงก์อาจหมดอายุหรือถูกใช้ไปแล้ว",
      )
      setPending(false)
      return
    }

    setPending(false)
    setDone(true)
  }

  if (done) {
    return (
      <Card className="gap-0 bg-transparent px-0 py-0 ring-0">
        <CardHeader className="gap-1.5 px-0">
          <div className="mb-4.5 flex size-12 items-center justify-center rounded-2xl bg-success-bg">
            <CheckCircle2
              className="size-5.5 text-success-text"
              strokeWidth={1.8}
            />
          </div>
          <h1 className="font-heading text-[26px] font-extrabold">
            ตั้งรหัสผ่านใหม่เรียบร้อย
          </h1>
          <p className="text-[13.5px] leading-relaxed text-muted-foreground">
            ใช้รหัสผ่านใหม่นี้เข้าสู่ระบบได้เลย
            ลิงก์รีเซ็ตเดิมถูกใช้ไปแล้วและใช้ซ้ำไม่ได้อีก
          </p>
        </CardHeader>

        <CardContent className="px-0 pt-7">
          <AuthSuccess message="เปลี่ยนรหัสผ่านสำเร็จ บัญชีของคุณพร้อมใช้งานแล้ว" />

          <div className="pt-5.5">
            <Link
              href="/login"
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[linear-gradient(135deg,#FFA8CB,#FF84BA)] text-[15.5px] font-bold text-white shadow-[var(--shadow-button)] transition-opacity hover:opacity-90"
            >
              <KeyRound className="size-4.75" strokeWidth={1.9} />
              ไปหน้าเข้าสู่ระบบ
            </Link>
          </div>

          <p
            aria-live="polite"
            className="pt-4 text-center text-[13px] text-muted-foreground"
          >
            จะพาไปหน้าเข้าสู่ระบบอัตโนมัติใน {countdown} วินาที
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="gap-0 bg-transparent px-0 py-0 ring-0">
      <CardHeader className="gap-1.5 px-0">
        <div className="mb-4.5 flex size-12 items-center justify-center rounded-2xl bg-primary-tint">
          <KeyRound className="size-5.5 text-primary-dark" strokeWidth={1.8} />
        </div>
        <h1 className="font-heading text-[26px] font-extrabold">
          ตั้งรหัสผ่านใหม่
        </h1>
        <p className="text-[13.5px] leading-relaxed text-muted-foreground">
          กรอกรหัสผ่านใหม่ที่ต้องการใช้เข้าสู่ระบบ
        </p>
      </CardHeader>

      <CardContent className="px-0 pt-7">
        <form onSubmit={onSubmit} className="flex flex-col gap-4.5" noValidate>
          {error ? <AuthError message={error} /> : null}

          <AuthField
            id="password"
            label={`รหัสผ่านใหม่ (อย่างน้อย ${MIN_PASSWORD_LENGTH} ตัว)`}
            icon={Lock}
            type="password"
            autoComplete="new-password"
            placeholder="••••••••"
            minLength={MIN_PASSWORD_LENGTH}
            required
            disabled={pending || tokenMissing}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />

          <AuthField
            id="confirm"
            label="ยืนยันรหัสผ่านใหม่"
            icon={Lock}
            type="password"
            autoComplete="new-password"
            placeholder="••••••••"
            required
            disabled={pending || tokenMissing}
            value={confirm}
            onChange={(event) => setConfirm(event.target.value)}
          />

          <div className="pt-2.5">
            <AuthSubmit pending={pending || tokenMissing} icon={KeyRound}>
              {pending ? "กำลังตั้งรหัสผ่าน…" : "ตั้งรหัสผ่านใหม่"}
            </AuthSubmit>
          </div>
        </form>

        <div className="pt-5.5 text-center text-[13.5px]">
          <Link
            href={tokenMissing ? "/forgot-password" : "/login"}
            className="inline-flex items-center gap-1.5 font-bold text-primary-dark hover:underline"
          >
            <ChevronLeft className="size-3.75" strokeWidth={2} />
            {tokenMissing ? "ขอลิงก์รีเซ็ตใหม่" : "กลับไปเข้าสู่ระบบ"}
          </Link>
        </div>
      </CardContent>
    </Card>
  )
}
