import {BigInt, Bytes, ByteArray} from "@graphprotocol/graph-ts"
import {
  ProbeExecuted as ProbeExecutedEvent,
  AnomalyDetected as AnomalyDetectedEvent,
  RuleChangeProposed as RuleChangeProposedEvent,
  RuleChangeExecuted as RuleChangeExecutedEvent,
} from "../generated/WatchtowerAttestor/WatchtowerAttestor"
import {Probe, Anomaly, RuleChangeProposal, RuleChangeExecution} from "../generated/schema"

function eventId(txHash: Bytes, logIndex: BigInt): Bytes {
  // logIndex.toHexString() yields uneven widths (0x0, 0x1, 0x10, …) which
  // makes the concatenated hex string invalid for Bytes. Build a stable
  // 8-char hex suffix from the uint32 representation.
  let idx = logIndex.toI32()
  let suffix = ""
  for (let i = 7; i >= 0; i--) {
    const nibble = (idx >> (i * 4)) & 0xf
    suffix += nibble.toString(16)
  }
  return Bytes.fromByteArray(ByteArray.fromHexString(txHash.toHexString() + suffix))
}

export function handleProbeExecuted(event: ProbeExecutedEvent): void {
  const id = eventId(event.transaction.hash, event.logIndex)
  const p = new Probe(id)
  p.vault = event.params.vault
  p.service = event.params.service
  p.latencyMs = event.params.latencyMs
  p.httpStatus = event.params.httpStatus
  p.costWei = event.params.costWei
  p.schemaValid = event.params.schemaValid
  p.timestamp = event.params.timestamp
  p.blockNumber = event.block.number
  p.txHash = event.transaction.hash
  p.save()
}

export function handleAnomalyDetected(event: AnomalyDetectedEvent): void {
  const id = eventId(event.transaction.hash, event.logIndex)
  const a = new Anomaly(id)
  a.vault = event.params.vault
  a.service = event.params.service
  a.severity = event.params.severity
  a.reason = event.params.reason
  a.timestamp = event.params.timestamp
  a.blockNumber = event.block.number
  a.txHash = event.transaction.hash
  a.save()
}

export function handleRuleChangeProposed(event: RuleChangeProposedEvent): void {
  const id = eventId(event.transaction.hash, event.logIndex)
  const r = new RuleChangeProposal(id)
  r.vault = event.params.vault
  r.targetProvider = event.params.targetProvider
  r.oldBudget = event.params.oldBudget
  r.newBudget = event.params.newBudget
  r.reason = event.params.reason
  r.timestamp = event.params.timestamp
  r.blockNumber = event.block.number
  r.txHash = event.transaction.hash
  r.save()
}

export function handleRuleChangeExecuted(event: RuleChangeExecutedEvent): void {
  const id = eventId(event.transaction.hash, event.logIndex)
  const r = new RuleChangeExecution(id)
  r.vault = event.params.vault
  r.targetProvider = event.params.targetProvider
  r.userOpHash = event.params.userOpHash
  r.timestamp = event.params.timestamp
  r.blockNumber = event.block.number
  r.txHash = event.transaction.hash
  r.save()
}
