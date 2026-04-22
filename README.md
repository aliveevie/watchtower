<div align="center">

```
 ██╗    ██╗ █████╗ ████████╗ ██████╗██╗  ██╗████████╗ ██████╗ ██╗    ██╗███████╗██████╗
 ██║    ██║██╔══██╗╚══██╔══╝██╔════╝██║  ██║╚══██╔══╝██╔═══██╗██║    ██║██╔════╝██╔══██╗
 ██║ █╗ ██║███████║   ██║   ██║     ███████║   ██║   ██║   ██║██║ █╗ ██║█████╗  ██████╔╝
 ██║███╗██║██╔══██║   ██║   ██║     ██╔══██║   ██║   ██║   ██║██║███╗██║██╔══╝  ██╔══██╗
 ╚███╔███╔╝██║  ██║   ██║   ╚██████╗██║  ██║   ██║   ╚██████╔╝╚███╔███╔╝███████╗██║  ██║
  ╚══╝╚══╝ ╚═╝  ╚═╝   ╚═╝    ╚═════╝╚═╝  ╚═╝   ╚═╝    ╚═════╝  ╚══╝╚══╝ ╚══════╝╚═╝  ╚═╝
```

### The autonomous security layer for the agentic economy

Watchtower probes every x402 service an on-chain agent can pay, classifies anomalies with a language model, and rewrites the agent's on-chain spending rules before a failing or malicious provider drains its budget.

<br />

