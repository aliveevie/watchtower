import {Contract} from "ethers"
import {env} from "../env.js"
import {wallet} from "./kite.js"

const ABI = [
  "function recordProbe(address vault, string service, uint256 latencyMs, uint16 httpStatus, uint256 costWei, bool schemaValid) external",
  "function recordAnomaly(address vault, string service, uint8 severity, string reason) external",
  "function recordRuleChangeProposed(address vault, address targetProvider, uint256 oldBudget, uint256 newBudget, string reason) external",
  "function recordRuleChangeExecuted(address vault, bytes32 userOpHash, address targetProvider) external",
]

export type ProbeAttestation = {
  vault: string
  service: string
  latencyMs: number
  httpStatus: number
  costWei: bigint
  schemaValid: boolean
}

export type AnomalyAttestation = {
  vault: string
  service: string
  severity: 0 | 1 | 2 | 3
  reason: string
}

export type RuleChangeProposal = {
  vault: string
  targetProvider: string
  oldBudget: bigint
  newBudget: bigint
  reason: string
}

export type RuleChangeExecution = {
  vault: string
  userOpHash: string
  targetProvider: string
}

function contract(): Contract {
  return new Contract(env().WATCHTOWER_ATTESTOR, ABI, wallet())
}

export async function recordProbe(p: ProbeAttestation): Promise<string> {
  const tx = await contract().recordProbe!(
    p.vault,
    p.service,
    p.latencyMs,
    p.httpStatus,
    p.costWei,
    p.schemaValid,
  )
  const r = await tx.wait()
  return r!.hash
}

export async function recordAnomaly(a: AnomalyAttestation): Promise<string> {
  const trimmed = a.reason.slice(0, 256)
  const tx = await contract().recordAnomaly!(a.vault, a.service, a.severity, trimmed)
  const r = await tx.wait()
  return r!.hash
}

export async function recordRuleChangeProposed(r: RuleChangeProposal): Promise<string> {
  const tx = await contract().recordRuleChangeProposed!(
    r.vault,
    r.targetProvider,
    r.oldBudget,
    r.newBudget,
    r.reason.slice(0, 256),
  )
  const rec = await tx.wait()
  return rec!.hash
}

export async function recordRuleChangeExecuted(r: RuleChangeExecution): Promise<string> {
  const tx = await contract().recordRuleChangeExecuted!(r.vault, r.userOpHash, r.targetProvider)
  const rec = await tx.wait()
  return rec!.hash
}
