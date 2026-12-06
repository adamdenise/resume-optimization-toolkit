/**
 * WORKNELY Account Deletion — Stage 04, V1.0.0
 * Pure synthetic state machine. NOT an HTTP handler or operational authority.
 * Contract: 74ca7cdc8a7cd7d3891c73a9478686fff6cdb8a2
 * No real identity, credentials, provider, persistence or destructive effects.
 */
export const VERSION = "1.0.0";
export const STATES = Object.freeze([
  "REQUESTED", "VERIFIED", "ACCESS_BLOCKED", "DATA_PURGE_PENDING",
  "DATA_PURGED", "IDENTITY_PURGE_PENDING", "VERIFYING", "COMPLETED",
  "RETRY_PENDING", "MANUAL_REVIEW", "CANCELLED", "EXPIRED",
] as const);
export type State = typeof STATES[number];
export const EVENTS = Object.freeze([
  "CONFIRM", "CANCEL", "EXPIRE", "BLOCK_ACCESS", "BEGIN_DATA_PURGE",
  "DATA_PURGED", "BEGIN_IDENTITY_PURGE", "IDENTITY_PURGED",
  "VERIFY_COMPLETE", "SAFE_FAILURE", "AMBIGUOUS_FAILURE", "RETRY",
] as const);
type Event = typeof EVENTS[number];
export const TERMINAL_STATES = Object.freeze(["COMPLETED", "CANCELLED", "EXPIRED"] as const);
export const LIMITS = Object.freeze({
  confirmationSeconds: 300, maxRetries: 3, initialRetrySeconds: 5,
  maxCommands: 128, maxSyntheticTime: 31536000,
});
const DENIED = Object.freeze({
  securityLock: true, deletionEnabled: false, dryRunAuthorized: false,
  executionAllowed: false, productionAuthorizationGranted: false,
  deploymentAuthorized: false, liveEvidenceVerified: false,
  accountDeleted: false, operationalInventoryComplete: false,
} as const);
const NEXT: Readonly<Partial<Record<State, readonly [Event, State]>>> = Object.freeze({
  REQUESTED: Object.freeze(["CONFIRM", "VERIFIED"] as const),
  VERIFIED: Object.freeze(["BLOCK_ACCESS", "ACCESS_BLOCKED"] as const),
  ACCESS_BLOCKED: Object.freeze(["BEGIN_DATA_PURGE", "DATA_PURGE_PENDING"] as const),
  DATA_PURGE_PENDING: Object.freeze(["DATA_PURGED", "DATA_PURGED"] as const),
  DATA_PURGED: Object.freeze(["BEGIN_IDENTITY_PURGE", "IDENTITY_PURGE_PENDING"] as const),
  IDENTITY_PURGE_PENDING: Object.freeze(["IDENTITY_PURGED", "VERIFYING"] as const),
  VERIFYING: Object.freeze(["VERIFY_COMPLETE", "COMPLETED"] as const),
});
type Reason = "APPLIED" | "IDEMPOTENT_REPLAY" | "INVALID_INPUT" |
  "INVALID_TRANSITION" | "STALE_REVISION" | "IDEMPOTENCY_CONFLICT" |
  "TERMINAL_STATE" | "EXPIRED" | "RETRY_NOT_DUE" | "CAPACITY_EXCEEDED" |
  "MANUAL_REVIEW_REQUIRED" | "SIMULATION_FAILED";
type Command = Readonly<{event: Event; key: number; at: number; revision: number}>;
type Snapshot = Readonly<{
  state: State; revision: number; at: number; expiresAt: number;
  syntheticBarrier: boolean; irreversibleStarted: boolean;
  retries: number; retryAt: number | null; resumeState: State | null;
  confirmationConsumed: boolean;
}>;
type Report = Readonly<typeof DENIED & {
  version: typeof VERSION; mode: "OFFLINE_ONLY"; provenance: "SYNTHETIC_STATE_MACHINE";
  reason: Reason; snapshot: Snapshot; syntheticOnly: true;
}>;
function integer(v: unknown, min: number, max: number): v is number {
  return typeof v === "number" && Number.isSafeInteger(v) && v >= min && v <= max;
}
// Accept only exact own enumerable data properties; never invoke getters.
function parse(input: unknown): Command | null {
  if (typeof input !== "object" || input === null) return null;
  const proto = Object.getPrototypeOf(input);
  if (proto !== Object.prototype && proto !== null) return null;
  const keys = Reflect.ownKeys(input);
  const expected = ["event", "key", "at", "revision"];
  if (keys.length !== expected.length || keys.some(k => typeof k !== "string" || !expected.includes(k))) return null;
  const data = Object.create(null) as Record<string, unknown>;
  for (const k of expected) {
    const d = Object.getOwnPropertyDescriptor(input, k);
    if (!d || !d.enumerable || !("value" in d)) return null;
    data[k] = d.value;
  }
  if (typeof data.event !== "string" || !EVENTS.includes(data.event as Event) ||
      !integer(data.key, 1, Number.MAX_SAFE_INTEGER) ||
      !integer(data.at, 0, LIMITS.maxSyntheticTime) ||
      !integer(data.revision, 0, LIMITS.maxCommands)) return null;
  return Object.freeze({event: data.event as Event, key: data.key, at: data.at, revision: data.revision});
}
/**
 * Each instance owns one anonymous synthetic operation and its private ledger.
 * Numeric keys/time/revisions are fixture selectors, NOT wire UUIDs, proof or clock.
 * No external snapshot import, owner selector, evidence, approval or adapter.
 * Synchronous CAS models ordering only; durability and distributed locks are future work.
 */
