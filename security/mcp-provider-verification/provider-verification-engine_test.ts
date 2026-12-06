// WORKNELY MCP — Provider Verification Engine Tests V1.0.0
// Offline synthetic tests only.
import {runSyntheticProviderVerification as run,getSafeProviderVerificationEngineStatus as status,PROVIDER_VERIFICATION_ENGINE_VERSION} from "./provider-verification-engine.ts";
import {GAP_IDS,CHECK_IDS,EVIDENCE_BASELINE_COMMIT} from "./provider-verification-contract.ts";
function assert(x:unknown): asserts x {if(!x)throw new Error("Security assertion failed");}
function eq(a:unknown,b:unknown){assert(Object.is(a,b));}
function request(){return {schemaVersion:"1.0.0",baselineCommit:EVIDENCE_BASELINE_COMMIT,mode:"SYNTHETIC_ONLY",gapIds:[...GAP_IDS]};}
const flags=["liveProviderVerified","providerCompatibilityConfirmed","signatureVerified","tokenClaimsVerified","authenticated","authorizationGranted","runtimeAuthenticationIntegrated","protectedToolsEnabled","accountAccessEnabled","administrativeAccessEnabled","tokenIssuanceEnabled","productionAuthorizationGranted","deploymentAuthorized"] as const;
type Report=Awaited<ReturnType<typeof run>>;
function safe(r:Report|ReturnType<typeof status>){for(const k of flags)eq(r[k],false);eq(r.compatibilityGapsResolved,0);eq(r.compatibilityGapCount,8);}
async function good(input:unknown=request()){const r=await run(input);safe(r);eq(r.status,"SYNTHETIC_CHECKS_PASSED");eq(r.syntheticChecksPassed,8);eq(r.issues.length,0);eq(r.evidence.length,8);return r;}
async function bad(input:unknown){const r=await run(input);safe(r);eq(r.status,"SYNTHETIC_CHECKS_REJECTED");eq(r.syntheticChecksPassed,0);eq(r.issues[0],"PLAN_REJECTED");eq(r.evidence.length,8);assert(r.evidence.every(e=>e.result==="NOT_EXECUTED"));return r;}
Deno.test("PVEE-01 version and baseline", async () => {
  eq(PROVIDER_VERIFICATION_ENGINE_VERSION,"1.0.0");eq(status().historicalSecurityBaseline,440);eq(status().baselineCommit,EVIDENCE_BASELINE_COMMIT);
});

Deno.test("PVEE-02 safe status restrictions", async () => {
  safe(status());eq(status().liveEvidenceAcceptanceImplemented,false);eq(status().syntheticSelfChecksImplemented,true);assert(Object.isFrozen(status()));
});

Deno.test("PVEE-03 complete synthetic execution", async () => {
  await good();
});

Deno.test("PVEE-04 engine gap audience", async () => {
  const r=await good();eq(r.evidence[0].gapId,GAP_IDS[0]);eq(r.evidence[0].checkId,CHECK_IDS[0]);eq(r.evidence[0].result,"SYNTHETIC_PASS");
});

Deno.test("PVEE-05 engine gap token type", async () => {
  const r=await good();eq(r.evidence[1].gapId,GAP_IDS[1]);eq(r.evidence[1].checkId,CHECK_IDS[1]);eq(r.evidence[1].result,"SYNTHETIC_PASS");
});

Deno.test("PVEE-06 engine gap token id", async () => {
  const r=await good();eq(r.evidence[2].gapId,GAP_IDS[2]);eq(r.evidence[2].checkId,CHECK_IDS[2]);eq(r.evidence[2].result,"SYNTHETIC_PASS");
});

Deno.test("PVEE-07 engine gap scopes", async () => {
  const r=await good();eq(r.evidence[3].gapId,GAP_IDS[3]);eq(r.evidence[3].checkId,CHECK_IDS[3]);eq(r.evidence[3].result,"SYNTHETIC_PASS");
});

Deno.test("PVEE-08 engine gap signing key", async () => {
  const r=await good();eq(r.evidence[4].gapId,GAP_IDS[4]);eq(r.evidence[4].checkId,CHECK_IDS[4]);eq(r.evidence[4].result,"SYNTHETIC_PASS");
});

Deno.test("PVEE-09 engine gap client", async () => {
  const r=await good();eq(r.evidence[5].gapId,GAP_IDS[5]);eq(r.evidence[5].checkId,CHECK_IDS[5]);eq(r.evidence[5].result,"SYNTHETIC_PASS");
});

Deno.test("PVEE-10 engine gap role", async () => {
  const r=await good();eq(r.evidence[6].gapId,GAP_IDS[6]);eq(r.evidence[6].checkId,CHECK_IDS[6]);eq(r.evidence[6].result,"SYNTHETIC_PASS");
});

Deno.test("PVEE-11 engine gap lifetime", async () => {
  const r=await good();eq(r.evidence[7].gapId,GAP_IDS[7]);eq(r.evidence[7].checkId,CHECK_IDS[7]);eq(r.evidence[7].result,"SYNTHETIC_PASS");
});

Deno.test("PVEE-12 canonical reversed inventory", async () => {
  const q=request();q.gapIds.reverse();const r=await good(q);r.evidence.forEach((e,i)=>eq(e.gapId,GAP_IDS[i]));
});

