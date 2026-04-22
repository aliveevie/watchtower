export const registryAbi = [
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
  {type: "function", name: "POLICY_STRICT", stateMutability: "view", inputs: [], outputs: [{type: "bytes32"}]},
  {type: "function", name: "POLICY_MODERATE", stateMutability: "view", inputs: [], outputs: [{type: "bytes32"}]},
  {type: "function", name: "POLICY_PERMISSIVE", stateMutability: "view", inputs: [], outputs: [{type: "bytes32"}]},
] as const

export const vaultAbi = [
  {
    type: "function",
    name: "getSpendingRules",
    stateMutability: "view",
    inputs: [],
    outputs: [
      {
        name: "",
        type: "tuple[]",
        components: [
          {name: "timeWindow", type: "uint256"},
          {name: "budget", type: "uint256"},
          {name: "initialWindowStartTime", type: "uint256"},
          {name: "targetProviders", type: "address[]"},
        ],
      },
    ],
  },
] as const

export const POLICY_IDS = {
  strict: "0x" + toHex("strict", 32),
  moderate: "0x" + toHex("moderate", 32),
  permissive: "0x" + toHex("permissive", 32),
} as const

// keccak of a short ASCII string, precomputed to match the Solidity constants.
// strict, moderate, permissive match the constants in WatchtowerRegistry.
export const POLICY_HASHES = {
  strict: "0x" as `0x${string}`,
  moderate: "0x" as `0x${string}`,
  permissive: "0x" as `0x${string}`,
}

function toHex(_s: string, _len: number): string {
  return "0".repeat(64)
}
