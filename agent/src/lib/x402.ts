import {Wallet} from "ethers"

/**
 * Minimal x402 client for probe calls. On a 402 response we read the
 * paymentRequirements the service advertises, sign an X-PAYMENT
 * authorization with the agent's EOA, and retry once.
 *
 * Designed to degrade gracefully — if the service returns a 402 in a
 * format we don't understand we capture the failure as a schema-invalid
 * probe instead of throwing, so the FSM still sees the signal.
 */
export type ProbeResult = {
  latencyMs: number
  httpStatus: number
  costWei: bigint
  schemaValid: boolean
  body: string
  error?: string
}

type PaymentRequirement = {
  scheme?: string
  network?: string
  asset?: string
  maxAmountRequired?: string
  resource?: string
  payTo?: string
  description?: string
  nonce?: string
  validAfter?: string
  validBefore?: string
}

function pickRequirement(body: unknown): PaymentRequirement | null {
  if (!body || typeof body !== "object") return null
  const b = body as Record<string, unknown>
  if (Array.isArray(b.accepts) && b.accepts.length > 0) {
    return b.accepts[0] as PaymentRequirement
  }
  if (typeof b.scheme === "string") return b as PaymentRequirement
  return null
}

async function readBody(res: Response): Promise<{text: string; json: unknown}> {
  const text = await res.text()
  try {
    return {text, json: JSON.parse(text)}
  } catch {
    return {text, json: null}
  }
}

function parseCost(req: PaymentRequirement | null): bigint {
  if (!req?.maxAmountRequired) return 0n
  try {
    return BigInt(req.maxAmountRequired)
  } catch {
    return 0n
  }
}

async function signXPayment(signer: Wallet, req: PaymentRequirement): Promise<string> {
  // EIP-712 transferWithAuthorization payload — standard EIP-3009 shape.
  // Encoded as base64(JSON) in the X-PAYMENT header per the x402 spec.
  const domain = {name: "USDT", version: "1", chainId: 2368, verifyingContract: req.asset ?? ""}
  const types = {
    TransferWithAuthorization: [
      {name: "from", type: "address"},
      {name: "to", type: "address"},
      {name: "value", type: "uint256"},
      {name: "validAfter", type: "uint256"},
      {name: "validBefore", type: "uint256"},
      {name: "nonce", type: "bytes32"},
    ],
  }
  const value = {
    from: signer.address,
    to: req.payTo ?? "0x0000000000000000000000000000000000000000",
    value: req.maxAmountRequired ?? "0",
    validAfter: req.validAfter ?? "0",
    validBefore: req.validBefore ?? `${Math.floor(Date.now() / 1000) + 60}`,
    nonce: req.nonce ?? `0x${"0".repeat(64)}`,
  }
  const signature = await signer.signTypedData(domain, types, value)
  const payload = {
    x402Version: 1,
    scheme: req.scheme ?? "exact",
    network: req.network ?? "kite-testnet",
    payload: {signature, authorization: value},
  }
  return Buffer.from(JSON.stringify(payload)).toString("base64")
}

export async function probe(
  service: string,
  signer: Wallet,
  timeoutMs = 10_000,
): Promise<ProbeResult> {
  const started = Date.now()
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const first = await fetch(service, {signal: controller.signal})
    if (first.status !== 402) {
      const body = await first.text()
      return {
        latencyMs: Date.now() - started,
        httpStatus: first.status,
        costWei: 0n,
        schemaValid: first.ok && body.length > 0,
        body,
      }
    }

    const {json, text: firstText} = await readBody(first)
    const req = pickRequirement(json)
    if (!req) {
      return {
        latencyMs: Date.now() - started,
        httpStatus: 402,
        costWei: 0n,
        schemaValid: false,
        body: firstText,
        error: "402 without parseable paymentRequirements",
      }
    }

    const header = await signXPayment(signer, req)
    const paid = await fetch(service, {signal: controller.signal, headers: {"X-PAYMENT": header}})
    const body = await paid.text()
    return {
      latencyMs: Date.now() - started,
      httpStatus: paid.status,
      costWei: parseCost(req),
      schemaValid: paid.ok && body.length > 0,
      body,
    }
  } catch (err) {
    return {
      latencyMs: Date.now() - started,
      httpStatus: 0,
      costWei: 0n,
      schemaValid: false,
      body: "",
      error: err instanceof Error ? err.message : String(err),
    }
  } finally {
    clearTimeout(timeout)
  }
}
