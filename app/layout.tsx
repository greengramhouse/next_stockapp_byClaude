import type { Metadata } from "next"
import { Inter, Anuphan } from "next/font/google"
import "./globals.css"

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
})

const anuphan = Anuphan({
  variable: "--font-anuphan",
  subsets: ["thai", "latin"],
  weight: ["300", "400", "500", "600", "700"],
})

export const metadata: Metadata = {
  title: "Green Gram Stock — ระบบคลังสินค้าเบิกจ่าย",
  description:
    "ระบบคลังสินค้าเบิกจ่ายภายในองค์กร — จัดการสินค้า รับเข้า เบิกจ่าย พร้อมแจ้งเตือนใกล้หมด",
}

// รันก่อน hydrate เพื่อกันจอกระพริบ (FOUC) ตอนสลับ dark/light
const themeInit = `(function(){try{var t=localStorage.getItem('gg-theme');var d=t?t==='dark':window.matchMedia('(prefers-color-scheme: dark)').matches;if(d)document.documentElement.classList.add('dark')}catch(e){}})()`

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="th"
      suppressHydrationWarning
      className={`${inter.variable} ${anuphan.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
      </head>
      <body className="min-h-full">{children}</body>
    </html>
  )
}
