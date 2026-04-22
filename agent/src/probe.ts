import {env} from "./env.js"
import {wallet} from "./lib/kite.js"
import {probe as probeService, type ProbeResult} from "./lib/x402.js"
import {recordProbe} from "./lib/attestor.js"
import {readSpendingRules} from "./lib/vault.js"

export type ProbeTarget = {
  vault: string
  service: string
  url: string
  providerHash: string // bytes32 of the rule's targetProvider
}

export type ProbeOutcome = {
  target: ProbeTarget
  result: ProbeResult
  attestTxHash?: string
  error?: string
}

/**
 * Hashmap from provider bytes32 → public probe URL. For the demo we ship
 * with one known decoy. Production Watchtower would resolve this via a
 * service registry on Kite; for the hackathon, the env var is the registry.
 */
function providerUrlMap(): Record<string, {url: string; service: string}> {
  const e = env()
  const map: Record<string, {url: string; service: string}> = {}
  if (e.DECOY_PROVIDER_HASH && e.DECOY_WEATHER_SERVICE) {
    map[e.DECOY_PROVIDER_HASH.toLowerCase()] = {
      url: e.DECOY_WEATHER_SERVICE,
      service: "weather",
    }
  }
  return map
}

export async function runProbe(target: ProbeTarget): Promise<ProbeOutcome> {
  const result = await probeService(target.url, wallet())
  try {
    const hash = await recordProbe({
      vault: target.vault,
      service: target.service,
      latencyMs: result.latencyMs,
      httpStatus: result.httpStatus,
      costWei: result.costWei,
      schemaValid: result.schemaValid,
    })
    return {target, result, attestTxHash: hash}
  } catch (err) {
    return {target, result, error: err instanceof Error ? err.message : String(err)}
  }
}

/**
 * Reads the vault's current spending rules and resolves each targetProvider
 * bytes32 to a probe URL via the local registry. Rules with providers we
 * can't resolve are skipped (unknown service → nothing to probe).
 */
export async function probeTargetsFor(vault: string): Promise<ProbeTarget[]> {
  const rules = await readSpendingRules(vault)
  const map = providerUrlMap()
  const targets: ProbeTarget[] = []
  for (const rule of rules) {
    for (const hash of rule.targetProviders) {
      const hit = map[hash.toLowerCase()]
      if (!hit) continue
      targets.push({vault, service: hit.service, url: hit.url, providerHash: hash})
    }
  }
  return targets
}
