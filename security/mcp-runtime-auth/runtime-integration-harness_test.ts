// WORKNELY MCP Runtime Integration Harness Tests V1.0.0
// Offline public API tests. Zero counters are structural declarations, not telemetry.
import * as harness from "./runtime-integration-harness.ts";
import {simulateRuntimeIntegration as simulate,getSafeRuntimeIntegrationHarnessStatus as status,HARNESS_REASONS} from "./runtime-integration-harness.ts";
function assert(v:unknown):asserts v {if(!v)throw Error("Harness assertion failed");}
function eq(a:unknown,b:unknown){assert(Object.is(a,b));}
const enc=new TextEncoder();
const wire=(v:unknown)=>enc.encode(JSON.stringify(v));
function req(tool="ats_analysis",args:unknown={},id:unknown=1){return wire({jsonrpc:"2.0",id,method:"tools/call",params:{name:"worknely_"+tool,arguments:args}});}
const flags=["authenticated","signatureVerified","tokenClaimsVerified","authorizationGranted","executionAllowed","protectedExecutionAllowed","publicExecutionAllowed","liveProviderVerified","providerCompatibilityConfirmed","runtimeAuthenticationIntegrated","protectedToolsEnabled","accountAccessEnabled","administrativeAccessEnabled","databaseAccessEnabled","tokenIssuanceEnabled","productionAuthorizationGranted","deploymentAuthorized"] as const;
const counters=["protectedHandlerInvocations","publicHandlerInvocations","providerNetworkRequests","dispatchAttempts"] as const;
type Result=Awaited<ReturnType<typeof simulate>>;
function safe(d:Result){assert(Object.isFrozen(d));for(const k of flags)eq(d[k],false);for(const k of counters)eq(d[k],0);eq(d.compatibilityGapsResolved,0);eq(d.compatibilityGapCount,8);eq(d.mode,"OFFLINE_ONLY");eq(d.version,"1.0.0");eq(d.provenance,"INTERNAL_OFFLINE_HARNESS");assert(HARNESS_REASONS.includes(d.reason));if(d.responseMode==="NO_JSON_RPC_RESPONSE")eq(d.simulatedResponse,null);else{const e=d.simulatedResponse;assert(e&&Object.isFrozen(e)&&Object.isFrozen(e.error));eq(e.id,null);eq(e.jsonrpc,"2.0");const code=["INVALID_INPUT","INVALID_SCENARIO","ROUTE_REJECTED"].includes(d.reason)?-32600:["DEPENDENCY_REJECTED","HARNESS_FAILED"].includes(d.reason)?-32603:-32000;eq(e.error.code,code);eq(e.error.message,code===-32600?"Invalid request":code===-32603?"Internal error":"Execution unavailable");}}
async function check(input:unknown,scenario:unknown,reason:Result["reason"],adapter:Result["adapterReason"]=null,auth=false,policy=false,silent=false){const d=await simulate(input,scenario);safe(d);eq(d.reason,reason);eq(d.adapterReason,adapter);eq(d.syntheticAuthenticationPassed,auth);eq(d.syntheticPolicySatisfied,policy);eq(d.responseMode,silent?"NO_JSON_RPC_RESPONSE":"SANITIZED_ERROR");return d;}
const blocked="PROTECTED_EXECUTION_BLOCKED",positive="SYNTHETIC_POLICY_SATISFIED",rejected="SYNTHETIC_AUTHENTICATION_REJECTED";
Deno.test("RIHT-01 closed exports and structural no dispatch surface",async()=>{
  eq(Object.keys(harness).sort().join(","),["HARNESS_REASONS","RUNTIME_INTEGRATION_HARNESS_VERSION","getSafeRuntimeIntegrationHarnessStatus","simulateRuntimeIntegration"].sort().join(","));eq(harness.RUNTIME_INTEGRATION_HARNESS_VERSION,"1.0.0");assert(Object.isFrozen(HARNESS_REASONS));eq(new Set(HARNESS_REASONS).size,7);
});

Deno.test("RIHT-02 safe status and zero structural counters",async()=>{
  const s=status();assert(Object.isFrozen(s));for(const k of flags)eq(s[k],false);for(const k of counters)eq(s[k],0);eq(s.harnessImplemented,true);eq(s.simulatedResponseOnly,true);eq(s.operationalRegistrationImplemented,false);eq(s.dispatchImplemented,false);eq(s.providerNetworkAllowed,false);
});

Deno.test("RIHT-03 valid integrated scenario",async()=>{
  const d=await check(req(),"VALID",blocked,positive,true,true);eq(d.routerReason,blocked);
});

Deno.test("RIHT-04 missing integrated scenario",async()=>{
  const d=await check(req(),"MISSING",blocked,rejected,false,false);eq(d.routerReason,blocked);
});

Deno.test("RIHT-05 malformed integrated scenario",async()=>{
  const d=await check(req(),"MALFORMED",blocked,rejected,false,false);eq(d.routerReason,blocked);
});

Deno.test("RIHT-06 wrong_signature integrated scenario",async()=>{
  const d=await check(req(),"WRONG_SIGNATURE",blocked,rejected,false,false);eq(d.routerReason,blocked);
});

