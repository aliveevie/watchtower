import {useReadContract} from "wagmi"
import {formatUnits} from "viem"
import {vaultAbi} from "@/lib/contracts"
import {shortAddr} from "@/lib/utils"

export function VaultRulesTable({vault}: {vault: `0x${string}`}) {
  const {data, isLoading, error} = useReadContract({
    address: vault,
    abi: vaultAbi,
    functionName: "getSpendingRules",
  })

  if (isLoading) return <div className="card p-4 text-sm text-dim">Reading on-chain rules…</div>
  if (error)
    return (
      <div className="card p-4 text-sm text-degraded">
        Could not read rules: {(error as Error).message}
      </div>
    )

  const rules = (data ?? []) as ReadonlyArray<{
    timeWindow: bigint
    budget: bigint
    initialWindowStartTime: bigint
    targetProviders: readonly `0x${string}`[]
  }>

  if (rules.length === 0) {
    return <div className="card p-4 text-sm text-dim">Vault has no spending rules yet.</div>
  }

  return (
    <div className="card overflow-hidden">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-xs text-dim bg-bg/40">
            <th className="py-2 px-3">#</th>
            <th className="py-2 px-3">window</th>
            <th className="py-2 px-3">budget</th>
            <th className="py-2 px-3">providers</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rules.map((r, i) => (
            <tr key={i}>
              <td className="py-2 px-3 text-dim">{i}</td>
              <td className="py-2 px-3 mono">{Number(r.timeWindow)}s</td>
              <td className="py-2 px-3 mono">{formatUnits(r.budget, 18)}</td>
              <td className="py-2 px-3 mono text-xs">
                {r.targetProviders.length === 0
                  ? "—"
                  : r.targetProviders.map((p) => shortAddr(p)).join(", ")}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
