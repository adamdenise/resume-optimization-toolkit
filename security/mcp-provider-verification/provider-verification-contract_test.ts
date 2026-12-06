// WORKNELY MCP — Provider Verification Evidence Contract Tests V1.0.0
// 40 distinct offline tests; no tokens, network, credentials or deployment.
import {
  assessSyntheticEvidenceRequest as assess,
  getSafeProviderVerificationContractStatus as status,
  EVIDENCE_CONTRACT_VERSION, EVIDENCE_BASELINE_COMMIT,
  EVIDENCE_SECURITY_BASELINE, EVIDENCE_MODE, GAP_IDS, CHECK_IDS,
  type ContractIssue,
} from "./provider-verification-contract.ts";
import { PROVIDER_COMPATIBILITY_GAPS } from "../mcp-provider-profile/provider-token-profile.ts";
import { LIVE_VERIFICATION_REQUIREMENTS } from "../mcp-provider-profile/provider-compatibility.ts";

function assert(condition: unknown, message = "Assertion failed"): asserts condition {
  if (!condition) throw new Error(message);
}
function equal(actual: unknown, expected: unknown) {
  assert(Object.is(actual, expected), "Unexpected value");
}
function fixture(): Record<string, unknown> {
  return { schemaVersion: "1.0.0", baselineCommit: "44e5234b71d7288bdbfe2d34f5d13a42f67bfd85",
    mode: "SYNTHETIC_ONLY", gapIds: Array.from({length: 8}, (_, i) => "PROFILE-GAP-0" + (i + 1)) };
}
const denied = [
  "liveProviderVerified", "providerCompatibilityConfirmed", "signatureVerified",
  "tokenClaimsVerified", "authenticated", "authorizationGranted",
  "runtimeAuthenticationIntegrated", "protectedToolsEnabled", "accountAccessEnabled",
  "administrativeAccessEnabled", "tokenIssuanceEnabled", "productionAuthorizationGranted",
  "deploymentAuthorized",
] as const;
function safe(a: ReturnType<typeof assess> | ReturnType<typeof status>) {
  for (const key of denied) equal(a[key], false);
  equal(a.compatibilityGapsResolved, 0);
  equal(a.compatibilityGapCount, 8);
}
function reject(input: unknown, issue: ContractIssue) {
  const a = assess(input);
  equal(a.status, "PLAN_REJECTED");
  assert(a.issues.includes(issue));
  equal(a.evidence.length, 0);
  safe(a);
  return a;
}
function accept(input: unknown = fixture()) {
  const a = assess(input);
  equal(a.status, "PLAN_ACCEPTED");
  equal(a.issues.length, 0);
  equal(a.evidence.length, 8);
  safe(a);
  return a;
}

Deno.test("PVEC-01 pins version baseline and synthetic mode", () => {
  equal(EVIDENCE_CONTRACT_VERSION,"1.0.0"); equal(EVIDENCE_BASELINE_COMMIT,fixture().baselineCommit); equal(EVIDENCE_SECURITY_BASELINE,440); equal(EVIDENCE_MODE,"SYNTHETIC_ONLY");
});

Deno.test("PVEC-02 matches eight frozen dependency requirements", () => {
  equal(GAP_IDS.length,8); equal(CHECK_IDS.length,8); assert(Object.isFrozen(GAP_IDS)&&Object.isFrozen(CHECK_IDS)); GAP_IDS.forEach((id,i)=>{equal(PROVIDER_COMPATIBILITY_GAPS[i].id,id); equal(LIVE_VERIFICATION_REQUIREMENTS[i].id,id); equal(LIVE_VERIFICATION_REQUIREMENTS[i].requirement,CHECK_IDS[i]); equal(PROVIDER_COMPATIBILITY_GAPS[i].resolved,false); equal(LIVE_VERIFICATION_REQUIREMENTS[i].verified,false);});
});

Deno.test("PVEC-03 accepts exact synthetic request", () => {
  accept();
});

Deno.test("PVEC-04 accepts null prototype data record", () => {
  accept(Object.assign(Object.create(null),fixture()));
});

Deno.test("PVEC-05 accepts frozen request and inventory", () => {
  const f=fixture(); Object.freeze(f.gapIds); accept(Object.freeze(f));
});

