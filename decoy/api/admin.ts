import type {IncomingMessage, ServerResponse} from "node:http"

export const config = {runtime: "nodejs"}

/**
 * Lightweight smoke check. Mode toggling happens via query param on
 * the /api/weather endpoint itself (e.g., ?mode=down) because Vercel
 * serverless functions don't share module state between invocations.
 */
export default async function handler(_req: IncomingMessage, res: ServerResponse): Promise<void> {
  res.statusCode = 200
  res.setHeader("content-type", "application/json")
  res.end(
    JSON.stringify({
      ok: true,
      envMode: process.env.DECOY_MODE ?? null,
      hint: "flip mode via query param, e.g. /api/weather?mode=down",
    }),
  )
}
