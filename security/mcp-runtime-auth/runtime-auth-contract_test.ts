// WORKNELY MCP Runtime Security Contract Tests V1.0.0
// Offline classification tests; no credentials, network or dispatch.
import {classifyRuntimeRoute as classify,getSafeRuntimeAuthContractStatus as status,RUNTIME_AUTH_CONTRACT_VERSION,RUNTIME_BASELINE_COMMIT,RUNTIME_SECURITY_BASELINE,RUNTIME_MODE,RUNTIME_LIMITS,RUNTIME_METHODS,RUNTIME_ROUTE_CLASSES,RUNTIME_REASONS,RUNTIME_TRUST_POLICY} from "./runtime-auth-contract.ts";
import {getToolAuthorizationPolicies,AUTHORIZATION_POLICY} from "../mcp-auth-authorization/tool-authorization.ts";
import {GAP_IDS,getSafeProviderVerificationContractStatus} from "../mcp-provider-verification/provider-verification-contract.ts";
function assert(x:unknown):asserts x {if(!x)throw new Error("Runtime contract assertion failed");}
function eq(a:unknown,b:unknown){assert(Object.is(a,b));}
const flags=["authenticated","signatureVerified","tokenClaimsVerified","authorizationGranted","executionAllowed","protectedExecutionAllowed","publicExecutionAllowed","liveProviderVerified","providerCompatibilityConfirmed","runtimeAuthenticationIntegrated","protectedToolsEnabled","accountAccessEnabled","administrativeAccessEnabled","databaseAccessEnabled","tokenIssuanceEnabled","productionAuthorizationGranted","deploymentAuthorized"] as const;
function safe(r:ReturnType<typeof classify>|ReturnType<typeof status>){for(const k of flags)eq(r[k],false);eq(r.compatibilityGapsResolved,0);eq(r.compatibilityGapCount,8);assert(Object.isFrozen(r));}
function q(method:unknown="ping",tool:unknown=null,notification:unknown=false){return {method,tool,notification};}
function pub(input:unknown){const d=classify(input);safe(d);eq(d.route,"PUBLIC_CANDIDATE");eq(d.reason,"PUBLIC_REVIEW_REQUIRED");eq(d.requiredScope,null);return d;}
function deny(input:unknown,reason="INVALID_REQUEST"){const d=classify(input);safe(d);eq(d.route,"UNKNOWN");eq(d.reason,reason);eq(d.method,null);eq(d.tool,null);eq(d.requiredScope,null);eq(d.notification,null);return d;}
Deno.test("RACT-01 version baseline and mode", () => {
  eq(RUNTIME_AUTH_CONTRACT_VERSION,"1.0.0");eq(RUNTIME_BASELINE_COMMIT,"f78319e46fa7b5be2f4880d069951de01d17cee9");eq(RUNTIME_SECURITY_BASELINE,520);eq(RUNTIME_MODE,"OFFLINE_ONLY");
});

Deno.test("RACT-02 immutable limits", () => {
  assert(Object.isFrozen(RUNTIME_LIMITS));eq(RUNTIME_LIMITS.maxBodyBytes,16384);eq(RUNTIME_LIMITS.maxJsonDepth,16);eq(RUNTIME_LIMITS.maxJsonNodes,1024);eq(RUNTIME_LIMITS.bodyTimeoutMs,5000);eq(RUNTIME_LIMITS.maxToolNameLength,128);
});

Deno.test("RACT-03 closed enumerations", () => {
  for(const x of [RUNTIME_METHODS,RUNTIME_ROUTE_CLASSES,RUNTIME_REASONS]){assert(Object.isFrozen(x));eq(new Set<string>(x).size,x.length);}eq(RUNTIME_METHODS.length,5);eq(RUNTIME_ROUTE_CLASSES.length,3);eq(RUNTIME_REASONS.length,6);
});

Deno.test("RACT-04 trust policy", () => {
  assert(Object.isFrozen(RUNTIME_TRUST_POLICY));for(const k of flags)eq(RUNTIME_TRUST_POLICY[k],false);eq(RUNTIME_TRUST_POLICY.denyByDefault,true);eq(RUNTIME_TRUST_POLICY.exactScopeMatching,true);eq(RUNTIME_TRUST_POLICY.liveProviderEvidenceRequired,true);eq(RUNTIME_TRUST_POLICY.independentReviewRequired,true);for(const k of ["callerSuppliedIdentityAllowed","callerSuppliedKeysAllowed","callerSuppliedApprovalAllowed","callerSuppliedAdapterAllowed","wildcardScopesAllowed","tokenPassthroughAllowed","providerNetworkAllowed"] as const)eq(RUNTIME_TRUST_POLICY[k],false);
});

