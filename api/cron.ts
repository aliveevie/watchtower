import type {IncomingMessage, ServerResponse} from "node:http"

export const config = {
  maxDuration: 60,
}

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const auth = req.headers["authorization"] ?? ""
  const secret = process.env.CRON_SECRET
  if (secret && auth !== `Bearer ${secret}`) {
    res.statusCode = 401
    res.end("unauthorized")
    return
  }

  try {
    const mod = await import("@watchtower/agent")
    const report = await mod.tick()
    res.setHeader("content-type", "application/json")
    res.statusCode = 200
    res.end(JSON.stringify(report, null, 2))
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    const stack = err instanceof Error ? err.stack : undefined
    res.setHeader("content-type", "application/json")
    res.statusCode = 500
    res.end(JSON.stringify({error: message, stack}, null, 2))
  }
}