export function createSyntheticDeletionStateMachine() {
  let current: Snapshot = Object.freeze({
    state: "REQUESTED", revision: 0, at: 0, expiresAt: LIMITS.confirmationSeconds,
    syntheticBarrier: false, irreversibleStarted: false, retries: 0,
    retryAt: null, resumeState: null, confirmationConsumed: false,
  });
  const ledger = new Map<number, Command>();
  let busy = false;
  function report(reason: Reason): Report {
    return Object.freeze({...DENIED, version: VERSION, mode: "OFFLINE_ONLY",
      provenance: "SYNTHETIC_STATE_MACHINE", reason, snapshot: current, syntheticOnly: true});
  }
  function apply(input: unknown): Report {
    if (busy) return report("SIMULATION_FAILED");
    busy = true;
    try {
      const c = parse(input);
      if (!c) return report("INVALID_INPUT");
      const prior = ledger.get(c.key);
      if (prior) return report(prior.event === c.event && prior.at === c.at &&
        prior.revision === c.revision ? "IDEMPOTENT_REPLAY" : "IDEMPOTENCY_CONFLICT");
      if (c.revision !== current.revision || c.at < current.at) return report("STALE_REVISION");
      if (TERMINAL_STATES.includes(current.state as typeof TERMINAL_STATES[number])) return report("TERMINAL_STATE");
      if (current.state === "MANUAL_REVIEW") return report("MANUAL_REVIEW_REQUIRED");
      if (ledger.size >= LIMITS.maxCommands) return report("CAPACITY_EXCEEDED");
      const commit = (patch: Partial<Snapshot>, reason: Reason = "APPLIED"): Report => {
        const next = Object.freeze({...current, ...patch, revision: current.revision + 1, at: c.at});
        ledger.set(c.key, c);
        current = next;
        return report(reason);
      };
      // Expiration wins over confirmation/cancellation at the exact boundary.
      if (current.state === "REQUESTED" && c.at >= current.expiresAt) {
        return commit({state: "EXPIRED"}, "EXPIRED");
      }
      if (c.event === "EXPIRE") return report("INVALID_TRANSITION");
      // Conservative cancellation boundary: no cancellation after barrier acquisition.
      if (c.event === "CANCEL") {
        if (current.state !== "REQUESTED" && current.state !== "VERIFIED") return report("INVALID_TRANSITION");
        return commit({state: "CANCELLED"});
      }
      if (current.state === "RETRY_PENDING") {
        if (c.event === "AMBIGUOUS_FAILURE") return commit({state: "MANUAL_REVIEW", retryAt: null, resumeState: null});
        if (c.event !== "RETRY" || current.resumeState === null || current.retryAt === null) return report("INVALID_TRANSITION");
        if (c.at < current.retryAt) return report("RETRY_NOT_DUE");
        return commit({state: current.resumeState, retryAt: null, resumeState: null});
      }
      if (c.event === "SAFE_FAILURE" || c.event === "AMBIGUOUS_FAILURE") {
        if (!current.syntheticBarrier) return report("INVALID_TRANSITION");
        // Never retry a potentially destructive step on a caller's assertion.
        // SAFE_FAILURE models only a synthetic verification read failure.
        if (c.event === "AMBIGUOUS_FAILURE" || current.state !== "VERIFYING" ||
            current.retries >= LIMITS.maxRetries) {
          return commit({state: "MANUAL_REVIEW", retryAt: null, resumeState: null});
        }
        const delay = LIMITS.initialRetrySeconds * 2 ** current.retries;
        if (c.at + delay > LIMITS.maxSyntheticTime) return commit({state: "MANUAL_REVIEW"});
        return commit({state: "RETRY_PENDING", retries: current.retries + 1,
          retryAt: c.at + delay, resumeState: current.state});
      }
      const edge = NEXT[current.state];
      if (!edge || edge[0] !== c.event) return report("INVALID_TRANSITION");
      return commit({
        state: edge[1],
        confirmationConsumed: current.confirmationConsumed || c.event === "CONFIRM",
        syntheticBarrier: current.syntheticBarrier || c.event === "BLOCK_ACCESS",
        irreversibleStarted: current.irreversibleStarted || c.event === "BEGIN_DATA_PURGE",
      });
    } catch {
      return report("SIMULATION_FAILED");
    } finally { busy = false; }
  }
  return Object.freeze({apply, status: () => report("APPLIED")});
}
export function getSafeDeletionStateMachineStatus() {
  return Object.freeze({...DENIED, version: VERSION, mode: "OFFLINE_ONLY",
    syntheticOnly: true, stateCount: STATES.length, gateCount: 22,
    operationalGatesClosed: 0, historicalMcpBaseline: 680,
    durablePersistenceImplemented: false, distributedLockingImplemented: false,
    authenticationImplemented: false, executorImplemented: false,
    providerNetworkAllowed: false, wasDeferred: true});
}
