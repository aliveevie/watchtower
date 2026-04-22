import {
  createPublicClient,
  createWalletClient,
  custom,
  http,
  keccak256,
  toBytes,
  type Address,
  type Hex,
  type WalletClient,
  type PublicClient,
} from "viem"

export type Policy = "strict" | "moderate" | "permissive"

export const REGISTRY_ABI = [
  {
    type: "function",
    name: "subscribe",
    stateMutability: "nonpayable",
    inputs: [
      {name: "vault", type: "address"},
      {name: "policyId", type: "bytes32"},
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "unsubscribe",
    stateMutability: "nonpayable",
    inputs: [{name: "vault", type: "address"}],
    outputs: [],
  },
  {
    type: "function",
    name: "changePolicy",
    stateMutability: "nonpayable",
    inputs: [
      {name: "vault", type: "address"},
      {name: "newPolicyId", type: "bytes32"},
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "getSubscription",
    stateMutability: "view",
    inputs: [{name: "vault", type: "address"}],
    outputs: [
      {
        name: "",
        type: "tuple",
        components: [
          {name: "vault", type: "address"},
          {name: "owner", type: "address"},
          {name: "policyId", type: "bytes32"},
          {name: "subscribedAt", type: "uint64"},
          {name: "active", type: "bool"},
        ],
      },
    ],
  },
] as const

export const KITE_TESTNET = {
  chainId: 2368,
  rpcUrl: "https://rpc-testnet.gokite.ai/",
  registry: "0xB9630e6a529608484D7f24C9b8C9B30e0d81d003" as Address,
} as const

export function policyIdOf(p: Policy): Hex {
  return keccak256(toBytes(p))
}

export type WatchtowerOptions = {
  /** Registry address override. Defaults to the canonical Kite testnet deploy. */
  registry?: Address
  /** wagmi- or EIP-1193-compatible wallet provider. Required for writes. */
  wallet?: {provider: unknown; account: Address}
  /** Optional custom RPC URL for reads. */
  rpcUrl?: string
}

export type Watchtower = {
  subscribe: (vault: Address, policy?: Policy) => Promise<Hex>
  unsubscribe: (vault: Address) => Promise<Hex>
  changePolicy: (vault: Address, policy: Policy) => Promise<Hex>
  getSubscription: (vault: Address) => Promise<{
    vault: Address
    owner: Address
    policyId: Hex
    subscribedAt: bigint
    active: boolean
  }>
}

/**
 * The 10-line SDK. Example:
 *
 *     const wt = createWatchtower({ wallet: { provider: window.ethereum, account } })
 *     await wt.subscribe(myVault, "moderate")
 */
export function createWatchtower(opts: WatchtowerOptions = {}): Watchtower {
  const registry = opts.registry ?? KITE_TESTNET.registry
  const publicClient: PublicClient = createPublicClient({
    transport: http(opts.rpcUrl ?? KITE_TESTNET.rpcUrl),
  })

  function walletClient(): WalletClient {
    if (!opts.wallet) throw new Error("watchtower: wallet required for write calls")
    return createWalletClient({
      account: opts.wallet.account,
      transport: custom(opts.wallet.provider as Parameters<typeof custom>[0]),
    })
  }

  return {
    async subscribe(vault, policy = "moderate") {
      return walletClient().writeContract({
        chain: null,
        account: opts.wallet!.account,
        address: registry,
        abi: REGISTRY_ABI,
        functionName: "subscribe",
        args: [vault, policyIdOf(policy)],
      })
    },
    async unsubscribe(vault) {
      return walletClient().writeContract({
        chain: null,
        account: opts.wallet!.account,
        address: registry,
        abi: REGISTRY_ABI,
        functionName: "unsubscribe",
        args: [vault],
      })
    },
    async changePolicy(vault, policy) {
      return walletClient().writeContract({
        chain: null,
        account: opts.wallet!.account,
        address: registry,
        abi: REGISTRY_ABI,
        functionName: "changePolicy",
        args: [vault, policyIdOf(policy)],
      })
    },
    async getSubscription(vault) {
      const s = await publicClient.readContract({
        address: registry,
        abi: REGISTRY_ABI,
        functionName: "getSubscription",
        args: [vault],
      })
      return {
        vault: s.vault,
        owner: s.owner,
        policyId: s.policyId,
        subscribedAt: s.subscribedAt,
        active: s.active,
      }
    },
  }
}

export {keccak256, toBytes}