Deno.test("RACT-05 dependency inventory", () => {
  const p=getToolAuthorizationPolicies();assert(Object.isFrozen(p)&&p.every(Object.isFrozen));eq(p.length,8);eq(new Set(p.map(x=>x.tool)).size,8);eq(p.filter(x=>x.access==="protected").length,7);eq(p.filter(x=>x.access==="public").length,1);eq(AUTHORIZATION_POLICY.denyByDefault,true);eq(AUTHORIZATION_POLICY.productionAuthorizationGranted,false);pub(q());
});

Deno.test("RACT-06 provider gaps remain open", () => {
  assert(Object.isFrozen(GAP_IDS));eq(GAP_IDS.length,8);GAP_IDS.forEach((g,i)=>eq(g,"PROFILE-GAP-0"+(i+1)));const s=getSafeProviderVerificationContractStatus();eq(s.liveProviderVerified,false);eq(s.compatibilityGapsResolved,0);eq(s.deploymentAuthorized,false);
});

Deno.test("RACT-07 public initialize", () => {
  const d=pub(q("initialize",null,false));eq(d.method,"initialize");eq(d.notification,false);eq(d.tool,null);
});

Deno.test("RACT-08 public notifications/initialized", () => {
  const d=pub(q("notifications/initialized",null,true));eq(d.method,"notifications/initialized");eq(d.notification,true);eq(d.tool,null);
});

Deno.test("RACT-09 public ping", () => {
  const d=pub(q("ping",null,false));eq(d.method,"ping");eq(d.notification,false);eq(d.tool,null);
});

Deno.test("RACT-10 public tools/list", () => {
  const d=pub(q("tools/list",null,false));eq(d.method,"tools/list");eq(d.notification,false);eq(d.tool,null);
});

Deno.test("RACT-11 public capabilities", () => {
  const d=pub(q("tools/call","worknely_get_capabilities"));eq(d.tool,"worknely_get_capabilities");eq(d.method,"tools/call");
});

Deno.test("RACT-12 protected ats_analysis", () => {
  const d=classify(q("tools/call","worknely_ats_analysis"));safe(d);eq(d.route,"PROTECTED");eq(d.reason,"PROTECTED_EXECUTION_BLOCKED");eq(d.tool,"worknely_ats_analysis");eq(d.requiredScope,"ats:analyze");eq(d.method,"tools/call");eq(d.notification,false);
});

Deno.test("RACT-13 protected skill_gap", () => {
  const d=classify(q("tools/call","worknely_skill_gap"));safe(d);eq(d.route,"PROTECTED");eq(d.reason,"PROTECTED_EXECUTION_BLOCKED");eq(d.tool,"worknely_skill_gap");eq(d.requiredScope,"skills:analyze");eq(d.method,"tools/call");eq(d.notification,false);
});

Deno.test("RACT-14 protected job_match", () => {
  const d=classify(q("tools/call","worknely_job_match"));safe(d);eq(d.route,"PROTECTED");eq(d.reason,"PROTECTED_EXECUTION_BLOCKED");eq(d.tool,"worknely_job_match");eq(d.requiredScope,"jobs:match");eq(d.method,"tools/call");eq(d.notification,false);
});

Deno.test("RACT-15 protected resume_optimizer", () => {
  const d=classify(q("tools/call","worknely_resume_optimizer"));safe(d);eq(d.route,"PROTECTED");eq(d.reason,"PROTECTED_EXECUTION_BLOCKED");eq(d.tool,"worknely_resume_optimizer");eq(d.requiredScope,"resume:optimize");eq(d.method,"tools/call");eq(d.notification,false);
});

Deno.test("RACT-16 protected interview_prep", () => {
  const d=classify(q("tools/call","worknely_interview_prep"));safe(d);eq(d.route,"PROTECTED");eq(d.reason,"PROTECTED_EXECUTION_BLOCKED");eq(d.tool,"worknely_interview_prep");eq(d.requiredScope,"interview:prepare");eq(d.method,"tools/call");eq(d.notification,false);
});

Deno.test("RACT-17 protected cover_letter", () => {
  const d=classify(q("tools/call","worknely_cover_letter"));safe(d);eq(d.route,"PROTECTED");eq(d.reason,"PROTECTED_EXECUTION_BLOCKED");eq(d.tool,"worknely_cover_letter");eq(d.requiredScope,"coverletter:generate");eq(d.method,"tools/call");eq(d.notification,false);
});

Deno.test("RACT-18 protected career_plan", () => {
  const d=classify(q("tools/call","worknely_career_plan"));safe(d);eq(d.route,"PROTECTED");eq(d.reason,"PROTECTED_EXECUTION_BLOCKED");eq(d.tool,"worknely_career_plan");eq(d.requiredScope,"career:plan");eq(d.method,"tools/call");eq(d.notification,false);
});