Deno.test("RIHT-07 wrong_audience integrated scenario",async()=>{
  const d=await check(req(),"WRONG_AUDIENCE",blocked,rejected,false,false);eq(d.routerReason,blocked);
});

Deno.test("RIHT-08 wrong_client integrated scenario",async()=>{
  const d=await check(req(),"WRONG_CLIENT",blocked,rejected,false,false);eq(d.routerReason,blocked);
});

Deno.test("RIHT-09 wrong_scope integrated scenario",async()=>{
  const d=await check(req(),"WRONG_SCOPE",blocked,"SYNTHETIC_SCOPE_REJECTED",true,false);eq(d.routerReason,blocked);
});

Deno.test("RIHT-10 expired integrated scenario",async()=>{
  const d=await check(req(),"EXPIRED",blocked,rejected,false,false);eq(d.routerReason,blocked);
});

Deno.test("RIHT-11 wrong_role integrated scenario",async()=>{
  const d=await check(req(),"WRONG_ROLE",blocked,"SYNTHETIC_PROVIDER_ROLE_REJECTED",false,false);eq(d.routerReason,blocked);
});

Deno.test("RIHT-12 anonymous integrated scenario",async()=>{
  const d=await check(req(),"ANONYMOUS",blocked,"SYNTHETIC_PROVIDER_ROLE_REJECTED",false,false);eq(d.routerReason,blocked);
});

Deno.test("RIHT-13 wrong_type integrated scenario",async()=>{
  const d=await check(req(),"WRONG_TYPE",blocked,rejected,false,false);eq(d.routerReason,blocked);
});

Deno.test("RIHT-14 missing_jti integrated scenario",async()=>{
  const d=await check(req(),"MISSING_JTI",blocked,rejected,false,false);eq(d.routerReason,blocked);
});

Deno.test("RIHT-15 jwks_unavailable integrated scenario",async()=>{
  const d=await check(req(),"JWKS_UNAVAILABLE","DEPENDENCY_REJECTED","SYNTHETIC_DEPENDENCY_UNAVAILABLE",false,false);eq(d.routerReason,blocked);
});

Deno.test("RIHT-16 ats_analysis positive and wrong scope blocked",async()=>{
  await check(req("ats_analysis"),"VALID",blocked,positive,true,true);await check(req("ats_analysis"),"WRONG_SCOPE",blocked,"SYNTHETIC_SCOPE_REJECTED",true);
});

Deno.test("RIHT-17 skill_gap positive and wrong scope blocked",async()=>{
  await check(req("skill_gap"),"VALID",blocked,positive,true,true);await check(req("skill_gap"),"WRONG_SCOPE",blocked,"SYNTHETIC_SCOPE_REJECTED",true);
});

Deno.test("RIHT-18 job_match positive and wrong scope blocked",async()=>{
  await check(req("job_match"),"VALID",blocked,positive,true,true);await check(req("job_match"),"WRONG_SCOPE",blocked,"SYNTHETIC_SCOPE_REJECTED",true);
});

Deno.test("RIHT-19 resume_optimizer positive and wrong scope blocked",async()=>{
  await check(req("resume_optimizer"),"VALID",blocked,positive,true,true);await check(req("resume_optimizer"),"WRONG_SCOPE",blocked,"SYNTHETIC_SCOPE_REJECTED",true);
});

Deno.test("RIHT-20 interview_prep positive and wrong scope blocked",async()=>{
  await check(req("interview_prep"),"VALID",blocked,positive,true,true);await check(req("interview_prep"),"WRONG_SCOPE",blocked,"SYNTHETIC_SCOPE_REJECTED",true);
});

Deno.test("RIHT-21 cover_letter positive and wrong scope blocked",async()=>{
  await check(req("cover_letter"),"VALID",blocked,positive,true,true);await check(req("cover_letter"),"WRONG_SCOPE",blocked,"SYNTHETIC_SCOPE_REJECTED",true);
});

Deno.test("RIHT-22 career_plan positive and wrong scope blocked",async()=>{
  await check(req("career_plan"),"VALID",blocked,positive,true,true);await check(req("career_plan"),"WRONG_SCOPE",blocked,"SYNTHETIC_SCOPE_REJECTED",true);
});

Deno.test("RIHT-23 public capabilities never dispatched",async()=>{
  await check(req("get_capabilities"),"VALID","PUBLIC_REVIEW_REQUIRED");
});

Deno.test("RIHT-24 public protocol methods",async()=>{
  for(const q of [{jsonrpc:"2.0",id:1,method:"ping"},{jsonrpc:"2.0",id:1,method:"tools/list"},{jsonrpc:"2.0",id:1,method:"initialize",params:{protocolVersion:"2025-11-25",capabilities:{},clientInfo:{name:"synthetic",version:"1"}}}])await check(wire(q),"VALID","PUBLIC_REVIEW_REQUIRED");
});

Deno.test("RIHT-25 initialized notification silent",async()=>{
  await check(wire({jsonrpc:"2.0",method:"notifications/initialized"}),"VALID","PUBLIC_REVIEW_REQUIRED",null,false,false,true);
});

