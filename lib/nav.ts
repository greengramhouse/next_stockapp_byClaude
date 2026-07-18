import {
  LayoutGrid,
  Package,
  PackagePlus,
  PackageMinus,
  History,
  BarChart3,
  Users,
  UserRound,
  Settings,
  type LucideIcon,
} from "lucide-react"

export type NavItem = {
  href: string
  label: string
  icon: LucideIcon
  // badge นับแบบ dynamic จาก key นี้ (เติมค่าใน shell)
  badgeKey?: "lowStock"
}

export type NavGroup = {
  title: string
  items: NavItem[]
}

export const navGroups: NavGroup[] = [
  {
    title: "เมนูหลัก",
    items: [
      { href: "/", label: "ภาพรวม", icon: LayoutGrid },
      { href: "/products", label: "สินค้า", icon: Package },
      { href: "/stock-in", label: "รับสินค้าเข้า", icon: PackagePlus },
      { href: "/stock-out", label: "เบิกจ่ายสินค้า", icon: PackageMinus },
      {
        href: "/history",
        label: "ประวัติ / Export",
        icon: History,
        badgeKey: "lowStock",
      },
    ],
  },
  {
    title: "อื่นๆ",
    items: [
      { href: "/reports", label: "รายงาน", icon: BarChart3 },
      { href: "/users", label: "ผู้ใช้งาน", icon: Users },
      { href: "/profile", label: "โปรไฟล์", icon: UserRound },
      { href: "/settings", label: "ตั้งค่า", icon: Settings },
    ],
  },
]

// ชื่อ + คำบรรยายหัวข้อของแต่ละหน้า (ใช้ใน topbar)
export const pageMeta: Record<string, { title: string; subtitle: string }> = {
  "/": {
    title: "ภาพรวมคลังสินค้า",
    subtitle: "สรุปสถานะสต็อกและการเคลื่อนไหวล่าสุด",
  },
  "/products": {
    title: "จัดการสินค้า",
    subtitle: "เพิ่ม แก้ไข ลบ และค้นหาสินค้าในคลัง",
  },
  "/stock-in": {
    title: "รับสินค้าเข้า",
    subtitle: "บันทึกการรับเข้าและเพิ่มยอดสต็อกอัตโนมัติ",
  },
  "/stock-out": {
    title: "เบิกจ่ายสินค้า",
    subtitle: "บันทึกการเบิกจ่ายและตัดยอดสต็อกอัตโนมัติ (กันเบิกเกิน)",
  },
  "/history": {
    title: "ประวัติการเคลื่อนไหว",
    subtitle: "รายการรับเข้า-เบิกจ่ายทั้งหมด",
  },
  "/reports": {
    title: "รายงาน",
    subtitle: "สรุปมูลค่าสต็อกแยกตามหมวดหมู่ และแนวโน้มการเคลื่อนไหว",
  },
  "/users": { title: "ผู้ใช้งาน", subtitle: "จัดการรายชื่อผู้ใช้งานระบบ" },
  "/profile": { title: "โปรไฟล์", subtitle: "จัดการข้อมูลส่วนตัวและรหัสผ่าน" },
  "/settings": {
    title: "ตั้งค่า",
    subtitle: "ปรับแต่งการแสดงผลและการแจ้งเตือน",
  },
}

export function metaForPath(pathname: string): {
  title: string
  subtitle: string
} {
  return pageMeta[pathname] ?? { title: "Green Gram Stock", subtitle: "" }
}