[**Live Application**](https://watchtower.ibxlab.com) · [**Video Walkthrough**](https://youtu.be/QT4_aWt7tYw) · [**Source**](https://github.com/aliveevie/watchtower)

<br />

![Network](https://img.shields.io/badge/Kite_Testnet-2368-7C3AED?style=for-the-badge)
![Runtime](https://img.shields.io/badge/Vercel-Fluid_Compute-000000?style=for-the-badge&logo=vercel&logoColor=white)
![Index](https://img.shields.io/badge/Goldsky-Subgraph-F59E0B?style=for-the-badge)
![License](https://img.shields.io/badge/License-MIT-22C55E?style=for-the-badge)

![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Solidity](https://img.shields.io/badge/Solidity-0.8.24-363636?style=flat-square&logo=solidity&logoColor=white)
![Foundry](https://img.shields.io/badge/Foundry-000000?style=flat-square&logo=foundry)
![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=flat-square&logo=vite&logoColor=white)
![OpenAI](https://img.shields.io/badge/OpenAI-gpt--4o--mini-412991?style=flat-square&logo=openai&logoColor=white)

</div>

---

## Overview

Every AI agent that spends money on-chain is one misbehaving dependency away from a drained wallet. The x402 payment standard makes it trivial for an agent to pay per-call — it also makes it trivial for a broken or adversarial service to extract value from that agent forever, one `200 OK` at a time.

Watchtower closes that gap. It operates as a **meta-agent** that continuously audits the services other agents pay, reasons about anomalies, and autonomously rewrites the `ClientAgentVault` spending rules that govern access to those services. Every probe, classification, and rule change is committed to Kite L1 as an indexed event, so the system's behavior is fully auditable by any third party without trusting the operator.

The product is live, the loop closes end-to-end on the public testnet, and the entire control path — from detection to on-chain enforcement — runs without a human in the loop.

---

## Architecture

```
                     ┌──────────────────────────────────────────────────────────────┐
                     │                    WATCHTOWER CONTROL LOOP                   │
                     └──────────────────────────────────────────────────────────────┘

 ╔═══════════════╗        ╔═══════════════╗        ╔═══════════════╗        ╔═══════════════╗
 ║               ║        ║               ║        ║               ║        ║               ║
 ║    PROBE      ║  ────▶ ║   CLASSIFY    ║  ────▶ ║    ENFORCE    ║  ────▶ ║    ATTEST     ║
 ║               ║        ║               ║        ║               ║        ║               ║
 ║  paid x402    ║        ║  LLM +        ║        ║  hysteresis   ║        ║  Kite L1 tx   ║
 ║  call, real   ║        ║  heuristic    ║        ║  FSM rewrites ║        ║  via Attestor ║
 ║  settlement   ║        ║  baseline     ║        ║  vault rules  ║        ║  contract     ║
 ║               ║        ║               ║        ║               ║        ║               ║
 ╚═══════════════╝        ╚═══════════════╝        ╚═══════════════╝        ╚═══════════════╝
         │                        │                        │                        │
         ▼                        ▼                        ▼                        ▼
    ┌────────────────────────────────────────────────────────────────────────────────────┐
    │    Kite L1    ·    WatchtowerAttestor    ·    ClientAgentVault    ·    Registry    │
    └────────────────────────────────────────────────────────────────────────────────────┘
                                             │
                                             ▼
                            ┌──────────────────────────────┐
                            │    Goldsky subgraph (GQL)    │
                            └──────────────────────────────┘
                                             │
                                             ▼
                            ┌──────────────────────────────┐
                            │   Live React dashboard       │
                            │   KPIs · feed · FSM state    │
                            └──────────────────────────────┘
```

Each subscribed vault declares a set of `targetProviders`. The watcher resolves each provider hash to a live x402 endpoint, issues a paid call, and measures latency, HTTP status, and schema validity against a rolling baseline. Results are handed to a structured OpenAI classifier (`gpt-4o-mini`) which returns one of `OK`, `WARN`, `DEGRADED`, or `FROZEN`; a threshold-based heuristic takes over if the language model is unavailable. A monotonic-up hysteresis state machine consumes the classification history and, on each escalation, calls `ClientAgentVault.setSpendingRules` to **halve** the budget, **clamp** it to ten percent, or **remove** the provider entirely.

---

## Core Capabilities

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>Autonomous rule rewrite</h3>
      The watcher holds direct write authority over the demo vault. When the finite-state machine escalates, the agent issues a real <code>setSpendingRules</code> transaction — no human approval, no off-chain queue, no centralised operator.
    </td>
    <td width="50%" valign="top">
      <h3>On-chain auditability</h3>
      Every probe, anomaly, and rule change is emitted by the <code>WatchtowerAttestor</code> contract. The entire decision trail is verifiable from block explorer data alone, with no trusted log to compromise.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>LLM-driven classification</h3>
      A structured JSON-schema OpenAI call produces a severity label and a concise, grounded rationale. Each rationale is stored on-chain in the anomaly event, giving every action a human-readable justification that third parties can inspect.
    </td>
    <td width="50%" valign="top">
      <h3>Time-decay hysteresis</h3>
      State is recomputed every tick from a ten-minute anomaly window, so transient failures do not pin a vault to a degraded state forever. Recoveries are detected; the FSM re-enters <code>OK</code> without manual intervention.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>Database-free</h3>
      The subgraph is the source of truth for history; the chain is the source of truth for vault state. Cold starts are safe — any watcher process can resume by reading the existing on-chain state.
    </td>
    <td width="50%" valign="top">
      <h3>One-call SDK</h3>
      Third-party agents subscribe their vault with a single <code>subscribe()</code> call from the published TypeScript SDK. No custom contract deploys, no bespoke configuration.
    </td>
  </tr>
</table>

---

## On-chain Footprint

All addresses are live on Kite testnet (chain id `2368`) and browsable on [KiteScan](https://testnet.kitescan.ai).

| Component | Address |
|---|---|
| **WatchtowerRegistry** — subscription entry point | [`0xB9630e6a529608484D7f24C9b8C9B30e0d81d003`](https://testnet.kitescan.ai/address/0xB9630e6a529608484D7f24C9b8C9B30e0d81d003) |
| **WatchtowerAttestor** — probe + rule-change event log | [`0xd9E3b8D695A0847EF5fa2b5f23A6089c83C94afA`](https://testnet.kitescan.ai/address/0xd9E3b8D695A0847EF5fa2b5f23A6089c83C94afA) |
| **ClientAgentVault implementation** | [`0xB5AAFCC6DD4DFc2B80fb8BCcf406E1a2Fd559e23`](https://testnet.kitescan.ai/address/0xB5AAFCC6DD4DFc2B80fb8BCcf406E1a2Fd559e23) |
| **Demo vault** (reference subscriber) | [`0x735baac55e612e772bb922D2EA01aF7E97A1F2e2`](https://testnet.kitescan.ai/address/0x735baac55e612e772bb922D2EA01aF7E97A1F2e2) |
| **Autonomous rule rewrite** (reference tx, 5 → 2.5 KITE) | [`0x5ade89cb…1e83`](https://testnet.kitescan.ai/tx/0x5ade89cb951980169c1882ed91d4c8f15c14bd16d23f8c0a4ecec35493fe1e83) |

Historical events are indexed by the Goldsky subgraph `watchtower/1.0.1`.

---

## Technology

| Layer | Choice |
|---|---|
| Settlement chain | Kite testnet 2368 · RPC `rpc-testnet.gokite.ai` · Explorer `testnet.kitescan.ai` |
| Smart contracts | Solidity `^0.8.24`, Foundry, OpenZeppelin `ERC1967Proxy` |
| Account abstraction | `gokite-aa-sdk` with bundler `bundler-service.staging.gokite.ai` |
| Gasless settlement | EIP-3009 via `gasless.gokite.ai/testnet` |
| Indexer | Goldsky instant subgraph on `kite-ai-testnet` |
| Classification | OpenAI `gpt-4o-mini` with JSON-schema structured outputs; heuristic fallback |
| Control plane | Vercel Fluid Compute, Vercel Cron |
| Frontend | Vite 6, React 18, wagmi, urql, Tailwind |
| SDK / tooling | TypeScript 5.7, pnpm workspaces |

---

## Repository

```
watchtower
├── contracts      Foundry project — WatchtowerRegistry, WatchtowerAttestor, tests
├── agent          probe / classify / policy / execute control loop
├── api            Vercel serverless entrypoint that invokes agent.tick()
├── sdk            typed subscribe() helper for third-party integrators
├── subgraph       Goldsky instant subgraph definition + mappings
├── decoy          x402 reference service with configurable failure modes
├── web            React + wagmi dashboard consumed at watchtower.ibxlab.com
└── slides         deck source
```

---

## Local Development

**Prerequisites** — Node.js `>= 20`, [pnpm](https://pnpm.io) `10.x`, [Foundry](https://getfoundry.sh) (for contract work), and an OpenAI API key.

**1. Clone and install**

```bash
git clone https://github.com/aliveevie/watchtower.git
cd watchtower
pnpm install
```

**2. Configure environment**

Copy the example file and fill in the required values. All keys are documented inline.

```bash
cp .env.example .env
```

At minimum you need: `KITE_RPC_URL`, `KITE_CHAIN_ID`, `WATCHTOWER_REGISTRY`, `WATCHTOWER_ATTESTOR`, `WATCHTOWER_EOA_PRIVATE_KEY`, `GOLDSKY_SUBGRAPH_URL`, and `OPENAI_API_KEY`. For the demo loop also set `DECOY_WEATHER_SERVICE`, `DECOY_PROVIDER_HASH`, and `DEMO_VAULT_ADDRESS`.

**3. Build the workspace**

```bash
pnpm --filter @watchtower/sdk build
pnpm --filter @watchtower/agent build
```

**4. Run the pieces**

| Task | Command |
|---|---|
| Compile and test contracts | `pnpm contracts:build && pnpm contracts:test` |
| Run one agent tick against live subgraph state | `pnpm --filter @watchtower/agent tick` |
| Start the dashboard at `http://localhost:5173` | `pnpm --filter @watchtower/web dev` |
| Run the decoy x402 service locally | `pnpm --filter @watchtower/decoy dev` |
| Deploy the subgraph (requires Goldsky CLI auth) | `pnpm subgraph:deploy` |

**5. Verify end to end**

With the dashboard running locally and a vault subscribed on testnet, invoking the agent tick command should produce a new row in the anomaly feed within a few seconds — confirming that the probe reached the decoy, the classifier labelled it, and the Attestor emitted an event that the subgraph indexed.

---

## Security Model

Watchtower operates under three invariants that together give the system its guarantees:

1. **Authority is explicit.** The watcher only rewrites vaults that have actively opted in through `WatchtowerRegistry.subscribe`. Vaults retain unilateral `unsubscribe` and can revoke at any block.
2. **Actions are committed.** Every probe, classification, proposed rule, and executed rule is a distinct on-chain event. There is no off-chain log that can diverge from reality.
3. **State is reconstructible.** The finite-state machine derives its current state from on-chain history alone. A destroyed watcher instance can be replaced with no loss of consistency.

---

## Links

- **Application** — <https://watchtower.ibxlab.com>
- **Walkthrough** — <https://youtu.be/QT4_aWt7tYw>
- **Source** — <https://github.com/aliveevie/watchtower>
- **Explorer** — <https://testnet.kitescan.ai>

---

<div align="center">
<sub>Built on Kite AI.</sub>
</div>
