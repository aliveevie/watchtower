import {clsx, type ClassValue} from "clsx"
import {twMerge} from "tailwind-merge"

export function cn(...classes: ClassValue[]): string {
  return twMerge(clsx(classes))
}

export function shortAddr(a: string | undefined): string {
  if (!a) return "—"
  return `${a.slice(0, 6)}…${a.slice(-4)}`
}

export function relTime(tsSec: string | number | bigint): string {
  const t = typeof tsSec === "bigint" ? Number(tsSec) : Number(tsSec)
  const now = Math.floor(Date.now() / 1000)
  const diff = now - t
  if (diff < 60) return `${diff}s ago`
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  return `${Math.floor(diff / 86400)}d ago`
}

export const severityLabel: Record<number, "OK" | "WARN" | "DEGRADED" | "FROZEN"> = {
  0: "OK",
  1: "WARN",
  2: "DEGRADED",
  3: "FROZEN",
}

export const severityClass: Record<number, string> = {
  0: "text-ok border-ok/30 bg-ok/10",
  1: "text-warn border-warn/30 bg-warn/10",
  2: "text-degraded border-degraded/30 bg-degraded/10",
  3: "text-frozen border-frozen/30 bg-frozen/10",
}
