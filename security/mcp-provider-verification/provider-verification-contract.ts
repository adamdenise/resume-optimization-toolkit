// WORKNELY MCP — Provider Verification Evidence Contract V1.0.0
// Offline synthetic planning only. No live evidence acceptance.
import { PROVIDER_COMPATIBILITY_GAPS } from "../mcp-provider-profile/provider-token-profile.ts";
import { LIVE_VERIFICATION_REQUIREMENTS } from "../mcp-provider-profile/provider-compatibility.ts";

export const EVIDENCE_CONTRACT_VERSION = "1.0.0" as const;
export const EVIDENCE_BASELINE_COMMIT = "44e5234b71d7288bdbfe2d34f5d13a42f67bfd85" as const;
export const EVIDENCE_SECURITY_BASELINE = 440 as const;
export const EVIDENCE_MODE = "SYNTHETIC_ONLY" as const;
export const GAP_IDS = Object.freeze([
  "PROFILE-GAP-01", "PROFILE-GAP-02", "PROFILE-GAP-03", "PROFILE-GAP-04",
  "PROFILE-GAP-05", "PROFILE-GAP-06", "PROFILE-GAP-07", "PROFILE-GAP-08",
] as const);
export type GapId = typeof GAP_IDS[number];
export const CHECK_IDS = Object.freeze([
  "RESOURCE_BOUND_AUDIENCE_VERIFICATION",
  "ACCESS_TOKEN_TYPE_VERIFICATION",
  "MANDATORY_TOKEN_ID_VERIFICATION",
  "EXPLICIT_TOOL_SCOPE_VERIFICATION",
  "TRUSTED_ES256_P256_KEY_VERIFICATION",
  "REGISTERED_CLIENT_POLICY_VERIFICATION",
  "NON_ANONYMOUS_ROLE_VERIFICATION",
  "TOKEN_EXPIRATION_POLICY_VERIFICATION",
] as const);
export type CheckId = typeof CHECK_IDS[number];

// This contract accepts only an untrusted request for a synthetic check plan.
// It deliberately does not accept results, provenance, keys or approval flags.
export interface SyntheticCheckRequest {
  readonly schemaVersion: typeof EVIDENCE_CONTRACT_VERSION;
  readonly baselineCommit: typeof EVIDENCE_BASELINE_COMMIT;
  readonly mode: typeof EVIDENCE_MODE;
  readonly gapIds: readonly GapId[];
}
export interface PlannedEvidence {
  readonly gapId: GapId;
  readonly checkId: CheckId;
  readonly result: "NOT_EXECUTED";
  readonly provenance: "INTERNAL_SYNTHETIC_PLAN";
  readonly timestamp: null;
  readonly reviewerStatus: "NOT_REVIEWED";
}
export type ContractIssue =
  | "INVALID_REQUEST" | "INVALID_VERSION" | "INVALID_BASELINE"
  | "INVALID_MODE" | "INVALID_GAP_INVENTORY" | "DEPENDENCY_INTEGRITY_FAILED"
  | "ASSESSMENT_FAILED";

const RESTRICTIONS = Object.freeze({
  liveProviderVerified: false,
  providerCompatibilityConfirmed: false,
  compatibilityGapsResolved: 0,
  signatureVerified: false,
  tokenClaimsVerified: false,
  authenticated: false,
  authorizationGranted: false,
  runtimeAuthenticationIntegrated: false,
  protectedToolsEnabled: false,
  accountAccessEnabled: false,
  administrativeAccessEnabled: false,
  tokenIssuanceEnabled: false,
  productionAuthorizationGranted: false,
  deploymentAuthorized: false,
} as const);

export interface EvidenceContractAssessment {
  readonly schemaVersion: typeof EVIDENCE_CONTRACT_VERSION;
  readonly baselineCommit: typeof EVIDENCE_BASELINE_COMMIT;
  readonly mode: typeof EVIDENCE_MODE;
  readonly status: "PLAN_ACCEPTED" | "PLAN_REJECTED";
  readonly issues: readonly ContractIssue[];
  readonly evidence: readonly PlannedEvidence[];
  readonly compatibilityGapCount: 8;
  readonly liveProviderVerified: false;
  readonly providerCompatibilityConfirmed: false;
  readonly compatibilityGapsResolved: 0;
  readonly signatureVerified: false;
  readonly tokenClaimsVerified: false;
  readonly authenticated: false;
  readonly authorizationGranted: false;
  readonly runtimeAuthenticationIntegrated: false;
  readonly protectedToolsEnabled: false;
  readonly accountAccessEnabled: false;
  readonly administrativeAccessEnabled: false;
  readonly tokenIssuanceEnabled: false;
  readonly productionAuthorizationGranted: false;
  readonly deploymentAuthorized: false;
}

const REQUEST_KEYS = Object.freeze(["schemaVersion", "baselineCommit", "mode", "gapIds"] as const);

