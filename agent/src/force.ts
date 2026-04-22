#!/usr/bin/env node
/**
 * Debug driver: fires a rule change directly, bypassing the FSM. Useful for
 * end-to-end pipeline verification when the policy engine's hysteresis has
 * already settled at a state and further ticks won't fire a transition.
 *
 * Usage: pnpm tsx src/force.ts <halve|clamp|remove|restore>
 */
import {config} from "dotenv"
config({path: new URL("../../.env", import.meta.url)})

import {env} from "./env.js"
import {executeRuleChange} from "./execute.js"
import type {PolicyAction} from "./policy.js"

function parseAction(arg: string | undefined): PolicyAction {
  const reason = "manual demo trigger"
  switch (arg) {
    case "halve":
      return {kind: "halve", reason}
    case "clamp":
      return {kind: "clamp", reason}
    case "remove":
      return {kind: "remove", reason}
    case "restore":
      return {kind: "restore", reason}
    default:
      throw new Error(`unknown action: ${arg}. use halve|clamp|remove|restore`)
  }
}

async function main(): Promise<void> {
  const e = env()
  if (!e.DEMO_VAULT_ADDRESS) throw new Error("DEMO_VAULT_ADDRESS not set")
  if (!e.DECOY_PROVIDER_HASH) throw new Error("DECOY_PROVIDER_HASH not set")

  const action = parseAction(process.argv[2])
  const res = await executeRuleChange({
    vault: e.DEMO_VAULT_ADDRESS,
    targetProvider: e.DECOY_PROVIDER_HASH,
    action,
  })
  const printable = JSON.stringify(
    res,
    (_, v) => (typeof v === "bigint" ? v.toString() : v),
    2,
  )
  console.log(printable)
  if (res.error) process.exit(1)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
