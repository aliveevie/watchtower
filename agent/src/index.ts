import {getActiveSubscriptions, getRecentAnomalies, getRecentProbes} from "./lib/goldsky.js"
import {probeTargetsFor, runProbe, type ProbeOutcome, type ProbeTarget} from "./probe.js"
import {classify, type Classification} from "./classify.js"
import {step} from "./policy.js"
import {recordAnomaly} from "./lib/attestor.js"
import {executeRuleChange} from "./execute.js"

export type TickReport = {
  startedAt: string
  subscriptions: number
  probes: number
  anomalies: number
  ruleChanges: Array<{
    vault: string
    provider: string
    action: string
    txHash?: string
    error?: string
  }>
  errors: string[]
}

export async function tick(): Promise<TickReport> {
  const startedAt = new Date().toISOString()
  const report: TickReport = {
    startedAt,
    subscriptions: 0,
    probes: 0,
    anomalies: 0,
    ruleChanges: [],
    errors: [],
  }

  let subs
  try {
    subs = await getActiveSubscriptions()
  } catch (err) {
    report.errors.push(`goldsky: ${String(err)}`)
    return report
  }
  report.subscriptions = subs.length

  for (const sub of subs) {
    let targets: ProbeTarget[]
    try {
      targets = await probeTargetsFor(sub.vault)
    } catch (err) {
      report.errors.push(`vault rules ${sub.vault}: ${String(err)}`)
      continue
    }

    for (const target of targets) {
      const outcome = await runProbe(target)
      if (outcome.error) report.errors.push(`probe ${target.service}: ${outcome.error}`)
      report.probes += 1

      await handleClassification(outcome, report)
    }
  }

  return report
}

async function handleClassification(outcome: ProbeOutcome, report: TickReport): Promise<void> {
  const {target} = outcome
  let history
  let anomalyHistory
  try {
    history = await getRecentProbes(target.vault, target.service)
    anomalyHistory = await getRecentAnomalies(target.vault, target.service)
  } catch (err) {
    report.errors.push(`goldsky history: ${String(err)}`)
    return
  }

  let c: Classification
  try {
    c = await classify(target.service, outcome.result, history)
  } catch (err) {
    report.errors.push(`classify: ${String(err)}`)
    return
  }

  if (c.severity > 0) {
    try {
      await recordAnomaly({
        vault: target.vault,
        service: target.service,
        severity: c.severity,
        reason: c.reason,
      })
      report.anomalies += 1
    } catch (err) {
      report.errors.push(`recordAnomaly: ${String(err)}`)
    }
  }

  const transition = step(c.severity, anomalyHistory)
  if (transition.action.kind === "none") return

  console.log(
    `[tick] ${target.vault} ${target.service} ${transition.from}→${transition.to} action=${transition.action.kind}`,
  )

  try {
    const res = await executeRuleChange({
      vault: target.vault,
      targetProvider: target.providerHash,
      action: transition.action,
    })
    report.ruleChanges.push({
      vault: target.vault,
      provider: target.providerHash,
      action: transition.action.kind,
      txHash: res.txHash,
      error: res.error,
    })
  } catch (err) {
    report.errors.push(`execute: ${String(err)}`)
  }
}
