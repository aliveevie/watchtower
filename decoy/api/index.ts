import type {IncomingMessage, ServerResponse} from "node:http"

export const config = {runtime: "nodejs"}

export default async function handler(_req: IncomingMessage, res: ServerResponse): Promise<void> {
  res.statusCode = 200
  res.setHeader("content-type", "text/html; charset=utf-8")
  res.end(`<!doctype html>
<meta charset="utf-8">
<title>Watchtower x402 decoy</title>
<style>
  body { font-family: ui-monospace, SF Mono, monospace; background: #0a0a0a; color: #fafafa; max-width: 640px; margin: 4rem auto; padding: 0 1.5rem; line-height: 1.6 }
  code { background: #1a1a1a; padding: 0.15rem 0.4rem; border-radius: 4px }
  h1 { color: #10b981 }
</style>
<h1>watchtower-decoy</h1>
<p>x402-priced weather endpoint used by the Watchtower agent for live demos.</p>
<p>
  <code>GET /api/weather</code> — returns <code>402</code> then, after X-PAYMENT, healthy weather JSON.<br>
  <code>GET /api/admin?mode=ok|slow|garbage|down|error500</code> — flip demo state (bearer).<br>
</p>
<p>See <a href="https://github.com/" style="color:#10b981">watchtower repo</a> for architecture.</p>
`)
}