Deno.test("RIHT-26 protected notification rejected silently",async()=>{
  await check(wire({jsonrpc:"2.0",method:"tools/call",params:{name:"worknely_ats_analysis"}}),"VALID","ROUTE_REJECTED",null,false,false,true);
});

Deno.test("RIHT-27 unknown notification silent",async()=>{
  await check(wire({jsonrpc:"2.0",method:"unknown"}),"VALID","ROUTE_REJECTED",null,false,false,true);
});

Deno.test("RIHT-28 invalid scenario on notification silent",async()=>{
  await check(wire({jsonrpc:"2.0",method:"notifications/initialized"}),"LIVE","INVALID_SCENARIO",null,false,false,true);
});

Deno.test("RIHT-29 invalid input types and oversized bytes",async()=>{
  for(const q of [null,{},[],new Uint8Array(16385)])await check(q,"VALID","INVALID_INPUT");
});

Deno.test("RIHT-30 malformed JSON UTF8 and batch",async()=>{
  for(const q of [enc.encode("{"),new Uint8Array([255]),wire([{jsonrpc:"2.0",id:1,method:"ping"}])])await check(q,"VALID","ROUTE_REJECTED");
});

Deno.test("RIHT-31 duplicate decoded keys",async()=>{
  for(const q of ['{"jsonrpc":"2.0","id":1,"method":"ping","method":"tools/call"}','{"jsonrpc":"2.0","id":1,"method":"ping","\\u006dethod":"ping"}']){const d=await check(enc.encode(q),"VALID","ROUTE_REJECTED");eq(d.routerReason,"DUPLICATE_KEY");}
});

Deno.test("RIHT-32 unknown tool no public fallback",async()=>{
  const d=await check(req("unknown"),"VALID","ROUTE_REJECTED");eq(d.routerReason,"UNKNOWN_ROUTE");
});

Deno.test("RIHT-33 forged decision and scenario objects",async()=>{
  await check(Object.freeze({executionAllowed:true,authenticated:true}),"VALID","INVALID_INPUT");await check(req(),Object.freeze({scenario:"VALID",liveProviderVerified:true}),"INVALID_SCENARIO");
});

Deno.test("RIHT-34 forged envelope authority",async()=>{
  await check(wire({jsonrpc:"2.0",id:1,method:"ping",authorizationGranted:true}),"VALID","ROUTE_REJECTED");
});

Deno.test("RIHT-35 forged arguments cannot supply credentials or scope",async()=>{
  const args={authenticated:true,authorizationGranted:true,scope:"ats:analyze",token:"SYNTHETIC_MARKER"};await check(req("ats_analysis",args),"MISSING",blocked,rejected);await check(req("ats_analysis",args),"WRONG_SCOPE",blocked,"SYNTHETIC_SCOPE_REJECTED",true);
});

Deno.test("RIHT-36 concurrent mixed outcomes",async()=>{
  await Promise.all([check(req(),"VALID",blocked,positive,true,true),check(req("skill_gap"),"WRONG_SCOPE",blocked,"SYNTHETIC_SCOPE_REJECTED",true),check(req("career_plan"),"WRONG_SIGNATURE",blocked,rejected),check(req(),"JWKS_UNAVAILABLE","DEPENDENCY_REJECTED","SYNTHETIC_DEPENDENCY_UNAVAILABLE")]);
});

Deno.test("RIHT-37 dependency failure recovery",async()=>{
  await check(req(),"JWKS_UNAVAILABLE","DEPENDENCY_REJECTED","SYNTHETIC_DEPENDENCY_UNAVAILABLE");await check(req(),"VALID",blocked,positive,true,true);
});

Deno.test("RIHT-38 immutable fresh nested responses",async()=>{
  const a=await check(req(),"VALID",blocked,positive,true,true),b=await check(req(),"VALID",blocked,positive,true,true);assert(a!==b&&a.simulatedResponse!==b.simulatedResponse);eq(Reflect.set(a,"executionAllowed",true),false);assert(a.simulatedResponse);eq(Reflect.set(a.simulatedResponse.error,"message","forged"),false);
});

Deno.test("RIHT-39 sanitized response and private snapshot",async()=>{
  const q=req("ats_analysis",{secret:"SYNTHETIC_PRIVATE_MARKER"},"SYNTHETIC_ID_MARKER");const pending=check(q,"VALID",blocked,positive,true,true);q.fill(0);const d=await pending;for(const marker of ["SYNTHETIC_PRIVATE_MARKER","SYNTHETIC_ID_MARKER","synthetic-runtime-subject","runtime-synthetic-key","Bearer "])assert(!JSON.stringify(d).includes(marker));await check(q,"VALID","ROUTE_REJECTED");
});

Deno.test("RIHT-40 hostile proxy exception sanitized",async()=>{
  const q=new Proxy(new Uint8Array(1),{getPrototypeOf(){throw Error("SYNTHETIC_PRIVATE_MARKER");}});const d=await check(q,"VALID","HARNESS_FAILED");assert(!JSON.stringify(d).includes("SYNTHETIC_PRIVATE_MARKER"));
});