Deno.test("PVEC-06 canonicalizes reversed inventory", () => {
  const f=fixture(); (f.gapIds as string[]).reverse(); const a=accept(f); a.evidence.forEach((e,i)=>equal(e.gapId,GAP_IDS[i]));
});

Deno.test("PVEC-07 maps every gap to its approved check", () => {
  const a=accept(); a.evidence.forEach((e,i)=>{equal(e.gapId,GAP_IDS[i]);equal(e.checkId,CHECK_IDS[i]);});
});

Deno.test("PVEC-08 never marks planned checks executed or reviewed", () => {
  for(const e of accept().evidence){equal(e.result,"NOT_EXECUTED");equal(e.provenance,"INTERNAL_SYNTHETIC_PLAN");equal(e.timestamp,null);equal(e.reviewerStatus,"NOT_REVIEWED");}
});

Deno.test("PVEC-09 rejects null and primitive inputs", () => {
  for(const x of [null,undefined,0,true,"synthetic",Symbol("x")]) reject(x,"INVALID_REQUEST");
});

Deno.test("PVEC-10 rejects array and function request", () => {
  reject([],"INVALID_REQUEST");reject(()=>fixture(),"INVALID_REQUEST");
});

Deno.test("PVEC-11 rejects class instance", () => {
  class Request { constructor(){Object.assign(this,fixture());} } reject(new Request(),"INVALID_REQUEST");
});

Deno.test("PVEC-12 rejects inherited request fields", () => {
  reject(Object.create(fixture()),"INVALID_REQUEST");
});

Deno.test("PVEC-13 rejects missing required field", () => {
  for(const key of Object.keys(fixture())){const f=fixture();delete f[key];reject(f,"INVALID_REQUEST");}
});

Deno.test("PVEC-14 rejects extra arbitrary field", () => {
  reject({...fixture(),extra:"x"},"INVALID_REQUEST");
});

Deno.test("PVEC-15 rejects forged verification and approval flags", () => {
  for(const key of denied) reject({...fixture(),[key]:true},"INVALID_REQUEST");
});

Deno.test("PVEC-16 rejects caller evidence and provenance", () => {
  for(const key of ["evidence","provenance","result","reviewerStatus","timestamp"]) reject({...fixture(),[key]:"FORGED"},"INVALID_REQUEST");
});

Deno.test("PVEC-17 rejects caller keys and trust anchors", () => {
  for(const key of ["jwks","issuer","publicKey","trustAnchors"]) reject({...fixture(),[key]:{}},"INVALID_REQUEST");
});

Deno.test("PVEC-18 rejects symbol request property", () => {
  reject({...fixture(),[Symbol("hidden")]:true},"INVALID_REQUEST");
});

Deno.test("PVEC-19 rejects nonenumerable request field", () => {
  const f=fixture();Object.defineProperty(f,"mode",{enumerable:false});reject(f,"INVALID_REQUEST");
});

Deno.test("PVEC-20 rejects request getter without invocation", () => {
  let calls=0;const f=fixture();Object.defineProperty(f,"mode",{get(){calls++;return EVIDENCE_MODE;}});reject(f,"INVALID_REQUEST");equal(calls,0);
});

Deno.test("PVEC-21 rejects wrong schema version", () => {
  reject({...fixture(),schemaVersion:"2.0.0"},"INVALID_VERSION");
});

Deno.test("PVEC-22 rejects wrong baseline commit", () => {
  reject({...fixture(),baselineCommit:"0".repeat(40)},"INVALID_BASELINE");
});

Deno.test("PVEC-23 rejects live mode and unknown modes", () => {
  for(const mode of ["LIVE","LIVE_VERIFIED","synthetic_only",null,1]) reject({...fixture(),mode},"INVALID_MODE");
});

Deno.test("PVEC-24 rejects nonarray gap inventory", () => {
  for(const gapIds of [null,{}, "PROFILE-GAP-01",new Set(GAP_IDS)]) reject({...fixture(),gapIds},"INVALID_GAP_INVENTORY");
});

Deno.test("PVEC-25 rejects missing gap", () => {
  reject({...fixture(),gapIds:GAP_IDS.slice(0,7)},"INVALID_GAP_INVENTORY");
});

Deno.test("PVEC-26 rejects oversized gap inventory", () => {
  reject({...fixture(),gapIds:[...GAP_IDS,"PROFILE-GAP-09"]},"INVALID_GAP_INVENTORY");
});

