import { betterAuth } from "better-auth"
import { prismaAdapter } from "better-auth/adapters/prisma"

import { prisma } from "@/lib/prisma"

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL ?? "http://localhost:3000",
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    requireEmailVerification: false,
    async sendResetPassword({ user, url }) {
      // dev mode — ยังไม่ต่อ email provider จริง จึง log ลิงก์รีเซ็ตออก console แทน
      console.log(`[auth] reset password link for ${user.email}: ${url}`)
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 วัน
    updateAge: 60 * 60 * 24, // ต่ออายุ session เมื่อใช้งานเกิน 1 วัน
  },
})

export type Session = typeof auth.$Infer.Session