function snapshotRequest(input: unknown): Record<string, unknown> | null {
  if (typeof input !== "object" || input === null) return null;
  const proto = Object.getPrototypeOf(input);
  if (proto !== Object.prototype && proto !== null) return null;
  const keys = Reflect.ownKeys(input);
  if (keys.length !== REQUEST_KEYS.length ||
      keys.some((key) => typeof key !== "string" ||
        !(REQUEST_KEYS as readonly string[]).includes(key))) return null;
  const snapshot: Record<string, unknown> = Object.create(null);
  for (const key of REQUEST_KEYS) {
    const d = Object.getOwnPropertyDescriptor(input, key);
    if (!d || !d.enumerable || !Object.hasOwn(d, "value")) return null;
    snapshot[key] = d.value;
  }
  return snapshot;
}

function validGapInventory(input: unknown): boolean {
  if (!Array.isArray(input) || Object.getPrototypeOf(input) !== Array.prototype) return false;
  const length = Object.getOwnPropertyDescriptor(input, "length");
  if (!length || length.value !== GAP_IDS.length) return false;
  const keys = Reflect.ownKeys(input);
  if (keys.length !== GAP_IDS.length + 1 ||
      keys.some((key) => key !== "length" &&
        (typeof key !== "string" || !/^[0-7]$/.test(key)))) return false;
  const seen = new Set<string>();
  for (let i = 0; i < GAP_IDS.length; i++) {
    const d = Object.getOwnPropertyDescriptor(input, String(i));
    if (!d || !d.enumerable || !Object.hasOwn(d, "value") ||
        typeof d.value !== "string" ||
        !(GAP_IDS as readonly string[]).includes(d.value) || seen.has(d.value)) return false;
    seen.add(d.value);
  }
  return seen.size === GAP_IDS.length;
}

function dependenciesIntact(): boolean {
  return Object.isFrozen(PROVIDER_COMPATIBILITY_GAPS) &&
    Object.isFrozen(LIVE_VERIFICATION_REQUIREMENTS) &&
    PROVIDER_COMPATIBILITY_GAPS.length === GAP_IDS.length &&
    LIVE_VERIFICATION_REQUIREMENTS.length === GAP_IDS.length &&
    GAP_IDS.every((id, i) => {
      const gap = PROVIDER_COMPATIBILITY_GAPS[i];
      const req = LIVE_VERIFICATION_REQUIREMENTS[i];
      return Object.isFrozen(gap) && Object.isFrozen(req) &&
        gap.id === id && req.id === id && gap.component === req.component &&
        gap.verificationRequired === true && gap.resolved === false &&
        req.requirement === CHECK_IDS[i] && req.evidenceRequired === true &&
        req.verified === false;
    });
}

function result(issues: readonly ContractIssue[]): EvidenceContractAssessment {
  const accepted = issues.length === 0;
  const evidence: readonly PlannedEvidence[] = Object.freeze(accepted
    ? GAP_IDS.map((gapId, i): PlannedEvidence => Object.freeze({
      gapId, checkId: CHECK_IDS[i]!,
      result: "NOT_EXECUTED",
      provenance: "INTERNAL_SYNTHETIC_PLAN",
      timestamp: null,
      reviewerStatus: "NOT_REVIEWED",
    }))
    : []);
  return Object.freeze({
    schemaVersion: EVIDENCE_CONTRACT_VERSION,
    baselineCommit: EVIDENCE_BASELINE_COMMIT,
    mode: EVIDENCE_MODE,
    status: accepted ? "PLAN_ACCEPTED" : "PLAN_REJECTED",
    issues: Object.freeze([...issues]),
    evidence,
    compatibilityGapCount: 8,
    ...RESTRICTIONS,
  });
}

// Never authenticates evidence. Even a valid request produces only a plan.
// Accessors are not invoked; proxy traps may run but cannot grant authority.
export function assessSyntheticEvidenceRequest(input: unknown): EvidenceContractAssessment {
  try {
    if (!dependenciesIntact()) return result(["DEPENDENCY_INTEGRITY_FAILED"]);
    const request = snapshotRequest(input);
    if (!request) return result(["INVALID_REQUEST"]);
    const issues: ContractIssue[] = [];
    if (request.schemaVersion !== EVIDENCE_CONTRACT_VERSION) issues.push("INVALID_VERSION");
    if (request.baselineCommit !== EVIDENCE_BASELINE_COMMIT) issues.push("INVALID_BASELINE");
    if (request.mode !== EVIDENCE_MODE) issues.push("INVALID_MODE");
    if (!validGapInventory(request.gapIds)) issues.push("INVALID_GAP_INVENTORY");
    return result(issues);
  } catch {
    return result(["ASSESSMENT_FAILED"]);
  }
}

export function getSafeProviderVerificationContractStatus() {
  return Object.freeze({
    version: EVIDENCE_CONTRACT_VERSION,
    baselineCommit: EVIDENCE_BASELINE_COMMIT,
    historicalSecurityBaseline: EVIDENCE_SECURITY_BASELINE,
    mode: EVIDENCE_MODE,
    compatibilityGapCount: 8,
    evidenceExecutionImplemented: false,
    liveEvidenceAcceptanceImplemented: false,
    ...RESTRICTIONS,
  });
}
// END — No network, environment, credentials, token issuance or deployment.
