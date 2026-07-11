"use client"

import { useCallback, useSyncExternalStore } from "react"

const STORAGE_KEY = "gg-theme"

// subscribe/emit สำหรับ sync สถานะ .dark บน <html> ข้ามทุก component ที่ใช้ hook นี้
const listeners = new Set<() => void>()

function subscribe(cb: () => void): () => void {
  listeners.add(cb)
  return () => {
    listeners.delete(cb)
  }
}

function getSnapshot(): boolean {
  return document.documentElement.classList.contains("dark")
}

// ฝั่ง server ยังไม่รู้ธีม (inline script ตั้งค่าให้ก่อน hydrate) — คืน false ไว้ก่อน
function getServerSnapshot(): boolean {
  return false
}

function emit() {
  for (const l of listeners) l()
}

// จัดการโหมดมืด/สว่างผ่าน class .dark บน <html> + จำค่าใน localStorage
export function useTheme() {
  const isDark = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)

  const setTheme = useCallback((dark: boolean) => {
    document.documentElement.classList.toggle("dark", dark)
    try {
      localStorage.setItem(STORAGE_KEY, dark ? "dark" : "light")
    } catch {
      // localStorage ไม่พร้อมใช้งาน — ข้ามได้
    }
    emit()
  }, [])

  const toggle = useCallback(() => {
    setTheme(!getSnapshot())
  }, [setTheme])

  return { isDark, toggle, setTheme }
}
