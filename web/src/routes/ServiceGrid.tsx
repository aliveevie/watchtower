import {useQuery} from "urql"
import {SERVICE_GRID} from "@/lib/queries"
import {ServiceHealthCard, type ServiceStats} from "@/components/ServiceHealthCard"

type GridData = {
  probes: Array<{service: string; latencyMs: string; httpStatus: number; schemaValid: boolean; timestamp: string}>
  anomalies: Array<{service: string; severity: number; timestamp: string}>
}

export default function ServiceGrid() {
  const [result] = useQuery<GridData>({query: SERVICE_GRID, requestPolicy: "cache-and-network"})
  const data = result.data

  if (!data) {
    return <div className="card p-6 text-sm text-dim">Loading services…</div>
  }

  const byService = new Map<string, ServiceStats>()
  for (const p of data.probes) {
    const s = byService.get(p.service) ?? {
      service: p.service,
      severity: 0,
      p50: 0,
      failureRate: 0,
      sparkline: [],
      lastSeen: 0,
    }
    s.sparkline.push({t: Number(p.timestamp), latency: Number(p.latencyMs)})
    if (Number(p.timestamp) > (s.lastSeen ?? 0)) s.lastSeen = Number(p.timestamp)
    byService.set(p.service, s)
  }

  for (const s of byService.values()) {
    s.sparkline.sort((a, b) => a.t - b.t)
    const lats = s.sparkline.map((d) => d.latency).sort((a, b) => a - b)
    s.p50 = lats[Math.floor(lats.length / 2)] ?? 0
    const svc = data.probes.filter((p) => p.service === s.service)
    const fails = svc.filter((p) => p.httpStatus === 0 || p.httpStatus >= 500 || !p.schemaValid).length
    s.failureRate = svc.length === 0 ? 0 : fails / svc.length
  }

  for (const a of data.anomalies) {
    const s = byService.get(a.service)
    if (!s) continue
    if (a.severity > s.severity) s.severity = a.severity
  }

  const services = [...byService.values()].sort((a, b) => b.severity - a.severity)

  if (services.length === 0) {
    return (
      <div className="card p-8 text-center text-dim text-sm">
        No probe data yet. The agent's first tick will populate this grid.
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <header>
        <h2 className="text-xl font-semibold tracking-tight">Service fleet</h2>
        <p className="text-sm text-dim mt-1">Every x402 service Watchtower has probed on your behalf.</p>
      </header>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {services.map((s) => (
          <ServiceHealthCard key={s.service} stats={s} />
        ))}
      </div>
    </div>
  )
}
