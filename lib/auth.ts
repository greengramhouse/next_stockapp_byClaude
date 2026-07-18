import { betterAuth } from "better-auth"
import { prismaAdapter } from "better-auth/adapters/prisma"

import { resetPasswordEmail, sendEmail } from "@/lib/email"
import { prisma } from "@/lib/prisma"

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL ?? "http://localhost:3000",
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    requireEmailVerification: false,
    // ห้ามตั้ง autoSignIn: false — Better Auth จะสลับไปโหมดกัน email enumeration
    // แล้วตอบ 200 พร้อม user ปลอมเมื่อสมัครด้วยอีเมลซ้ำ (ขัด AC ที่ต้องปฏิเสธชัดเจน)
    // หน้า register จึง signOut ทิ้ง session ที่เพิ่งสร้างเอง ก่อนพาไป /login
    resetPasswordTokenExpiresIn: 60 * 60, // ลิงก์รีเซ็ตหมดอายุใน 1 ชม. และใช้ได้ครั้งเดียว
    async sendResetPassword({ user, url }) {
      // ยังไม่ได้ตั้งค่า SMTP → sendEmail จะ log ลิงก์ออก console แทนการส่งจริง
      const { subject, html, text } = resetPasswordEmail(url)
      await sendEmail({ to: user.email, subject, html, text })
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 วัน
    updateAge: 60 * 60 * 24, // ต่ออายุ session เมื่อใช้งานเกิน 1 วัน
  },
})

export type Session = typeof auth.$Infer.Session
