import { ResetPasswordForm } from "./reset-password-form"

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; error?: string }>
}) {
  const { token, error } = await searchParams

  // Better Auth เด้งกลับมาพร้อม ?error=INVALID_TOKEN เมื่อ token หมดอายุหรือถูกใช้ไปแล้ว
  return <ResetPasswordForm token={token ?? ""} invalidToken={Boolean(error)} />
}
