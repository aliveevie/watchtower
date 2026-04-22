import {explorer} from "@/lib/kite"
import {relTime, shortAddr} from "@/lib/utils"
import {formatUnits} from "viem"

export type RuleRow = {
  id: string
  kind: "proposed" | "executed"
  targetProvider: string
  oldBudget?: string
  newBudget?: string
  reason?: string
  userOpHash?: string
  timestamp: string
  txHash: string
}

export function RuleTimeline({rows}: {rows: RuleRow[]}) {
  if (rows.length === 0) {
    return <div className="card p-6 text-center text-dim text-sm">No rule changes yet.</div>
  }
  return (
    <div className="card divide-y divide-border">
      {rows.map((r) => (
        <div key={r.id} className="p-3 flex items-start gap-3 text-sm">
          <span
            className={`pill ${r.kind === "executed" ? "border-ok/30 text-ok bg-ok/10" : "border-warn/30 text-warn bg-warn/10"}`}
          >
            {r.kind}
          </span>
          <div className="flex-1 min-w-0">
            <div className="truncate">
              <span className="text-dim">provider</span> {shortAddr(r.targetProvider)}
              {r.kind === "proposed" && r.oldBudget && r.newBudget && (
                <span className="text-dim">
                  {" "}
                  · {formatUnits(BigInt(r.oldBudget), 18)} → {formatUnits(BigInt(r.newBudget), 18)}
                </span>
              )}
            </div>
            {r.reason && <div className="text-xs text-dim truncate">{r.reason}</div>}
          </div>
          <a
            href={explorer.tx(r.txHash)}
            target="_blank"
            rel="noreferrer noopener"
            className="text-xs text-dim hover:text-ink whitespace-nowrap"
          >
            {relTime(r.timestamp)} ↗
          </a>
        </div>
      ))}
    </div>
  )
}
