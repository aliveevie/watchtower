import {GraphQLClient, gql} from "graphql-request"
import {env} from "../env.js"

let _client: GraphQLClient | null = null

function client(): GraphQLClient {
  if (_client) return _client
  _client = new GraphQLClient(env().GOLDSKY_SUBGRAPH_URL)
  return _client
}

export type ActiveSubscription = {
  id: string
  vault: string
  owner: string
  policyId: string
  subscribedAt: string
}

const ACTIVE_SUBS = gql`
  query ActiveSubs {
    vaultSubscriptions(where: {active: true}, first: 100) {
      id
      vault
      owner
      policyId
      subscribedAt
    }
  }
`

export async function getActiveSubscriptions(): Promise<ActiveSubscription[]> {
  const data = await client().request<{vaultSubscriptions: ActiveSubscription[]}>(ACTIVE_SUBS)
  return data.vaultSubscriptions
}

export type RecentProbe = {
  latencyMs: string
  httpStatus: number
  schemaValid: boolean
  timestamp: string
}

const RECENT_PROBES = gql`
  query RecentProbes($vault: Bytes!, $service: String!) {
    probes(
      where: {vault: $vault, service: $service}
      orderBy: timestamp
      orderDirection: desc
      first: 20
    ) {
      latencyMs
      httpStatus
      schemaValid
      timestamp
    }
  }
`

export async function getRecentProbes(vault: string, service: string): Promise<RecentProbe[]> {
  const data = await client().request<{probes: RecentProbe[]}>(RECENT_PROBES, {
    vault: vault.toLowerCase(),
    service,
  })
  return data.probes
}

// Anomaly history powers the FSM. Limit to a rolling window so stale
// incidents don't permanently pin state — without this, once a vault hits
// DEGRADED/FROZEN it can never re-enter OK from the subgraph's perspective,
// and further transitions stop firing.
const ANOMALY_WINDOW_SECONDS = 600

const RECENT_ANOMALIES = gql`
  query RecentAnomalies($vault: Bytes!, $service: String!, $since: BigInt!) {
    anomalies(
      where: {vault: $vault, service: $service, timestamp_gte: $since}
      orderBy: timestamp
      orderDirection: desc
      first: 10
    ) {
      severity
      timestamp
    }
  }
`

export type RecentAnomaly = {
  severity: number
  timestamp: string
}

export async function getRecentAnomalies(vault: string, service: string): Promise<RecentAnomaly[]> {
  const since = Math.floor(Date.now() / 1000) - ANOMALY_WINDOW_SECONDS
  const data = await client().request<{anomalies: RecentAnomaly[]}>(RECENT_ANOMALIES, {
    vault: vault.toLowerCase(),
    service,
    since: since.toString(),
  })
  return data.anomalies
}
