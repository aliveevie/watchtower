import {JsonRpcProvider, Wallet} from "ethers"
import {env} from "../env.js"

let _provider: JsonRpcProvider | null = null
let _wallet: Wallet | null = null

export function provider(): JsonRpcProvider {
  if (_provider) return _provider
  const e = env()
  _provider = new JsonRpcProvider(e.KITE_RPC_URL, e.KITE_CHAIN_ID, {staticNetwork: true})
  return _provider
}

export function wallet(): Wallet {
  if (_wallet) return _wallet
  _wallet = new Wallet(env().WATCHTOWER_EOA_PRIVATE_KEY, provider())
  return _wallet
}

export function agentAddress(): string {
  return wallet().address
}
