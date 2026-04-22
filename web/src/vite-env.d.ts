/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_KITE_RPC_URL: string
  readonly VITE_KITE_CHAIN_ID: string
  readonly VITE_KITE_EXPLORER: string
  readonly VITE_SETTLEMENT_TOKEN: string
  readonly VITE_SETTLEMENT_CONTRACT: string
  readonly VITE_CLIENT_AGENT_VAULT_IMPL: string
  readonly VITE_WATCHTOWER_REGISTRY: string
  readonly VITE_WATCHTOWER_ATTESTOR: string
  readonly VITE_GOLDSKY_SUBGRAPH_URL: string
  readonly VITE_GASLESS_ENDPOINT: string
  readonly VITE_BUNDLER_URL: string
  readonly VITE_WATCHTOWER_AA_ADDRESS: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
