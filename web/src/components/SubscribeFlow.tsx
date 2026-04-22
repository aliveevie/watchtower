import {useState} from "react"
import {useAccount, useWriteContract, useWaitForTransactionReceipt} from "wagmi"
import {keccak256, toBytes} from "viem"
import {PolicyPicker, type Policy} from "./PolicyPicker"
import {addresses, explorer} from "@/lib/kite"
import {registryAbi} from "@/lib/contracts"
import {shortAddr} from "@/lib/utils"

function policyId(p: Policy): `0x${string}` {
  return keccak256(toBytes(p))
}

/**
 * V1 subscribe: collects the user's vault address and policy, then writes to
 * WatchtowerRegistry. Vault deployment + operator authorization via
 * gokite-aa-sdk is wired as a stretch in Week 4 — for the demo we accept an
 * existing vault proxy address pasted by the user.
 */
export function SubscribeFlow() {
  const {address, isConnected} = useAccount()
  const [vault, setVault] = useState<string>("")
  const [policy, setPolicy] = useState<Policy>("moderate")
  const {data: hash, writeContract, isPending, error} = useWriteContract()
  const {isLoading: confirming, isSuccess} = useWaitForTransactionReceipt({hash})

  const canSubmit =
    isConnected &&
    /^0x[0-9a-fA-F]{40}$/.test(vault) &&
    addresses.registry !== "0x"

  function submit() {
    if (!canSubmit) return
    writeContract({
      address: addresses.registry,
      abi: registryAbi,
      functionName: "subscribe",
      args: [vault as `0x${string}`, policyId(policy)],
    })
  }

  return (
    <div className="card p-6 space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">Subscribe your vault</h2>
        <p className="text-sm text-dim mt-1">
          Watchtower will probe the services in your vault's spending rules, classify anomalies with
          an LLM, and tighten your budgets automatically when things go bad.
        </p>
      </div>

      <div className="space-y-3">
        <div>
          <label className="text-xs text-dim">Step 1 · Connected wallet</label>
          <div className="mono text-sm mt-1">{isConnected ? shortAddr(address) : "not connected"}</div>
        </div>
        <div>
          <label className="text-xs text-dim" htmlFor="vault">
            Step 2 · ClientAgentVault proxy address
          </label>
          <input
            id="vault"
            placeholder="0x…"
            value={vault}
            onChange={(e) => setVault(e.target.value.trim())}
            className="mt-1 block w-full bg-bg border border-border rounded-md px-3 py-2 mono text-sm
                       focus:outline-none focus:border-accent"
          />
          <p className="text-xs text-dim mt-1">
            Paste the proxy address of your vault. Deploying a fresh vault via the AA SDK ships in week 4.
          </p>
        </div>
        <div>
          <label className="text-xs text-dim">Step 3 · Pick a policy</label>
          <div className="mt-2">
            <PolicyPicker value={policy} onChange={setPolicy} />
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button className="btn-primary" disabled={!canSubmit || isPending || confirming} onClick={submit}>
          {isPending ? "Sign in wallet…" : confirming ? "Confirming…" : "Subscribe"}
        </button>
        {hash && (
          <a
            href={explorer.tx(hash)}
            target="_blank"
            rel="noreferrer noopener"
            className="text-xs text-dim hover:text-ink"
          >
            view tx ↗
          </a>
        )}
        {isSuccess && <span className="text-xs text-ok">Subscribed. Indexing momentarily.</span>}
        {error && <span className="text-xs text-degraded truncate max-w-md">{error.message}</span>}
      </div>
    </div>
  )
}