Deno.test("PVEE-13 immutable evidence report", async () => {
  const r=await good();assert(Object.isFrozen(r)&&Object.isFrozen(r.evidence)&&Object.isFrozen(r.issues));assert(r.evidence.every(Object.isFrozen));
});

Deno.test("PVEE-14 synthetic provenance and review status", async () => {
  for(const e of (await good()).evidence){eq(e.provenance,"INTERNAL_SYNTHETIC_ENGINE");eq(e.timestamp,null);eq(e.reviewerStatus,"NOT_REVIEWED");}
});

Deno.test("PVEE-15 no credential fields in report", async () => {
  const s=JSON.stringify(await good());for(const x of ["synthetic-verification-subject","synthetic-verification-key","synthetic-verification-id","11111111-1111-4111-8111-111111111111"])assert(!s.includes(x));
});

Deno.test("PVEE-16 concurrent runs isolated", async () => {
  const [a,b]=await Promise.all([good(),good()]);assert(a!==b&&a.evidence!==b.evidence);
});

Deno.test("PVEE-17 reject null request", async () => {
  await bad(null);
});

Deno.test("PVEE-18 reject live mode", async () => {
  await bad({...request(),mode:"LIVE"});
});

Deno.test("PVEE-19 reject wrong baseline", async () => {
  await bad({...request(),baselineCommit:"0".repeat(40)});
});

Deno.test("PVEE-20 reject wrong version", async () => {
  await bad({...request(),schemaVersion:"2.0.0"});
});

Deno.test("PVEE-21 reject duplicate gaps", async () => {
  await bad({...request(),gapIds:Array(8).fill(GAP_IDS[0])});
});

Deno.test("PVEE-22 reject incomplete gaps", async () => {
  await bad({...request(),gapIds:GAP_IDS.slice(0,7)});
});

Deno.test("PVEE-23 reject external token and keys", async () => {
  for(const k of ["token","jwks","privateKey","publicKey"])await bad({...request(),[k]:"SYNTHETIC_MARKER"});
});

Deno.test("PVEE-24 reject forged approval", async () => {
  for(const k of flags)await bad({...request(),[k]:true});
});

Deno.test("PVEE-25 reject caller adapter clock and evidence", async () => {
  for(const k of ["adapter","clock","evidence","results"])await bad({...request(),[k]:{}});
});

Deno.test("PVEE-26 reject accessor without invocation", async () => {
  let calls=0;const q=request();Object.defineProperty(q,"mode",{get(){calls++;return "SYNTHETIC_ONLY";}});await bad(q);eq(calls,0);
});

Deno.test("PVEE-27 sanitize throwing proxy", async () => {
  const r=await bad(new Proxy(request(),{ownKeys(){throw Error("SYNTHETIC_PRIVATE_MARKER");}}));assert(!JSON.stringify(r).includes("SYNTHETIC_PRIVATE_MARKER"));
});

Deno.test("PVEE-28 reject unknown gap", async () => {
  await bad({...request(),gapIds:[...GAP_IDS.slice(0,7),"PROFILE-GAP-99"]});
});

Deno.test("PVEE-29 reject inherited request", async () => {
  await bad(Object.create(request()));
});

Deno.test("PVEE-30 reject symbol property", async () => {
  await bad({...request(),[Symbol("hidden")]:true});
});

Deno.test("PVEE-31 reject nonenumerable field", async () => {
  const q=request();Object.defineProperty(q,"mode",{enumerable:false});await bad(q);
});

Deno.test("PVEE-32 reject sparse inventory", async () => {
  const q=request();delete q.gapIds[2];await bad(q);
});

Deno.test("PVEE-33 reject oversized inventory", async () => {
  await bad({...request(),gapIds:[...GAP_IDS,"PROFILE-GAP-09"]});
});

Deno.test("PVEE-34 reject inventory getter", async () => {
  let calls=0;const q=request();Object.defineProperty(q.gapIds,"0",{get(){calls++;return GAP_IDS[0];}});await bad(q);eq(calls,0);
});

Deno.test("PVEE-35 accept frozen request", async () => {
  const q=request();Object.freeze(q.gapIds);await good(Object.freeze(q));
});

Deno.test("PVEE-36 accept null prototype request", async () => {
  await good(Object.assign(Object.create(null),request()));
});

Deno.test("PVEE-37 rejected report immutable", async () => {
  const r=await bad({});assert(Object.isFrozen(r)&&Object.isFrozen(r.issues)&&Object.isFrozen(r.evidence)&&r.evidence.every(Object.isFrozen));
});

Deno.test("PVEE-38 rejected report does not echo caller input", async () => {
  const r=await bad({...request(),mode:"SYNTHETIC_PRIVATE_MARKER"});assert(!JSON.stringify(r).includes("SYNTHETIC_PRIVATE_MARKER"));
});

Deno.test("PVEE-39 success report bound to schema and baseline", async () => {
  const r=await good();eq(r.schemaVersion,"1.0.0");eq(r.version,"1.0.0");eq(r.mode,"SYNTHETIC_ONLY");eq(r.baselineCommit,EVIDENCE_BASELINE_COMMIT);
});

Deno.test("PVEE-40 rejection cannot contaminate later execution", async () => {
  await bad({...request(),mode:"LIVE"});await good();
});
