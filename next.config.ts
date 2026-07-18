import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  // build เป็น bundle แบบ standalone (.next/standalone) สำหรับรันบน Docker — ดู Dockerfile
  output: "standalone",
  // nodemailer ใช้ dynamic require ภายใน — ปล่อยให้ Node โหลดเองแทนที่จะให้ bundler จัดการ
  serverExternalPackages: ["nodemailer"],
}

export default nextConfig
