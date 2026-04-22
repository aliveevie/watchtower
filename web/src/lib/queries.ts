import {gql} from "urql"

export const ACTIVE_SUBS = gql`
  query ActiveSubs {
    vaultSubscriptions(where: {active: true}, orderBy: subscribedAt, orderDirection: desc, first: 50) {
      id
      vault
      owner
      policyId
      subscribedAt
      updatedAt
    }
  }
`

export const RECENT_PROBES = gql`
  query RecentProbes($first: Int = 30) {
    probes(orderBy: timestamp, orderDirection: desc, first: $first) {
      id
      vault
      service
      latencyMs
      httpStatus
      costWei
      schemaValid
      timestamp
      txHash
    }
  }
`

export const RECENT_ANOMALIES = gql`
  query RecentAnomalies($first: Int = 30) {
    anomalies(orderBy: timestamp, orderDirection: desc, first: $first) {
      id
      vault
      service
      severity
      reason
      timestamp
      txHash
    }
  }
`

export const RULE_PROPOSALS = gql`
  query RuleProposals($first: Int = 30) {
    ruleChangeProposals(orderBy: timestamp, orderDirection: desc, first: $first) {
      id
      vault
      targetProvider
      oldBudget
      newBudget
      reason
      timestamp
      txHash
    }
    ruleChangeExecutions(orderBy: timestamp, orderDirection: desc, first: $first) {
      id
      vault
      targetProvider
      userOpHash
      timestamp
      txHash
    }
  }
`

export const VAULT_DETAIL = gql`
  query VaultDetail($vault: Bytes!) {
    vaultSubscription(id: $vault) {
      id
      vault
      owner
      policyId
      subscribedAt
      unsubscribedAt
      active
      updatedAt
    }
    probes(where: {vault: $vault}, orderBy: timestamp, orderDirection: desc, first: 50) {
      id
      service
      latencyMs
      httpStatus
      schemaValid
      timestamp
      txHash
    }
    anomalies(where: {vault: $vault}, orderBy: timestamp, orderDirection: desc, first: 20) {
      id
      service
      severity
      reason
      timestamp
      txHash
    }
    ruleChangeProposals(where: {vault: $vault}, orderBy: timestamp, orderDirection: desc, first: 20) {
      id
      targetProvider
      oldBudget
      newBudget
      reason
      timestamp
      txHash
    }
    ruleChangeExecutions(where: {vault: $vault}, orderBy: timestamp, orderDirection: desc, first: 20) {
      id
      targetProvider
      userOpHash
      timestamp
      txHash
    }
  }
`

export const SERVICE_GRID = gql`
  query ServiceGrid {
    probes(orderBy: timestamp, orderDirection: desc, first: 200) {
      service
      latencyMs
      httpStatus
      schemaValid
      timestamp
    }
    anomalies(orderBy: timestamp, orderDirection: desc, first: 100) {
      service
      severity
      timestamp
    }
  }
`
