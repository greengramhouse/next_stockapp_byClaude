import { headers } from "next/headers"
import { redirect } from "next/navigation"

import { auth } from "@/lib/auth"
import { formatDateLong } from "@/lib/format"
import { ProfileForm } from "./profile-form"

export const dynamic = "force-dynamic"

export default async function ProfilePage() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) redirect("/login")

  const { name, email, createdAt } = session.user

  return (
    <ProfileForm
      user={{ name, email, createdAt: formatDateLong(new Date(createdAt)) }}
    />
  )
}
