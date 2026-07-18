"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Lock, Mail, User } from "lucide-react"

import { signOut, signUp } from "@/lib/auth-client"
import { AuthError, AuthField, AuthSubmit } from "@/components/auth/auth-form"
import { Card, CardContent, CardHeader } from "@/components/ui/card"

const MIN_PASSWORD_LENGTH = 8

export default function RegisterPage() {
  const router = useRouter()
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(`รหัสผ่านต้องมีอย่างน้อย ${MIN_PASSWORD_LENGTH} ตัวอักษร`)
      return
    }

    setPending(true)
    const { error: signUpError } = await signUp.email({ name, email, password })

    if (signUpError) {
      setError(
        signUpError.code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL"
          ? "อีเมลนี้ถูกใช้สมัครไปแล้ว กรุณาใช้อีเมลอื่น"
          : (signUpError.message ?? "สมัครสมาชิกไม่สำเร็จ"),
      )
      setPending(false)
      return
    }

    // Better Auth ล็อกอินให้อัตโนมัติหลังสมัคร — ทิ้ง session นั้นเพื่อให้ผู้ใช้ล็อกอินเองที่ /login
    await signOut()
    router.push("/login")
  }

  return (
    <Card className="gap-0 bg-transparent px-0 py-0 ring-0">
      <CardHeader className="gap-1.5 px-0">
        <h1 className="font-heading text-[26px] font-extrabold">สมัครสมาชิก</h1>
        <p className="text-[13.5px] text-muted-foreground">
          สร้างบัญชีใหม่เพื่อเริ่มใช้งาน Green Gram Stock
        </p>
      </CardHeader>

      <CardContent className="px-0 pt-7">
        <form onSubmit={onSubmit} className="flex flex-col gap-4.5" noValidate>
          {error ? <AuthError message={error} /> : null}

          <AuthField
            id="name"
            label="ชื่อ-นามสกุล"
            icon={User}
            autoComplete="name"
            placeholder="เช่น สมชาย ใจดี"
            required
            disabled={pending}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />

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

          <AuthField
            id="password"
            label={`รหัสผ่าน (อย่างน้อย ${MIN_PASSWORD_LENGTH} ตัว)`}
            icon={Lock}
            type="password"
            autoComplete="new-password"
            placeholder="••••••••"
            minLength={MIN_PASSWORD_LENGTH}
            required
            disabled={pending}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />

          <div className="pt-2.5">
            <AuthSubmit pending={pending}>
              {pending ? "กำลังสมัครสมาชิก…" : "สมัครสมาชิก"}
            </AuthSubmit>
          </div>
        </form>

        <p className="pt-5.5 text-center text-[13.5px] text-muted-foreground">
          มีบัญชีแล้ว?{" "}
          <Link
            href="/login"
            className="font-bold text-primary-dark hover:underline"
          >
            เข้าสู่ระบบ
          </Link>
        </p>
      </CardContent>
    </Card>
  )
}
