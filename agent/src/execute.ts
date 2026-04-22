import {readSpendingRules, writeSpendingRules, type Rule} from "./lib/vault.js"
import {recordRuleChangeProposed, recordRuleChangeExecuted} from "./lib/attestor.js"
import type {PolicyAction} from "./policy.js"

export type ExecuteParams = {
  vault: string
  targetProvider: string // bytes32 hex of the provider identifier
  action: PolicyAction
}

export type ExecuteResult = {
  attempted: boolean
  txHash?: string
  oldBudget?: bigint
  newBudget?: bigint
  skipped?: string
  error?: string
}

function matchedRuleIdx(rules: Rule[], provider: string): number {
  const target = provider.toLowerCase()
  return rules.findIndex((r) => r.targetProviders.some((p) => p.toLowerCase() === target))
}

function applyAction(
  action: PolicyAction,
  idx: number,
  rules: Rule[],
  provider: string,
): {rules: Rule[]; oldBudget: bigint; newBudget: bigint} | null {
  if (action.kind === "none") return null
  const cloned = rules.map((r) => ({...r, targetProviders: [...r.targetProviders]}))
  const rule = cloned[idx]!
  const old = rule.budget
  let next = old
  switch (action.kind) {
    case "halve":
      next = old / 2n
      cloned[idx] = {...rule, budget: next}
      break
    case "clamp":
      next = old / 10n
      cloned[idx] = {...rule, budget: next}
      break
    case "remove":
      next = 0n
      cloned[idx] = {
        ...rule,
        targetProviders: rule.targetProviders.filter((p) => p.toLowerCase() !== provider.toLowerCase()),
      }
      break
    case "restore":
      next = old * 2n
      cloned[idx] = {...rule, budget: next}
      break
  }
  return {rules: cloned, oldBudget: old, newBudget: next}
}

export async function executeRuleChange(p: ExecuteParams): Promise<ExecuteResult> {
  if (p.action.kind === "none") return {attempted: false, skipped: "no action"}

  const current = await readSpendingRules(p.vault)
  const idx = matchedRuleIdx(current, p.targetProvider)
  if (idx === -1) return {attempted: false, skipped: "no rule matches provider"}

  const applied = applyAction(p.action, idx, current, p.targetProvider)
  if (!applied) return {attempted: false, skipped: "action not applicable"}

  try {
    await recordRuleChangeProposed({
      vault: p.vault,
      targetProvider: addressFromBytes32(p.targetProvider),
      oldBudget: applied.oldBudget,
      newBudget: applied.newBudget,
      reason: p.action.reason,
    })
  } catch (err) {
    return {attempted: true, error: `record proposal: ${String(err)}`}
  }

  try {
    const sent = await writeSpendingRules(p.vault, applied.rules)
    if (sent.status !== "success") {
      return {
        attempted: true,
        txHash: sent.txHash,
        oldBudget: applied.oldBudget,
        newBudget: applied.newBudget,
        error: "tx reverted",
      }
    }
    await recordRuleChangeExecuted({
      vault: p.vault,
      userOpHash: sent.txHash,
      targetProvider: addressFromBytes32(p.targetProvider),
    })
    return {
      attempted: true,
      txHash: sent.txHash,
      oldBudget: applied.oldBudget,
      newBudget: applied.newBudget,
    }
  } catch (err) {
    return {
      attempted: true,
      oldBudget: applied.oldBudget,
      newBudget: applied.newBudget,
      error: err instanceof Error ? err.message : String(err),
    }
  }
}

// Provider is stored on-chain as bytes32. For the Attestor event (which
// takes an address) we pack the low 20 bytes as a display-only identifier.
function addressFromBytes32(b32: string): string {
  const clean = b32.startsWith("0x") ? b32.slice(2) : b32
  return "0x" + clean.slice(24).padStart(40, "0")
}
