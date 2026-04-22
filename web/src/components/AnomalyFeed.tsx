import {Link} from "react-router-dom"
import {explorer} from "@/lib/kite"
import {relTime, shortAddr} from "@/lib/utils"
import {SeverityPill} from "./SeverityPill"

export type AnomalyRow = {
  id: string
  vault: string
  service: string
  severity: number
  reason: string
  timestamp: string
  txHash: string
}

export function AnomalyFeed({rows}: {rows: AnomalyRow[]}) {
  if (rows.length === 0) {
    return (
      <div className="card p-6 text-center text-dim text-sm">
        No anomalies yet. Probes must trip a heuristic before the classifier runs.
      </div>
    )
  }
  return (
    <div className="card divide-y divide-border">
      {rows.map((a) => (
        <div key={a.id} className="p-3 flex items-start gap-3">
          <SeverityPill severity={a.severity} />
          <div className="flex-1 min-w-0">
            <div className="text-sm">
              <span className="text-dim">{a.service}</span>{" "}
              <Link to={`/vault/${a.vault}`} className="text-ink hover:text-accent">
                {shortAddr(a.vault)}
              </Link>
            </div>
            <div className="text-xs text-dim mt-0.5 break-words">{a.reason}</div>
          </div>
          <a
            href={explorer.tx(a.txHash)}
            target="_blank"
            rel="noreferrer noopener"
            className="text-xs text-dim hover:text-ink whitespace-nowrap"
          >
            {relTime(a.timestamp)} ↗
          </a>
        </div>
      ))}
    </div>
  )
}