Deno.test("RACT-19 unknown methods", () => {
  for(const m of ["","PING"," ping","resources/list","notifications/cancelled","__proto__"])deny(q(m),"UNKNOWN_ROUTE");
});

Deno.test("RACT-20 unknown tools", () => {
  for(const t of ["","unknown","__proto__","constructor","WORKNELY_ATS_ANALYSIS","worknely_ats_analysis ","*","a".repeat(129),null,42])deny(q("tools/call",t),"UNKNOWN_ROUTE");
});

Deno.test("RACT-21 invalid method type", () => {
  for(const m of [null,1,{},[],true])deny(q(m));
});

Deno.test("RACT-22 invalid notification type", () => {
  for(const n of [null,0,"false",{}])deny(q("ping",null,n));
});

Deno.test("RACT-23 notification mismatch", () => {
  deny(q("notifications/initialized"));for(const m of ["initialize","ping","tools/list","tools/call"])deny(q(m,null,true));
});

Deno.test("RACT-24 unexpected tool on protocol route", () => {
  for(const m of ["initialize","ping","tools/list","notifications/initialized"])deny(q(m,"worknely_get_capabilities",m==="notifications/initialized"));
});

Deno.test("RACT-25 reject nonobjects", () => {
  for(const x of [null,undefined,1,"ping",true,()=>q(),[]])deny(x);
});

Deno.test("RACT-26 reject missing fields", () => {
  for(const k of ["method","tool","notification"]) {const x:Record<string,unknown>=q();delete x[k];deny(x);}
});

Deno.test("RACT-27 reject extra fields", () => {
  deny({...q(),extra:true});
});

Deno.test("RACT-28 reject forged identity", () => {
  for(const k of ["identity","subject","authenticated","role","scopes"])deny({...q(),[k]:true});
});

Deno.test("RACT-29 reject forged approval", () => {
  for(const k of flags)deny({...q(),[k]:true});
});

Deno.test("RACT-30 reject external keys and adapter", () => {
  for(const k of ["token","jwks","privateKey","adapter","evidence","clock"])deny({...q(),[k]:{}});
});

Deno.test("RACT-31 reject inherited fields", () => {
  deny(Object.create(q()));
});

Deno.test("RACT-32 reject symbol field", () => {
  deny({...q(),[Symbol("hidden")]:true});
});

Deno.test("RACT-33 reject nonenumerable field", () => {
  const x=q();Object.defineProperty(x,"method",{enumerable:false});deny(x);
});

Deno.test("RACT-34 reject getter without invocation", () => {
  let calls=0;const x=q();Object.defineProperty(x,"method",{get(){calls++;return "ping";}});deny(x);eq(calls,0);
});

Deno.test("RACT-35 sanitize throwing proxy", () => {
  const d=deny(new Proxy(q(),{ownKeys(){throw Error("SYNTHETIC_PRIVATE_MARKER");}}),"ASSESSMENT_FAILED");assert(!JSON.stringify(d).includes("SYNTHETIC_PRIVATE_MARKER"));
});

Deno.test("RACT-36 accept null prototype", () => {
  pub(Object.assign(Object.create(null),q()));
});

Deno.test("RACT-37 accept frozen descriptor", () => {
  pub(Object.freeze(q()));
});

Deno.test("RACT-38 immutable decisions and snapshot", () => {
  const x=q("tools/call","worknely_ats_analysis");const d=classify(x);safe(d);x.tool="worknely_get_capabilities";eq(d.tool,"worknely_ats_analysis");eq(Reflect.set(d,"executionAllowed",true),false);eq(d.executionAllowed,false);
});

Deno.test("RACT-39 safe status", () => {
  const s=status();safe(s);eq(s.version,"1.0.0");eq(s.baselineCommit,RUNTIME_BASELINE_COMMIT);eq(s.historicalSecurityBaseline,520);eq(s.mode,"OFFLINE_ONLY");eq(s.contractImplemented,true);eq(s.routerImplemented,false);eq(s.adapterImplemented,false);eq(s.harnessImplemented,false);
});

Deno.test("RACT-40 decision isolation and provenance", () => {
  const a=pub(q());deny({...q(),approval:true});const b=pub(q());assert(a!==b);eq(b.provenance,"INTERNAL_OFFLINE_CLASSIFIER");eq(b.version,"1.0.0");eq(b.mode,"OFFLINE_ONLY");const d=deny(q("SYNTHETIC_PRIVATE_MARKER"),"UNKNOWN_ROUTE");assert(!JSON.stringify(d).includes("SYNTHETIC_PRIVATE_MARKER"));
});
