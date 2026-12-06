// WORKNELY MCP — Provider Verification Engine V1.0.0
// Isolated synthetic self-checks only. No external token or key input.
import { assessSyntheticEvidenceRequest, EVIDENCE_BASELINE_COMMIT, EVIDENCE_MODE,
  GAP_IDS, CHECK_IDS, type GapId, type CheckId } from "./provider-verification-contract.ts";
import { TRUST_ANCHORS, AUTH_ENV, PLANNED_SCOPES, loadAuthConfig } from "../mcp-auth-foundation/auth-config.ts";
import { validateJwt, encodeBase64Url, decodeBase64Url, parseStrictJson } from "../mcp-auth-jwt/jwt-validator.ts";

export const PROVIDER_VERIFICATION_ENGINE_VERSION = "1.0.0" as const;
const NOW = 1800000000;
const CLIENT = "11111111-1111-4111-8111-111111111111";
const FOREIGN = "22222222-2222-4222-8222-222222222222";
const KID = "synthetic-verification-key";
const SESSION = "33333333-3333-4333-8333-333333333333";
const DENIED = Object.freeze({
  liveProviderVerified: false, providerCompatibilityConfirmed: false,
  compatibilityGapsResolved: 0, signatureVerified: false, tokenClaimsVerified: false,
  authenticated: false, authorizationGranted: false, runtimeAuthenticationIntegrated: false,
  protectedToolsEnabled: false, accountAccessEnabled: false, administrativeAccessEnabled: false,
  tokenIssuanceEnabled: false, productionAuthorizationGranted: false, deploymentAuthorized: false,
} as const);
type Outcome = "SYNTHETIC_PASS" | "SYNTHETIC_FAIL" | "NOT_EXECUTED";
type Issue = "PLAN_REJECTED" | "SYNTHETIC_CHECK_FAILED" | "ENGINE_FAILED";
export interface SyntheticCheckEvidence {
  readonly gapId: GapId;
  readonly checkId: CheckId;
  readonly result: Outcome;
  readonly provenance: "INTERNAL_SYNTHETIC_ENGINE";
  readonly timestamp: null;
  readonly reviewerStatus: "NOT_REVIEWED";
}
function report(outcomes: readonly Outcome[], issue: Issue | null) {
  const evidence = Object.freeze(GAP_IDS.map((gapId, i): SyntheticCheckEvidence => Object.freeze({
    gapId, checkId: CHECK_IDS[i]!, result: outcomes[i] ?? "NOT_EXECUTED",
    provenance: "INTERNAL_SYNTHETIC_ENGINE", timestamp: null, reviewerStatus: "NOT_REVIEWED",
  })));
  const passed = evidence.filter(e => e.result === "SYNTHETIC_PASS").length;
  return Object.freeze({
    version: PROVIDER_VERIFICATION_ENGINE_VERSION, schemaVersion: "1.0.0" as const,
    baselineCommit: EVIDENCE_BASELINE_COMMIT, mode: EVIDENCE_MODE,
    status: issue === null && passed === 8 ? "SYNTHETIC_CHECKS_PASSED" as const : "SYNTHETIC_CHECKS_REJECTED" as const,
    issues: Object.freeze(issue === null ? [] : [issue]), evidence,
    syntheticChecksPassed: passed, compatibilityGapCount: 8, ...DENIED,
  });
}
function config() {
  const values: Record<string,string> = {
    [AUTH_ENV.mode]: "configured", [AUTH_ENV.issuer]: TRUST_ANCHORS.issuer,
    [AUTH_ENV.resource]: TRUST_ANCHORS.resource, [AUTH_ENV.audience]: TRUST_ANCHORS.resource,
    [AUTH_ENV.algorithm]: "ES256", [AUTH_ENV.clientIds]: CLIENT,
    [AUTH_ENV.scopes]: PLANNED_SCOPES.join(","), [AUTH_ENV.clockTolerance]: "0",
    [AUTH_ENV.maxTokenBytes]: "8192", [AUTH_ENV.maxTokenLifetime]: "3600",
    [AUTH_ENV.jwksTimeout]: "3000", [AUTH_ENV.jwksCacheTtl]: "300",
  };
  return loadAuthConfig(name => values[name]);
}
function encode(value: unknown): string {
  return encodeBase64Url(new TextEncoder().encode(JSON.stringify(value)));
}
function claims(): Record<string,unknown> {
  return { iss: TRUST_ANCHORS.issuer, aud: TRUST_ANCHORS.resource,
    sub: "synthetic-verification-subject", client_id: CLIENT, jti: "synthetic-verification-id",
    iat: NOW-60, exp: NOW+600, scope: "ats:analyze", role: "authenticated",
    is_anonymous: false, session_id: SESSION };
}
async function fixture() {
  const pair = await crypto.subtle.generateKey({name:"ECDSA",namedCurve:"P-256"},false,["sign","verify"]);
  const pub = await crypto.subtle.exportKey("jwk",pair.publicKey);
  if (pair.privateKey.extractable || Object.hasOwn(pub,"d")) throw new Error("FIXTURE_FAILED");
  const jwks = JSON.stringify({keys:[{...pub,kid:KID,alg:"ES256",use:"sig",key_ops:["verify"]}]});
  const cfg = config();
  if (cfg.mode !== "configured") throw new Error("CONFIG_FAILED");
  async function check(overrides: Record<string,unknown> = {}, header: Record<string,unknown> = {},
    wrongKey = false, requiredScope = "ats:analyze"): Promise<boolean> {
    const payload = {...claims(),...overrides};
    const input = encode({alg:"ES256",typ:"at+jwt",kid:KID,...header})+"."+encode(payload);
    const signingKey = wrongKey
      ? (await crypto.subtle.generateKey({name:"ECDSA",namedCurve:"P-256"},false,["sign","verify"])).privateKey
      : pair.privateKey;
    const signature = await crypto.subtle.sign({name:"ECDSA",hash:"SHA-256"},signingKey,new TextEncoder().encode(input));
    const token = input+"."+encodeBase64Url(new Uint8Array(signature));
    const verified = await validateJwt(token,jwks,cfg,NOW);
    if (!verified.valid) return false;
    // Additional provider-role checks only AFTER verification of the same immutable token.
    const decoded = parseStrictJson(new TextDecoder("utf-8",{fatal:true}).decode(
      decodeBase64Url(token.split(".")[1],12288)),12288);
    if (typeof decoded !== "object" || decoded === null || Array.isArray(decoded)) return false;
    const c = decoded as Record<string,unknown>;
    return c.role === "authenticated" && c.is_anonymous === false &&
      c.session_id === SESSION && verified.identity.subject === "synthetic-verification-subject" &&
      verified.identity.clientId === CLIENT &&
      verified.identity.scopes.some(s => s === requiredScope);
  }
  return check;
}
// Only the existing strict plan request is accepted. No caller-supplied
// claims, JWT, keys, clock, results, adapters or authorization flags.
export async function runSyntheticProviderVerification(request: unknown) {
  const outcomes: Outcome[] = [];
  try {
    const plan = assessSyntheticEvidenceRequest(request);
    if (plan.status !== "PLAN_ACCEPTED") return report([], "PLAN_REJECTED");
    const check = await fixture();
    const positive = await check();
    if (!positive) return report([], "ENGINE_FAILED");
    const suites: readonly (() => Promise<boolean>)[] = [
      async () => !(await check({aud:"authenticated"})) && !(await check({aud:[TRUST_ANCHORS.resource,"foreign"]})),
      async () => !(await check({}, {typ:"JWT"})) && !(await check({}, {typ:undefined})),
      async () => !(await check({jti:undefined})) && !(await check({jti:""})),
      async () => !(await check({scope:"*"})) && !(await check({scope:"unknown:scope"})) &&
        !(await check({scope:"skills:analyze"})) && !(await check({scope:"ats:analyze"}, {}, false,"skills:analyze")),
      async () => !(await check({}, {}, true)) && !(await check({}, {kid:"unknown"})) &&
        !(await check({}, {alg:"HS256"})),
      async () => !(await check({client_id:FOREIGN})) && !(await check({client_id:undefined})),
      async () => !(await check({is_anonymous:true})) && !(await check({role:"service_role"})) &&
        !(await check({session_id:undefined})) && !(await check({sub:"foreign"})) &&
        !(await check({role:undefined,user_metadata:{role:"authenticated"}})),
      async () => !(await check({exp:NOW})) && !(await check({iat:NOW+1})) &&
        !(await check({iat:NOW-60,exp:NOW+3541})) &&
        await check({iat:NOW-60,exp:NOW+3540}),
    ];
    for (const suite of suites) {
      try { outcomes.push(await suite() ? "SYNTHETIC_PASS" : "SYNTHETIC_FAIL"); }
      catch { outcomes.push("SYNTHETIC_FAIL"); }
    }
    return report(outcomes, outcomes.every(x=>x==="SYNTHETIC_PASS") ? null : "SYNTHETIC_CHECK_FAILED");
  } catch {
    return report(outcomes,"ENGINE_FAILED");
  }
}
export function getSafeProviderVerificationEngineStatus() {
  return Object.freeze({version:PROVIDER_VERIFICATION_ENGINE_VERSION, mode:EVIDENCE_MODE,
    baselineCommit:EVIDENCE_BASELINE_COMMIT, historicalSecurityBaseline:440,
    compatibilityGapCount:8, syntheticSelfChecksImplemented:true,
    liveEvidenceAcceptanceImplemented:false, ...DENIED});
}
// No provider calls, environment access, production key material or runtime integration.
// Synthetic success is not live provider evidence; jti does not establish replay protection.
