import {defineChain} from "viem"

export const kiteTestnet = defineChain({
  id: Number(import.meta.env.VITE_KITE_CHAIN_ID ?? 2368),
  name: "Kite Testnet",
  nativeCurrency: {name: "KITE", symbol: "KITE", decimals: 18},
  rpcUrls: {
    default: {http: [import.meta.env.VITE_KITE_RPC_URL ?? "https://rpc-testnet.gokite.ai/"]},
  },
  blockExplorers: {
    default: {
      name: "KiteScan",
      url: import.meta.env.VITE_KITE_EXPLORER ?? "https://testnet.kitescan.ai",
    },
  },
  testnet: true,
})

export const addresses = {
  registry: (import.meta.env.VITE_WATCHTOWER_REGISTRY ?? "0x") as `0x${string}`,
  attestor: (import.meta.env.VITE_WATCHTOWER_ATTESTOR ?? "0x") as `0x${string}`,
  settlementToken: (import.meta.env.VITE_SETTLEMENT_TOKEN ?? "0x") as `0x${string}`,
  settlementContract: (import.meta.env.VITE_SETTLEMENT_CONTRACT ?? "0x") as `0x${string}`,
  vaultImpl: (import.meta.env.VITE_CLIENT_AGENT_VAULT_IMPL ?? "0x") as `0x${string}`,
  watchtowerAA: (import.meta.env.VITE_WATCHTOWER_AA_ADDRESS ?? "0x") as `0x${string}`,
}

export const explorer = {
  address: (addr: string) =>
    `${import.meta.env.VITE_KITE_EXPLORER ?? "https://testnet.kitescan.ai"}/address/${addr}`,
  tx: (hash: string) =>
    `${import.meta.env.VITE_KITE_EXPLORER ?? "https://testnet.kitescan.ai"}/tx/${hash}`,
}
