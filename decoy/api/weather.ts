import type {IncomingMessage, ServerResponse} from "node:http"

export const config = {runtime: "nodejs"}

type Mode = "ok" | "slow" | "garbage" | "down" | "error500"
const VALID: Mode[] = ["ok", "slow", "garbage", "down", "error500"]

function resolveMode(req: IncomingMessage): Mode {
  const q = new URL(req.url ?? "/", "http://x").searchParams.get("mode")
  if (q && VALID.includes(q as Mode)) return q as Mode
  const env = process.env.DECOY_MODE
  if (env && VALID.includes(env as Mode)) return env as Mode
  return "ok"
}

const PAY_TO = process.env.DECOY_PAY_TO ?? "0x4e70A1751Ad82F9F7B85cEFB90dbf5b3B8D27a82"
const ASSET = process.env.DECOY_ASSET ?? "0x0fF5393387ad2f9f691FD6Fd28e07E3969e27e63"
const PRICE = process.env.DECOY_PRICE ?? "1000"
const RESOURCE = process.env.DECOY_RESOURCE ?? "https://watchtower-decoy.vercel.app/api/weather"

function json(res: ServerResponse, status: number, body: unknown): void {
  res.statusCode = status
  res.setHeader("content-type", "application/json")
  res.setHeader("cache-control", "no-store")
  res.end(JSON.stringify(body))
}

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const auth = (req.headers["x-payment"] ?? "") as string

  if (!auth) {
    const validBefore = Math.floor(Date.now() / 1000) + 300
    return json(res, 402, {
      x402Version: 1,
      error: "payment required",
      accepts: [
        {
          scheme: "exact",
          network: "kite-testnet",
          asset: ASSET,
          maxAmountRequired: PRICE,
          resource: RESOURCE,
          description: "Current weather for San Francisco",
          payTo: PAY_TO,
          nonce: "0x" + "00".repeat(32),
          validAfter: "0",
          validBefore: `${validBefore}`,
        },
      ],
    })
  }

  try {
    const decoded = JSON.parse(Buffer.from(auth, "base64").toString("utf8"))
    if (!decoded || typeof decoded !== "object" || !decoded.payload) {
      return json(res, 400, {error: "malformed X-PAYMENT"})
    }
  } catch {
    return json(res, 400, {error: "X-PAYMENT not base64(JSON)"})
  }

  const mode = resolveMode(req)

  if (mode === "down") {
    res.statusCode = 503
    res.end("service unavailable")
    return
  }
  if (mode === "slow") {
    await new Promise((r) => setTimeout(r, 6000))
  }
  if (mode === "garbage") {
    res.statusCode = 200
    res.setHeader("content-type", "text/plain")
    res.end("OK\u0000\u0000malformed\u0000not json")
    return
  }
  if (mode === "error500") {
    return json(res, 500, {error: "upstream weather api exploded"})
  }

  return json(res, 200, {
    location: "San Francisco, CA",
    temperatureF: 68 + Math.round(Math.random() * 6 - 3),
    conditions: "partly cloudy",
    humidity: 54,
    observedAt: new Date().toISOString(),
    paymentOk: true,
  })
}
