import OpenAI from "openai"
import {env} from "./env.js"
import type {ProbeResult} from "./lib/x402.js"
import type {RecentProbe} from "./lib/goldsky.js"

export type Severity = 0 | 1 | 2 | 3 // OK, WARN, DEGRADED, FROZEN

export type Classification = {
  severity: Severity
  reason: string
  source: "llm" | "heuristic"
}

type Baseline = {
  count: number
  failureRate: number
  p50LatencyMs: number
  schemaDriftRate: number
}

function computeBaseline(history: RecentProbe[]): Baseline {
  if (history.length === 0) {
    return {count: 0, failureRate: 0, p50LatencyMs: 0, schemaDriftRate: 0}
  }
  const fails = history.filter((p) => p.httpStatus === 0 || p.httpStatus >= 500 || !p.schemaValid).length
  const drift = history.filter((p) => !p.schemaValid).length
  const sorted = [...history.map((p) => Number(p.latencyMs))].sort((a, b) => a - b)
  const p50 = sorted[Math.floor(sorted.length / 2)] ?? 0
  return {
    count: history.length,
    failureRate: fails / history.length,
    p50LatencyMs: p50,
    schemaDriftRate: drift / history.length,
  }
}

/** Pure-threshold fallback. Fires when the LLM is unavailable. */
function heuristicClassify(current: ProbeResult, baseline: Baseline): Classification {
  const failing = current.httpStatus === 0 || current.httpStatus >= 500 || !current.schemaValid
  const latencyCliff = baseline.p50LatencyMs > 0 && current.latencyMs > baseline.p50LatencyMs * 4

  if (failing && baseline.failureRate > 0.5) {
    return {severity: 3, reason: `failure rate ${(baseline.failureRate * 100).toFixed(0)}%`, source: "heuristic"}
  }
  if (failing && baseline.failureRate > 0.25) {
    return {
      severity: 2,
      reason: `sustained failures (rate ${(baseline.failureRate * 100).toFixed(0)}%)`,
      source: "heuristic",
    }
  }
  if (failing || latencyCliff) {
    const reason = failing
      ? `probe failed (status ${current.httpStatus}, schemaValid=${current.schemaValid})`
      : `latency ${current.latencyMs}ms vs p50 ${baseline.p50LatencyMs}ms`
    return {severity: 1, reason, source: "heuristic"}
  }
  return {severity: 0, reason: "within baseline", source: "heuristic"}
}

function trips(current: ProbeResult, baseline: Baseline): boolean {
  if (current.httpStatus === 0 || current.httpStatus >= 500) return true
  if (!current.schemaValid) return true
  if (baseline.p50LatencyMs > 0 && current.latencyMs > baseline.p50LatencyMs * 2) return true
  if (baseline.failureRate > 0.1) return true
  return false
}

let _openai: OpenAI | null = null
function openai(): OpenAI {
  if (_openai) return _openai
  _openai = new OpenAI({apiKey: env().OPENAI_API_KEY})
  return _openai
}

const CLASSIFICATION_SCHEMA = {
  name: "anomaly_classification",
  strict: true,
  schema: {
    type: "object",
    additionalProperties: false,
    properties: {
      severity: {
        type: "string",
        enum: ["OK", "WARN", "DEGRADED", "FROZEN"],
        description: "OK = normal, WARN = suspicious, DEGRADED = sustained misbehavior, FROZEN = stop paying.",
      },
      reason: {
        type: "string",
        description: "One concise sentence, ≤180 chars, grounded in the input.",
      },
    },
    required: ["severity", "reason"],
  },
} as const

const SEV_MAP: Record<string, Severity> = {OK: 0, WARN: 1, DEGRADED: 2, FROZEN: 3}

async function llmClassify(
  service: string,
  current: ProbeResult,
  baseline: Baseline,
): Promise<Classification | null> {
  const payloadSnippet = current.body.slice(0, 500)
  const content = [
    `You are Watchtower's anomaly classifier. Classify the latest probe of an x402 API service.`,
    `Service: ${service}`,
    `Current probe: status=${current.httpStatus} latency=${current.latencyMs}ms schemaValid=${current.schemaValid} error=${current.error ?? "none"}`,
    `Baseline over last ${baseline.count} probes: failureRate=${(baseline.failureRate * 100).toFixed(0)}% p50Latency=${baseline.p50LatencyMs}ms schemaDrift=${(baseline.schemaDriftRate * 100).toFixed(0)}%`,
    `Response body (truncated):\n${payloadSnippet}`,
    `Return severity + one-sentence reason. Use FROZEN only for clear malice or total failure.`,
  ].join("\n")

  try {
    const res = await openai().chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {role: "system", content: "Return JSON that matches the schema. Be terse and specific."},
        {role: "user", content},
      ],
      response_format: {type: "json_schema", json_schema: CLASSIFICATION_SCHEMA},
      temperature: 0,
    })
    const raw = res.choices[0]?.message?.content
    if (!raw) return null
    const parsed = JSON.parse(raw) as {severity: string; reason: string}
    const sev = SEV_MAP[parsed.severity]
    if (sev === undefined) return null
    return {severity: sev, reason: parsed.reason.slice(0, 180), source: "llm"}
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    console.warn("[classify] llm call failed, falling back to heuristic:", msg)
    return null
  }
}

export async function classify(
  service: string,
  current: ProbeResult,
  history: RecentProbe[],
): Promise<Classification> {
  const baseline = computeBaseline(history)
  if (!trips(current, baseline)) {
    return {severity: 0, reason: "within baseline", source: "heuristic"}
  }
  const llm = await llmClassify(service, current, baseline)
  if (llm) return llm
  return heuristicClassify(current, baseline)
}
