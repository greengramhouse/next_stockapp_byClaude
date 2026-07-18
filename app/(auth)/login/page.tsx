"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { LogIn, Lock, Mail } from "lucide-react"

import { signIn } from "@/lib/auth-client"
import { AuthError, AuthField, AuthSubmit } from "@/components/auth/auth-form"
import { Card, CardContent, CardHeader } from "@/components/ui/card"

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setPending(true)

    const { error: signInError } = await signIn.email({ email, password })

    if (signInError) {
      setError(signInError.message ?? "อีเมลหรือรหัสผ่านไม่ถูกต้อง")
      setPending(false)
      return
    }

    router.push("/")
    router.refresh()
  }

  return (
    <Card className="gap-0 bg-transparent px-0 py-0 ring-0">
      <CardHeader className="gap-1.5 px-0">
        <h1 className="font-heading text-[26px] font-extrabold">เข้าสู่ระบบ</h1>
        <p className="text-[13.5px] text-muted-foreground">
          กรอกอีเมลและรหัสผ่านเพื่อเข้าใช้งาน
        </p>
      </CardHeader>

      <CardContent className="px-0 pt-7">
        <form onSubmit={onSubmit} className="flex flex-col gap-4.5" noValidate>
          {error ? <AuthError message={error} /> : null}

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
            label="รหัสผ่าน"
            icon={Lock}
            type="password"
            autoComplete="current-password"
            placeholder="••••••••"
            required
            disabled={pending}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            action={
              <Link
                href="/forgot-password"
                className="text-[12.5px] font-semibold text-primary-dark hover:underline"
              >
                ลืมรหัสผ่าน?
              </Link>
            }
          />

          <div className="pt-2.5">
            <AuthSubmit pending={pending} icon={LogIn}>
              {pending ? "กำลังเข้าสู่ระบบ…" : "เข้าสู่ระบบ"}
            </AuthSubmit>
          </div>
        </form>

        <p className="pt-5.5 text-center text-[13.5px] text-muted-foreground">
          ยังไม่มีบัญชี?{" "}
          <Link
            href="/register"
            className="font-bold text-primary-dark hover:underline"
          >
            สมัครสมาชิก
          </Link>
        </p>
      </CardContent>
    </Card>
  )
}
