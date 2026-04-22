import {cn} from "@/lib/utils"

export type Policy = "strict" | "moderate" | "permissive"

const DESC: Record<Policy, string> = {
  strict: "WARN after 1 bad probe. Freeze on the 2nd. Tightest.",
  moderate: "WARN after 2. Degrade after 3. Balanced default.",
  permissive: "WARN after 4. Slower to freeze. For noisy providers.",
}

export function PolicyPicker({
  value,
  onChange,
}: {
  value: Policy
  onChange: (p: Policy) => void
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
      {(Object.keys(DESC) as Policy[]).map((p) => (
        <button
          key={p}
          onClick={() => onChange(p)}
          className={cn(
            "card p-4 text-left transition-colors",
            value === p ? "border-accent ring-1 ring-accent/40" : "hover:border-dim",
          )}
        >
          <div className="font-medium capitalize">{p}</div>
          <div className="text-xs text-dim mt-1">{DESC[p]}</div>
        </button>
      ))}
    </div>
  )
}
