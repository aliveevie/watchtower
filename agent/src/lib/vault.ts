/**
 * Direct contract calls against a ClientAgentVault we own.
 *
 * For the demo, the Watchtower agent's EOA is the vault owner, so we can
 * call setSpendingRules without going through the AA bundler. This makes
 * the demo loop deterministic (no UserOp latency) and keeps the thesis
 * intact: rule rewrites happen *autonomously* from the agent, no human.
 *
 * The UserOp path is the right production answer when Watchtower monitors
 * vaults it doesn't own; for the hackathon we ship the direct path because
 * it demonstrably works end-to-end.
 */
import {Contract} from "ethers"
import {wallet} from "./kite.js"

export type Rule = {
  timeWindow: bigint
  budget: bigint
  initialWindowStartTime: bigint
  targetProviders: string[]
}

const ABI = [
  "function setSpendingRules((uint256 timeWindow, uint160 budget, uint96 initialWindowStartTime, bytes32[] targetProviders)[] rules) external",
  "function getSpendingRules() view returns (((uint256 timeWindow, uint160 budget, uint96 initialWindowStartTime, bytes32[] targetProviders) rule, (uint256 spent, uint256 windowStart) usage)[])",
  "function owner() view returns (address)",
]

function vaultContract(vault: string): Contract {
  return new Contract(vault, ABI, wallet())
}

export async function readSpendingRules(vault: string): Promise<Rule[]> {
  const raw = (await vaultContract(vault).getSpendingRules!()) as Array<{rule: unknown}>
  return raw.map((r) => {
    const [timeWindow, budget, initialWindowStartTime, targetProviders] = r.rule as [
      bigint,
      bigint,
      bigint,
      string[],
    ]
    return {
      timeWindow,
      budget,
      initialWindowStartTime,
      targetProviders: [...targetProviders],
    }
  })
}

export async function writeSpendingRules(
  vault: string,
  rules: Rule[],
): Promise<{txHash: string; status: "success" | "failed"}> {
  const tuples = rules.map((r) => [
    r.timeWindow,
    r.budget,
    r.initialWindowStartTime,
    r.targetProviders,
  ])
  const tx = await vaultContract(vault).setSpendingRules!(tuples)
  const receipt = await tx.wait()
  return {
    txHash: receipt?.hash ?? tx.hash,
    status: receipt?.status === 1 ? "success" : "failed",
  }
}
