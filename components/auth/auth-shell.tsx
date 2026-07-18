import Image from "next/image"
import { Box, CheckCircle2 } from "lucide-react"

import { ThemeToggle } from "@/components/app/theme-toggle"

const FEATURES = [
  "ติดตามสต็อกแบบ Real-time",
  "ป้องกันการเบิกเกินจำนวน",
  "รายงานการเคลื่อนไหวครบถ้วน",
]

// เลย์เอาต์ 2 คอลัมน์ของหน้า auth — แผงชมพูซ้าย (ซ่อนบนจอเล็ก) + ฟอร์มขวา
export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background lg:flex-row">
      <aside className="relative hidden overflow-hidden bg-[linear-gradient(160deg,#FFA8CB_0%,#FF84BA_55%,#F0568F_100%)] px-16 py-14 text-white lg:flex lg:w-[46%] lg:flex-col lg:justify-between">
        <div className="absolute -top-18 -right-18 size-65 rounded-full bg-white/12" />
        <div className="absolute bottom-15 -left-10 size-40 rounded-full bg-[#FFC94D]/22" />
        <div className="absolute -bottom-15 right-20 size-35 rounded-full bg-[#6EC3E8]/22" />

        <div className="relative z-1 flex items-center gap-3.5">
          <div className="rounded-2xl bg-white/97 p-1.25 shadow-[0_8px_24px_rgba(0,0,0,0.15)]">
            <Image
              src="/greengram-logo.png"
              alt="Green Gram Stock"
              width={44}
              height={44}
              className="block size-11 rounded-xl object-contain"
              priority
            />
          </div>
          <div>
            <div className="text-[17px] leading-tight font-extrabold">
              Green Gram Stock
            </div>
            <div className="text-[12.5px] text-white/85">
              ระบบคลังสินค้าเบิกจ่าย
            </div>
          </div>
        </div>

        <div className="relative z-1">
          <div className="mb-6 flex size-13 items-center justify-center rounded-2xl bg-white/18">
            <Box className="size-7" strokeWidth={1.7} />
          </div>
          <h1 className="mb-3.5 text-[38px] leading-tight font-extrabold tracking-tight">
            จัดการคลังสินค้า
            <br />
            อย่างง่ายดาย
          </h1>
          <p className="mb-6.5 max-w-100 text-[15.5px] leading-relaxed text-white/88">
            ระบบเบิกจ่ายสินค้าที่ออกแบบมาเพื่อประสิทธิภาพสูงสุดของทีมคลังสินค้าคุณ
          </p>
          <div className="flex flex-col gap-2.75">
            {FEATURES.map((feature) => (
              <div key={feature} className="flex items-center gap-2.5">
                <div className="flex size-5 shrink-0 items-center justify-center rounded-full bg-white/22">
                  <CheckCircle2 className="size-3.25" strokeWidth={2.2} />
                </div>
                <span className="text-[13.5px] text-white/92">{feature}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-1 text-xs text-white/70">
          © 2026 Green Gram Stock · จัดทำโดยทีมคลังสินค้า
        </div>
      </aside>

      <main className="relative flex flex-1 flex-col">
        <div className="flex items-center gap-2.5 p-5 pb-0 lg:hidden">
          <div className="rounded-xl bg-primary p-1">
            <Image
              src="/greengram-logo.png"
              alt="Green Gram Stock"
              width={26}
              height={26}
              className="block size-6.5 rounded-md object-contain"
            />
          </div>
          <div className="text-sm font-extrabold">Green Gram Stock</div>
        </div>

        <ThemeToggle className="absolute top-5 right-5 size-10 rounded-xl lg:top-7 lg:right-9" />

        <div className="flex flex-1 items-center justify-center px-5 py-8 lg:px-6 lg:py-10">
          <div className="w-full max-w-100">{children}</div>
        </div>
      </main>
    </div>
  )
}
