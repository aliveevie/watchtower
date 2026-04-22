import {LineChart, Line, ResponsiveContainer, YAxis, Tooltip} from "recharts"
import {SeverityPill} from "./SeverityPill"

export type ServiceStats = {
  service: string
  severity: number
  p50: number
  failureRate: number
  sparkline: {t: number; latency: number}[]
  lastSeen?: number
}

export function ServiceHealthCard({stats}: {stats: ServiceStats}) {
  return (
    <div className="card p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-sm text-dim">service</div>
          <div className="font-medium">{stats.service}</div>
        </div>
        <SeverityPill severity={stats.severity} />
      </div>
      <div className="h-16 -mx-2">
        <ResponsiveContainer>
          <LineChart data={stats.sparkline}>
            <YAxis hide domain={["auto", "auto"]} />
            <Tooltip
              contentStyle={{background: "#121215", border: "1px solid #1f1f23", fontSize: 11}}
              labelFormatter={() => ""}
              formatter={(v: unknown) => [`${v} ms`, "latency"]}
            />
            <Line
              type="monotone"
              dataKey="latency"
              stroke="#22d3ee"
              strokeWidth={1.25}
              dot={false}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div className="grid grid-cols-2 gap-3 text-xs text-dim">
        <div>
          <div>p50</div>
          <div className="mono text-ink">{stats.p50} ms</div>
        </div>
        <div>
          <div>failure rate</div>
          <div className="mono text-ink">{(stats.failureRate * 100).toFixed(0)}%</div>
        </div>
      </div>
    </div>
  )
}
