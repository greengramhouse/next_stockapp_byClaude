import { headers } from "next/headers"
import Link from "next/link"
import { ShieldCheck, UserPlus } from "lucide-react"

import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { formatDateTime } from "@/lib/format"
import { Panel, PanelHeader } from "@/components/app/panel"
import { DemoNote } from "@/components/app/demo-note"

export const dynamic = "force-dynamic"

export default async function UsersPage() {
  const [session, users] = await Promise.all([
    auth.api.getSession({ headers: await headers() }),
    prisma.user.findMany({
      select: { id: true, name: true, email: true, createdAt: true },
      orderBy: { createdAt: "asc" },
    }),
  ])

  return (
    <div className="flex flex-col gap-5">
      <DemoNote>
        ระบบยังไม่แยกสิทธิ์ (role) — ทุกบัญชีที่ล็อกอินแล้วใช้งานได้เท่ากัน
        หน้านี้จึงดูรายชื่อได้อย่างเดียว บัญชีใหม่สร้างผ่านหน้า{" "}
        <Link href="/register" className="font-semibold underline">
          สมัครสมาชิก
        </Link>{" "}
        (ต้องออกจากระบบก่อน)
      </DemoNote>

      <Panel className="overflow-hidden">
        <PanelHeader>
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold text-foreground">
              บัญชีผู้ใช้ในระบบ
            </h3>
            <span className="rounded-full bg-background-alt px-2 py-0.5 text-xs font-semibold text-muted-foreground">
              {users.length} บัญชี
            </span>
          </div>
        </PanelHeader>

        <ul className="divide-y divide-border">
          {users.map((user) => {
            const isMe = user.id === session?.user.id
            return (
              <li key={user.id} className="flex items-center gap-3 px-5 py-4">
                <div className="gg-gradient flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white">
                  {user.name.trim().charAt(0) || "?"}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {user.name}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {user.email}
                  </p>
                </div>
                <div className="hidden text-right sm:block">
                  <p className="text-xs text-muted-foreground">สมัครเมื่อ</p>
                  <p className="text-xs font-semibold text-foreground">
                    {formatDateTime(user.createdAt)}
                  </p>
                </div>
                {isMe && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-primary-tint px-2.5 py-1 text-xs font-semibold text-primary-dark">
                    <ShieldCheck className="size-3.5" />
                    บัญชีของคุณ
                  </span>
                )}
              </li>
            )
          })}

          {users.length === 0 && (
            <li className="flex flex-col items-center gap-2 py-12 text-center">
              <UserPlus className="size-8 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                ยังไม่มีบัญชีผู้ใช้ในระบบ
              </p>
            </li>
          )}
        </ul>
      </Panel>
    </div>
  )
}
