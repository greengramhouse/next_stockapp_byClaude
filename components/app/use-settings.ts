"use client"

import { useCallback, useSyncExternalStore } from "react"

export type Settings = {
  // แสดง badge จำนวนสินค้าใกล้หมดบนเมนู
  lowStockBadge: boolean
  // จำนวนแถวเริ่มต้นของตารางสินค้า/ประวัติ
  defaultPageSize: number
}

const DEFAULTS: Settings = { lowStockBadge: true, defaultPageSize: 10 }
const STORAGE_KEY = "gg-settings"

// cache ไว้เพื่อให้ getSnapshot คืน object เดิมทุกครั้ง (ไม่งั้น useSyncExternalStore จะ re-render ไม่จบ)
let cache: Settings | null = null
const listeners = new Set<() => void>()

function subscribe(cb: () => void): () => void {
  listeners.add(cb)
  return () => {
    listeners.delete(cb)
  }
}

function load(): Settings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULTS
    const parsed = JSON.parse(raw) as Partial<Settings>
    return {
      lowStockBadge:
        typeof parsed.lowStockBadge === "boolean"
          ? parsed.lowStockBadge
          : DEFAULTS.lowStockBadge,
      defaultPageSize:
        typeof parsed.defaultPageSize === "number"
          ? parsed.defaultPageSize
          : DEFAULTS.defaultPageSize,
    }
  } catch {
    return DEFAULTS
  }
}

function getSnapshot(): Settings {
  if (!cache) cache = load()
  return cache
}

// ฝั่ง server ยังอ่าน localStorage ไม่ได้ — ใช้ค่า default ไปก่อน แล้ว React จะ re-render ให้หลัง hydrate
function getServerSnapshot(): Settings {
  return DEFAULTS
}

// อ่าน/แก้ค่าตั้งค่าของผู้ใช้ (เก็บใน localStorage — ผูกกับเบราว์เซอร์ ไม่ใช่บัญชี)
export function useSettings() {
  const settings = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  )

  const update = useCallback((patch: Partial<Settings>) => {
    cache = { ...getSnapshot(), ...patch }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cache))
    } catch {
      // localStorage ไม่พร้อมใช้งาน — ค่ายังมีผลจนกว่าจะปิดแท็บ
    }
    for (const l of listeners) l()
  }, [])

  return { settings, update }
}
