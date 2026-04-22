import {useEffect} from "react"
import {Link} from "react-router-dom"
import {useQuery} from "urql"
import {ACTIVE_SUBS, RECENT_PROBES, RECENT_ANOMALIES, RULE_PROPOSALS} from "@/lib/queries"
import {AnomalyFeed, type AnomalyRow} from "@/components/AnomalyFeed"
import {RuleTimeline, type RuleRow} from "@/components/RuleTimeline"
import {SeverityPill} from "@/components/SeverityPill"
import {explorer} from "@/lib/kite"
import {relTime, shortAddr} from "@/lib/utils"

type Sub = {id: string; vault: string; owner: string; policyId: string; subscribedAt: string; updatedAt: string}
type Probe = {
  id: string
  vault: string
  service: string
  latencyMs: string
  httpStatus: number
  schemaValid: boolean
  timestamp: string
  txHash: string
}

export default function Dashboard() {
  const [subs] = useQuery<{vaultSubscriptions: Sub[]}>({query: ACTIVE_SUBS, requestPolicy: "cache-and-network"})
  const [probes, reprobe] = useQuery<{probes: Probe[]}>({
    query: RECENT_PROBES,
    requestPolicy: "cache-and-network",
  })
  const [anoms, reanoms] = useQuery<{anomalies: AnomalyRow[]}>({
    query: RECENT_ANOMALIES,
    requestPolicy: "cache-and-network",
  })
  const [rules, rerules] = useQuery<{
    ruleChangeProposals: Array<Omit<RuleRow, "kind"> & {kind?: undefined}>
    ruleChangeExecutions: Array<Omit<RuleRow, "kind"> & {kind?: undefined}>
  }>({query: RULE_PROPOSALS, requestPolicy: "cache-and-network"})

  // Poll every 5s. Placed in useEffect so it doesn't queue a new timeout
  // on every render (the previous shape did, compounding quickly).
  useEffect(() => {
    const id = setInterval(() => {
      reprobe({requestPolicy: "network-only"})
      reanoms({requestPolicy: "network-only"})
      rerules({requestPolicy: "network-only"})
    }, 5000)
    return () => clearInterval(id)
  }, [reprobe, reanoms, rerules])

  const subsData = subs.data?.vaultSubscriptions ?? []
  const probesData = probes.data?.probes ?? []
  const anomsData = anoms.data?.anomalies ?? []
  const ruleRows: RuleRow[] = [
    ...(rules.data?.ruleChangeProposals ?? []).map((r) => ({...r, kind: "proposed" as const})),
    ...(rules.data?.ruleChangeExecutions ?? []).map((r) => ({...r, kind: "executed" as const})),
  ].sort((a, b) => Number(b.timestamp) - Number(a.timestamp))

  return (
    <div className="space-y-8">
      <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Kpi label="active vaults" value={subsData.length} />
        <Kpi label="probes (recent)" value={probesData.length} />
        <Kpi label="anomalies (recent)" value={anomsData.length} />
        <Kpi label="rule changes" value={ruleRows.length} />
      </section>

      <section>
        <h2 className="text-sm font-medium text-dim mb-2">Subscribed vaults</h2>
        {subsData.length === 0 ? (
          <div className="card p-6 text-center text-dim text-sm">
            No active subscriptions. <Link to="/" className="text-accent">Subscribe a vault</Link> to start.
          </div>
        ) : (
          <div className="card divide-y divide-border">
            {subsData.map((s) => (
              <Link key={s.id} to={`/vault/${s.vault}`} className="block p-3 hover:bg-bg/40">
                <div className="flex items-center gap-3 text-sm">
                  <span className="dot bg-ok" />
                  <span className="mono">{shortAddr(s.vault)}</span>
                  <span className="text-dim">owner {shortAddr(s.owner)}</span>
                  <span className="ml-auto text-xs text-dim">
                    subscribed {relTime(s.subscribedAt)}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div>
          <h2 className="text-sm font-medium text-dim mb-2">Probe stream</h2>
          <div className="card divide-y divide-border max-h-96 overflow-y-auto">
            {probesData.length === 0 ? (
              <div className="p-6 text-center text-dim text-sm">Waiting for the first probe…</div>
            ) : (
              probesData.map((p) => (
                <div key={p.id} className="p-2.5 flex items-center gap-3 text-sm">
                  <SeverityPill
                    severity={p.httpStatus === 0 || p.httpStatus >= 500 || !p.schemaValid ? 1 : 0}
                  />
                  <span className="mono">{p.service}</span>
                  <span className="text-dim truncate">{shortAddr(p.vault)}</span>
                  <span className="mono text-xs ml-auto">{p.latencyMs}ms</span>
                  <a
                    href={explorer.tx(p.txHash)}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="text-xs text-dim hover:text-ink"
                  >
                    {relTime(p.timestamp)} ↗
                  </a>
                </div>
              ))
            )}
          </div>
        </div>
        <div>
          <h2 className="text-sm font-medium text-dim mb-2">Anomalies</h2>
          <AnomalyFeed rows={anomsData} />
        </div>
      </section>

      <section>
        <h2 className="text-sm font-medium text-dim mb-2">Rule-change timeline</h2>
        <RuleTimeline rows={ruleRows} />
      </section>
    </div>
  )
}

function Kpi({label, value}: {label: string; value: number | string}) {
  return (
    <div className="card p-4">
      <div className="text-xs text-dim">{label}</div>
      <div className="mono text-2xl mt-1">{value}</div>
    </div>
  )
}
