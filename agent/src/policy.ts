import type {Severity} from "./classify.js"
import type {RecentAnomaly} from "./lib/goldsky.js"

/**
 * Hysteresis FSM driven by the classifier's severity. State is derived from
 * the trailing anomaly history so the agent can resume from cold starts.
 *
 * Transitions (monotonic-up; one tick per level):
 *   OK        → WARN       on first WARN (or higher) classification
 *   WARN      → DEGRADED   on first DEGRADED (or higher) classification
 *   DEGRADED  → FROZEN     on first FROZEN classification
 *   any       → OK         after 3 consecutive OK classifications
 *
 * Actions on state entry:
 *   WARN     → halve budget
 *   DEGRADED → clamp to 10%
 *   FROZEN   → remove provider
 *   OK       → restore (double budget, capped at original)
 */
export type State = "OK" | "WARN" | "DEGRADED" | "FROZEN"

export type PolicyAction =
  | {kind: "none"}
  | {kind: "halve"; reason: string}
  | {kind: "clamp"; reason: string}
  | {kind: "remove"; reason: string}
  | {kind: "restore"; reason: string}

const STATES: State[] = ["OK", "WARN", "DEGRADED", "FROZEN"]
const RESTORE_AFTER_OK = 3

function severityToState(s: Severity): State {
  return STATES[s]!
}

function stateIndex(s: State): number {
  return STATES.indexOf(s)
}

/** Walk history oldest→newest; return the state as of the latest entry. */
function currentStateFromHistory(history: RecentAnomaly[]): State {
  if (history.length === 0) return "OK"
  const ordered = [...history].reverse()
  let state: State = "OK"
  let okRun = 0

  for (const a of ordered) {
    const sev = severityToState(a.severity as Severity)
    if (sev === "OK") {
      okRun += 1
      if (okRun >= RESTORE_AFTER_OK) state = "OK"
      continue
    }
    okRun = 0
    // Monotonic up: any bad signal at a higher level than current escalates.
    if (stateIndex(sev) > stateIndex(state)) state = sev
  }
  return state
}

export function step(
  current: Severity,
  history: RecentAnomaly[],
): {from: State; to: State; action: PolicyAction} {
  const from = currentStateFromHistory(history)
  const to = nextState(from, current, history)

  if (from === to) return {from, to, action: {kind: "none"}}

  switch (to) {
    case "WARN":
      return {from, to, action: {kind: "halve", reason: `OK→WARN: first bad signal`}}
    case "DEGRADED":
      return {from, to, action: {kind: "clamp", reason: `${from}→DEGRADED: sustained degradation`}}
    case "FROZEN":
      return {from, to, action: {kind: "remove", reason: `${from}→FROZEN: service unrecoverable`}}
    case "OK":
      return {from, to, action: {kind: "restore", reason: `${from}→OK: service recovered`}}
  }
}

function nextState(from: State, current: Severity, history: RecentAnomaly[]): State {
  if (current === 3) return "FROZEN"
  const extended: RecentAnomaly[] = [
    {severity: current as number, timestamp: "0"} as RecentAnomaly,
    ...history,
  ]
  return currentStateFromHistory(extended)
}