Deno.test("PVEC-27 rejects duplicate gap with correct length", () => {
  reject({...fixture(),gapIds:[...GAP_IDS.slice(0,7),GAP_IDS[0]]},"INVALID_GAP_INVENTORY");
});

Deno.test("PVEC-28 rejects unknown gap with correct length", () => {
  reject({...fixture(),gapIds:[...GAP_IDS.slice(0,7),"PROFILE-GAP-99"]},"INVALID_GAP_INVENTORY");
});

Deno.test("PVEC-29 rejects nonstring gap without coercion", () => {
  let calls=0;const x={toString(){calls++;return GAP_IDS[7];}};reject({...fixture(),gapIds:[...GAP_IDS.slice(0,7),x]},"INVALID_GAP_INVENTORY");equal(calls,0);
});

Deno.test("PVEC-30 rejects sparse inventory", () => {
  const a=[...GAP_IDS];delete a[3];reject({...fixture(),gapIds:a},"INVALID_GAP_INVENTORY");
});

Deno.test("PVEC-31 rejects extra array property", () => {
  const a=Object.assign([...GAP_IDS],{extra:true});reject({...fixture(),gapIds:a},"INVALID_GAP_INVENTORY");
});

Deno.test("PVEC-32 rejects symbol array property", () => {
  const a=Object.assign([...GAP_IDS],{[Symbol("x")]:true});reject({...fixture(),gapIds:a},"INVALID_GAP_INVENTORY");
});

Deno.test("PVEC-33 rejects nonenumerable array element", () => {
  const a=[...GAP_IDS];Object.defineProperty(a,"0",{enumerable:false});reject({...fixture(),gapIds:a},"INVALID_GAP_INVENTORY");
});

Deno.test("PVEC-34 rejects array getter without invocation", () => {
  let calls=0;const a=[...GAP_IDS];Object.defineProperty(a,"0",{get(){calls++;return GAP_IDS[0];}});reject({...fixture(),gapIds:a},"INVALID_GAP_INVENTORY");equal(calls,0);
});

Deno.test("PVEC-35 rejects array subclass", () => {
  class Gaps extends Array<string>{} reject({...fixture(),gapIds:new Gaps(...GAP_IDS)},"INVALID_GAP_INVENTORY");
});

Deno.test("PVEC-36 fails closed on throwing proxy and sanitizes error", () => {
  const marker="SYNTHETIC_PRIVATE_MARKER";const x=new Proxy(fixture(),{ownKeys(){throw new Error(marker);}});const a=reject(x,"ASSESSMENT_FAILED");assert(!JSON.stringify(a).includes(marker));
});

Deno.test("PVEC-37 aggregates independent validation failures", () => {
  const a=reject({schemaVersion:0,baselineCommit:null,mode:"LIVE",gapIds:[]},"INVALID_VERSION");equal(a.issues.length,4);for(const issue of ["INVALID_BASELINE","INVALID_MODE","INVALID_GAP_INVENTORY"] as const)assert(a.issues.includes(issue));
});

Deno.test("PVEC-38 freezes accepted and rejected output deeply", () => {
  for(const a of [accept(),reject(null,"INVALID_REQUEST")]){assert(Object.isFrozen(a)&&Object.isFrozen(a.issues)&&Object.isFrozen(a.evidence));for(const e of a.evidence)assert(Object.isFrozen(e));}
});

Deno.test("PVEC-39 isolates snapshots and never echoes rejected values", () => {
  const f=fixture();const a=accept(f);(f.gapIds as string[])[0]="SYNTHETIC_PRIVATE_MARKER";equal(a.evidence[0].gapId,GAP_IDS[0]);const b=reject(f,"INVALID_GAP_INVENTORY");assert(!JSON.stringify(b).includes("SYNTHETIC_PRIVATE_MARKER"));assert(a!==accept());
});

Deno.test("PVEC-40 safe status denies all execution and live acceptance", () => {
  const s=status();safe(s);equal(s.version,"1.0.0");equal(s.historicalSecurityBaseline,440);equal(s.baselineCommit,EVIDENCE_BASELINE_COMMIT);equal(s.mode,"SYNTHETIC_ONLY");equal(s.evidenceExecutionImplemented,false);equal(s.liveEvidenceAcceptanceImplemented,false);assert(Object.isFrozen(s));
});
