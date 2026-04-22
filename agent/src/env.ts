import {z} from "zod"

const schema = z.object({
  KITE_RPC_URL: z.string().url(),
  KITE_CHAIN_ID: z.coerce.number().int().positive(),
  KITE_BUNDLER_URL: z.string().url(),
  WATCHTOWER_REGISTRY: z.string().regex(/^0x[0-9a-fA-F]{40}$/),
  WATCHTOWER_ATTESTOR: z.string().regex(/^0x[0-9a-fA-F]{40}$/),
  WATCHTOWER_EOA_PRIVATE_KEY: z.string().regex(/^0x[0-9a-fA-F]{64}$/),
  SETTLEMENT_TOKEN: z.string().regex(/^0x[0-9a-fA-F]{40}$/),
  GOLDSKY_SUBGRAPH_URL: z.string().url(),
  OPENAI_API_KEY: z.string().min(1),
  DECOY_WEATHER_SERVICE: z.string().url().optional(),
  DECOY_ECHO_SERVICE: z.string().url().optional(),
  DECOY_PROVIDER_HASH: z
    .string()
    .regex(/^0x[0-9a-fA-F]{64}$/)
    .optional(),
  DEMO_VAULT_ADDRESS: z
    .string()
    .regex(/^0x[0-9a-fA-F]{40}$/)
    .optional(),
})

export type Env = z.infer<typeof schema>

let cached: Env | null = null

export function env(): Env {
  if (cached) return cached
  const parsed = schema.safeParse(process.env)
  if (!parsed.success) {
    const missing = parsed.error.issues.map((i) => i.path.join(".")).join(", ")
    throw new Error(`Invalid agent env: ${missing}`)
  }
  cached = parsed.data
  return cached
}
