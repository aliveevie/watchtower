import {useParams, Link} from "react-router-dom"
import {useQuery} from "urql"
import {VAULT_DETAIL} from "@/lib/queries"
import {AnomalyFeed, type AnomalyRow} from "@/components/AnomalyFeed"
import {RuleTimeline, type RuleRow} from "@/components/RuleTimeline"
import {VaultRulesTable} from "@/components/VaultRulesTable"
import {explorer} from "@/lib/kite"
import {relTime, shortAddr} from "@/lib/utils"

type VaultData = {
  vaultSubscription: {
    id: string
    vault: string
    owner: string
    policyId: string
    subscribedAt: string
    active: boolean
  } | null
  probes: Array<{
    id: string
    service: string
    latencyMs: string
    httpStatus: number
    schemaValid: boolean
    timestamp: string
    txHash: string
  }>
  anomalies: AnomalyRow[]
  ruleChangeProposals: Array<Omit<RuleRow, "kind" | "vault">>
  ruleChangeExecutions: Array<Omit<RuleRow, "kind" | "vault">>
}

export default function VaultDetail() {
  const {address} = useParams<{address: string}>()
  const vault = (address ?? "0x").toLowerCase() as `0x${string}`
  const [result] = useQuery<VaultData>({
    query: VAULT_DETAIL,
    variables: {vault},
    requestPolicy: "cache-and-network",
  })

  const data = result.data
  const sub = data?.vaultSubscription

  const ruleRows: RuleRow[] = [
    ...(data?.ruleChangeProposals ?? []).map((r) => ({...r, kind: "proposed" as const, vault})),
    ...(data?.ruleChangeExecutions ?? []).map((r) => ({...r, kind: "executed" as const, vault})),
  ].sort((a, b) => Number(b.timestamp) - Number(a.timestamp))

  return (
    <div className="space-y-6">
      <Link to="/dashboard" className="text-xs text-dim hover:text-ink">
        ← back to dashboard
      </Link>

      <section className="card p-5">
        <div className="flex items-start gap-4">
          <div>
            <div className="text-xs text-dim">vault</div>
            <div className="mono text-lg">{address}</div>
            {sub && (
              <div className="text-xs text-dim mt-2">
                owner {shortAddr(sub.owner)} · subscribed {relTime(sub.subscribedAt)} ·{" "}
                <span className={sub.active ? "text-ok" : "text-degraded"}>
                  {sub.active ? "active" : "inactive"}
                </span>
              </div>
            )}
          </div>
          <a
            href={explorer.address(vault)}
            target="_blank"
            rel="noreferrer noopener"
            className="btn-secondary ml-auto text-xs"
          >
            on KiteScan ↗
          </a>
        </div>
      </section>

      <section>
        <h2 className="text-sm font-medium text-dim mb-2">On-chain spending rules (live)</h2>
        <VaultRulesTable vault={vault} />
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div>
          <h2 className="text-sm font-medium text-dim mb-2">Recent probes</h2>
          <div className="card divide-y divide-border max-h-96 overflow-y-auto">
            {(data?.probes ?? []).length === 0 ? (
              <div className="p-6 text-center text-dim text-sm">No probes yet.</div>
            ) : (
              data!.probes.map((p) => (
                <div key={p.id} className="p-2.5 flex items-center gap-3 text-sm">
                  <span className="mono">{p.service}</span>
                  <span className="mono text-xs ml-auto">{p.latencyMs}ms</span>
                  <span className="text-xs text-dim">{relTime(p.timestamp)}</span>
                </div>
              ))
            )}
          </div>
        </div>
        <div>
          <h2 className="text-sm font-medium text-dim mb-2">Anomalies</h2>
          <AnomalyFeed rows={data?.anomalies ?? []} />
        </div>
      </section>

      <section>
        <h2 className="text-sm font-medium text-dim mb-2">Rule changes</h2>
        <RuleTimeline rows={ruleRows} />
      </section>
    </div>
  )
}
