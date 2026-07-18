import { headers } from "next/headers"
import { redirect } from "next/navigation"

import { AppShell } from "@/components/app/app-shell"
import { auth } from "@/lib/auth"
import { getLowStockCount } from "@/lib/queries"

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // proxy เช็คแค่ว่ามี cookie (optimistic) — ตรวจ session จริงกับ DB อีกชั้นที่นี่
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) redirect("/login")

  const lowStockCount = await getLowStockCount()

  return (
    <AppShell lowStockCount={lowStockCount} userName={session.user.name}>
      {children}
    </AppShell>
  )
}
