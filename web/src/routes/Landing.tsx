import {useEffect} from "react"
import {Link} from "react-router-dom"
import {useQuery} from "urql"
import {gql} from "urql"
import {SubscribeFlow} from "@/components/SubscribeFlow"
import {explorer} from "@/lib/kite"
import {formatEther} from "viem"
import {relTime, shortAddr} from "@/lib/utils"

const LANDING_STATS = gql`
  query LandingStats {
    vaultSubscriptions(where: {active: true}, first: 100) {
      id
    }
    probes(first: 1000, orderBy: timestamp, orderDirection: desc) {
      id
    }
    anomalies(first: 1000, orderBy: timestamp, orderDirection: desc) {
      id
    }
    ruleChangeExecutions(first: 5, orderBy: timestamp, orderDirection: desc) {
      id
      vault
      targetProvider
      timestamp
      txHash
    }
    latestProposal: ruleChangeProposals(first: 1, orderBy: timestamp, orderDirection: desc) {
      oldBudget
      newBudget
      reason
    }
  }
`

type Stats = {
  vaultSubscriptions: Array<{id: string}>
  probes: Array<{id: string}>
  anomalies: Array<{id: string}>
  ruleChangeExecutions: Array<{
    id: string
    vault: string
    targetProvider: string
    timestamp: string
    txHash: string
  }>
  latestProposal: Array<{oldBudget: string; newBudget: string; reason: string}>
}

function fmtKite(wei: string): string {
  try {
    const v = Number(formatEther(BigInt(wei)))
    return v.toLocaleString(undefined, {maximumFractionDigits: 3})
  } catch {
    return wei
  }
}

export default function Landing() {
  const [stats, refetch] = useQuery<Stats>({
    query: LANDING_STATS,
    requestPolicy: "cache-and-network",
  })

  useEffect(() => {
    const id = setInterval(() => refetch({requestPolicy: "network-only"}), 10000)
    return () => clearInterval(id)
  }, [refetch])

  const d = stats.data
  const vaultCount = d?.vaultSubscriptions.length ?? 0
  const probeCount = d?.probes.length ?? 0
  const anomalyCount = d?.anomalies.length ?? 0
  const ruleChangeCount = d?.ruleChangeExecutions.length ?? 0
  const latestRuleChange = d?.ruleChangeExecutions[0]
  const latestProposal = d?.latestProposal[0]

  return (
    <div className="space-y-10">
      <section className="pt-8 pb-4">
        <div className="flex items-center gap-2 text-xs text-dim mb-4">
          <span className="dot bg-ok animate-pulse" />
          <span>agent online · 60s cadence · Kite testnet</span>
        </div>
        <h1 className="text-4xl md:text-5xl font-semibold tracking-tight">
          The autonomous security agent for the <span className="text-accent">agentic economy</span>.
        </h1>
        <p className="mt-4 text-dim text-lg max-w-2xl">
          Watchtower probes every x402 service your vault can pay, classifies anomalies with an LLM, and
          rewrites your on-chain spending rules before a broken or malicious provider drains your budget.
        </p>
        <div className="mt-6 flex items-center gap-3">
          <Link className="btn-primary" to="#subscribe">
            Subscribe your vault
          </Link>
          <Link className="btn-secondary" to="/dashboard">
            Live dashboard
          </Link>
        </div>
      </section>

      <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <LiveKpi label="vaults protected" value={vaultCount} accent />
        <LiveKpi label="probes on-chain" value={probeCount} />
        <LiveKpi label="anomalies classified" value={anomalyCount} />
        <LiveKpi label="rule changes fired" value={ruleChangeCount} accent />
      </section>

      {latestRuleChange && latestProposal && (
        <section className="card p-5 border-accent/30">
          <div className="text-xs text-dim flex items-center gap-2 mb-2">
            <span className="dot bg-accent" />
            <span>latest autonomous action · {relTime(latestRuleChange.timestamp)}</span>
          </div>
          <div className="text-sm">
            Budget for vault <span className="mono">{shortAddr(latestRuleChange.vault)}</span> rewritten from{" "}
            <span className="mono text-warn">{fmtKite(latestProposal.oldBudget)} KITE</span> →{" "}
            <span className="mono text-ok">{fmtKite(latestProposal.newBudget)} KITE</span>
          </div>
          <div className="text-xs text-dim mt-2 italic">"{latestProposal.reason}"</div>
          <a
            href={explorer.tx(latestRuleChange.txHash)}
            target="_blank"
            rel="noreferrer noopener"
            className="text-xs text-accent hover:underline mt-3 inline-block"
          >
            view tx on KiteScan ↗
          </a>
        </section>
      )}

      <section id="subscribe">
        <SubscribeFlow />
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card p-5">
          <div className="text-accent text-2xl font-semibold mono">1</div>
          <div className="font-medium mt-2">Probe</div>
          <div className="text-xs text-dim mt-1">
            Real paid x402 calls every 60 seconds. Measures latency, status, schema drift.
          </div>
        </div>
        <div className="card p-5">
          <div className="text-accent text-2xl font-semibold mono">2</div>
          <div className="font-medium mt-2">Classify</div>
          <div className="text-xs text-dim mt-1">
            OpenAI returns a structured severity label. Threshold fallback if the LLM is down.
          </div>
        </div>
        <div className="card p-5">
          <div className="text-accent text-2xl font-semibold mono">3</div>
          <div className="font-medium mt-2">Enforce</div>
          <div className="text-xs text-dim mt-1">
            Hysteresis FSM halves, clamps, or removes bad providers from your vault's rules.
          </div>
        </div>
      </section>
    </div>
  )
}

function LiveKpi({label, value, accent}: {label: string; value: number; accent?: boolean}) {
  return (
    <div className={`card p-4 ${accent ? "border-accent/30" : ""}`}>
      <div className="text-xs text-dim">{label}</div>
      <div className={`mono text-3xl mt-1 ${accent ? "text-accent" : ""}`}>{value}</div>
    </div>
  )
}
