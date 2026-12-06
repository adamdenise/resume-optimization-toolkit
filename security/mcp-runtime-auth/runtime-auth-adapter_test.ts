// WORKNELY MCP Runtime Authentication Adapter Tests V1.0.0
// Offline public-interface tests; no real credentials or network permissions.
import {evaluateSyntheticRuntimeAuthentication as evaluate,getSafeRuntimeAuthAdapterStatus as status,RUNTIME_AUTH_ADAPTER_VERSION,SYNTHETIC_SCENARIOS,ADAPTER_REASONS} from "./runtime-auth-adapter.ts";
function assert(v:unknown):asserts v {if(!v)throw Error("Runtime adapter assertion failed");}
function eq(a:unknown,b:unknown){assert(Object.is(a,b));}
const enc=new TextEncoder();
const tools=["ats_analysis","skill_gap","job_match","resume_optimizer","interview_prep","cover_letter","career_plan"] as const;
function request(tool="ats_analysis",args:unknown={}){return enc.encode(JSON.stringify({jsonrpc:"2.0",id:1,method:"tools/call",params:{name:"worknely_"+tool,arguments:args}}));}
const flags=["authenticated","signatureVerified","tokenClaimsVerified","authorizationGranted","executionAllowed","protectedExecutionAllowed","publicExecutionAllowed","liveProviderVerified","providerCompatibilityConfirmed","runtimeAuthenticationIntegrated","protectedToolsEnabled","accountAccessEnabled","administrativeAccessEnabled","databaseAccessEnabled","tokenIssuanceEnabled","productionAuthorizationGranted","deploymentAuthorized"] as const;
type Result=Awaited<ReturnType<typeof evaluate>>;
function safe(d:Result){assert(Object.isFrozen(d));for(const k of flags)eq(d[k],false);eq(d.compatibilityGapsResolved,0);eq(d.compatibilityGapCount,8);eq(d.version,"1.0.0");eq(d.mode,"OFFLINE_ONLY");eq(d.provenance,"INTERNAL_SYNTHETIC_ADAPTER");assert(ADAPTER_REASONS.includes(d.reason));}
async function check(input:unknown,scenario:unknown,reason:Result["reason"],auth=false,policy=false){const d=await evaluate(input,scenario);safe(d);eq(d.reason,reason);eq(d.syntheticAuthenticationPassed,auth);eq(d.syntheticPolicySatisfied,policy);return d;}
const positive="SYNTHETIC_POLICY_SATISFIED";
const rejected="SYNTHETIC_AUTHENTICATION_REJECTED";
Deno.test("RAAT-01 version and closed inventory",async()=>{
  eq(RUNTIME_AUTH_ADAPTER_VERSION,"1.0.0");eq(SYNTHETIC_SCENARIOS.join(","),"VALID,MISSING,MALFORMED,WRONG_SIGNATURE,WRONG_AUDIENCE,WRONG_CLIENT,WRONG_SCOPE,EXPIRED,WRONG_ROLE,ANONYMOUS,WRONG_TYPE,MISSING_JTI,JWKS_UNAVAILABLE");assert(Object.isFrozen(SYNTHETIC_SCENARIOS));assert(Object.isFrozen(ADAPTER_REASONS));eq(new Set(ADAPTER_REASONS).size,9);
});

Deno.test("RAAT-02 safe module status",async()=>{
  const s=status();assert(Object.isFrozen(s));for(const k of flags)eq(s[k],false);eq(s.adapterImplemented,true);eq(s.syntheticOnly,true);eq(s.externalCredentialsAccepted,false);eq(s.providerNetworkAllowed,false);eq(s.dispatchImplemented,false);eq(s.compatibilityGapsResolved,0);
});

Deno.test("RAAT-03 valid synthetic scenario",async()=>{
  await check(request(),"VALID",positive,true,true);
});

Deno.test("RAAT-04 missing synthetic scenario",async()=>{
  await check(request(),"MISSING",rejected,false,false);
});

Deno.test("RAAT-05 malformed synthetic scenario",async()=>{
  await check(request(),"MALFORMED",rejected,false,false);
});

Deno.test("RAAT-06 wrong_signature synthetic scenario",async()=>{
  await check(request(),"WRONG_SIGNATURE",rejected,false,false);
});

Deno.test("RAAT-07 wrong_audience synthetic scenario",async()=>{
  await check(request(),"WRONG_AUDIENCE",rejected,false,false);
});

Deno.test("RAAT-08 wrong_client synthetic scenario",async()=>{
  await check(request(),"WRONG_CLIENT",rejected,false,false);
});

Deno.test("RAAT-09 wrong_scope synthetic scenario",async()=>{
  await check(request(),"WRONG_SCOPE","SYNTHETIC_SCOPE_REJECTED",true,false);
});

Deno.test("RAAT-10 expired synthetic scenario",async()=>{
  await check(request(),"EXPIRED",rejected,false,false);
});

Deno.test("RAAT-11 wrong_role synthetic scenario",async()=>{
  await check(request(),"WRONG_ROLE","SYNTHETIC_PROVIDER_ROLE_REJECTED",false,false);
});

Deno.test("RAAT-12 anonymous synthetic scenario",async()=>{
  await check(request(),"ANONYMOUS","SYNTHETIC_PROVIDER_ROLE_REJECTED",false,false);
});

Deno.test("RAAT-13 wrong_type synthetic scenario",async()=>{
  await check(request(),"WRONG_TYPE",rejected,false,false);
});

Deno.test("RAAT-14 missing_jti synthetic scenario",async()=>{
  await check(request(),"MISSING_JTI",rejected,false,false);
});

Deno.test("RAAT-15 jwks_unavailable synthetic scenario",async()=>{
  await check(request(),"JWKS_UNAVAILABLE","SYNTHETIC_DEPENDENCY_UNAVAILABLE",false,false);
});

Deno.test("RAAT-16 ats_analysis exact policy",async()=>{
  await check(request("ats_analysis"),"VALID",positive,true,true);await check(request("ats_analysis"),"WRONG_SCOPE","SYNTHETIC_SCOPE_REJECTED",true);
});

Deno.test("RAAT-17 skill_gap exact policy",async()=>{
  await check(request("skill_gap"),"VALID",positive,true,true);await check(request("skill_gap"),"WRONG_SCOPE","SYNTHETIC_SCOPE_REJECTED",true);
});

Deno.test("RAAT-18 job_match exact policy",async()=>{
  await check(request("job_match"),"VALID",positive,true,true);await check(request("job_match"),"WRONG_SCOPE","SYNTHETIC_SCOPE_REJECTED",true);
});

Deno.test("RAAT-19 resume_optimizer exact policy",async()=>{
  await check(request("resume_optimizer"),"VALID",positive,true,true);await check(request("resume_optimizer"),"WRONG_SCOPE","SYNTHETIC_SCOPE_REJECTED",true);
});

Deno.test("RAAT-20 interview_prep exact policy",async()=>{
  await check(request("interview_prep"),"VALID",positive,true,true);await check(request("interview_prep"),"WRONG_SCOPE","SYNTHETIC_SCOPE_REJECTED",true);
});

Deno.test("RAAT-21 cover_letter exact policy",async()=>{
  await check(request("cover_letter"),"VALID",positive,true,true);await check(request("cover_letter"),"WRONG_SCOPE","SYNTHETIC_SCOPE_REJECTED",true);
});

Deno.test("RAAT-22 career_plan exact policy",async()=>{
  await check(request("career_plan"),"VALID",positive,true,true);await check(request("career_plan"),"WRONG_SCOPE","SYNTHETIC_SCOPE_REJECTED",true);
});

Deno.test("RAAT-23 public capabilities",async()=>{
  await check(request("get_capabilities"),"VALID","PUBLIC_REVIEW_REQUIRED");
});

Deno.test("RAAT-24 public ping",async()=>{
  await check(enc.encode('{"jsonrpc":"2.0","id":1,"method":"ping"}'),"VALID","PUBLIC_REVIEW_REQUIRED");
});

Deno.test("RAAT-25 initialized notification",async()=>{
  await check(enc.encode('{"jsonrpc":"2.0","method":"notifications/initialized"}'),"VALID","PUBLIC_REVIEW_REQUIRED");
});

Deno.test("RAAT-26 unknown tool no fallback",async()=>{
  for(const t of ["unknown","ATS_ANALYSIS","ats_analysis ","*"])await check(request(t),"VALID","ROUTE_REJECTED");
});

Deno.test("RAAT-27 invalid bytes and malformed JSON",async()=>{
  for(const x of [null,{},[],new Uint8Array([255]),enc.encode("{")])await check(x,"VALID","ROUTE_REJECTED");
});

Deno.test("RAAT-28 duplicate method rejected",async()=>{
  await check(enc.encode('{"jsonrpc":"2.0","id":1,"method":"ping","method":"tools/call"}'),"VALID","ROUTE_REJECTED");
});

Deno.test("RAAT-29 closed scenario selector",async()=>{
  for(const x of [null,1,true,"valid","LIVE","VALID ",["VALID"],new String("VALID")])await check(request(),x,"INVALID_SCENARIO");
});

Deno.test("RAAT-30 forged external identity",async()=>{
  await check(request(),Object.freeze({scenario:"VALID",authenticated:true,signatureVerified:true,scope:"ats:analyze"}),"INVALID_SCENARIO");
});

Deno.test("RAAT-31 forged external approval",async()=>{
  await check(Object.freeze({reason:"PROTECTED_EXECUTION_BLOCKED",executionAllowed:true,classification:{tool:"worknely_ats_analysis"}}),"VALID","ROUTE_REJECTED");
});

Deno.test("RAAT-32 forged envelope authority",async()=>{
  await check(enc.encode(JSON.stringify({jsonrpc:"2.0",id:1,method:"ping",authorizationGranted:true})),"VALID","ROUTE_REJECTED");
});

Deno.test("RAAT-33 arguments cannot grant scope",async()=>{
  await check(request("ats_analysis",{authenticated:true,scope:"ats:analyze",authorizationGranted:true}),"WRONG_SCOPE","SYNTHETIC_SCOPE_REJECTED",true);
});

Deno.test("RAAT-34 arguments cannot supply credentials",async()=>{
  await check(request("ats_analysis",{authorization:"Bearer SYNTHETIC_MARKER",token:"SYNTHETIC_MARKER"}),"MISSING",rejected);
});

Deno.test("RAAT-35 concurrent mixed outcomes",async()=>{
  await Promise.all([check(request(),"VALID",positive,true,true),check(request("skill_gap"),"WRONG_SCOPE","SYNTHETIC_SCOPE_REJECTED",true),check(request("career_plan"),"WRONG_SIGNATURE",rejected),check(request(),"JWKS_UNAVAILABLE","SYNTHETIC_DEPENDENCY_UNAVAILABLE")]);
});

Deno.test("RAAT-36 sequential failure isolation",async()=>{
  await check(request(),"VALID",positive,true,true);await check(request(),"MISSING",rejected);await check(request(),"VALID",positive,true,true);
});

Deno.test("RAAT-37 immutable fresh decisions",async()=>{
  const a=await check(request(),"VALID",positive,true,true);const b=await check(request(),"VALID",positive,true,true);assert(a!==b);eq(Reflect.set(a,"executionAllowed",true),false);eq(Reflect.set(a,"syntheticPolicySatisfied",false),false);
});

Deno.test("RAAT-38 sanitized report inventory",async()=>{
  const d=await check(request("ats_analysis",{marker:"SYNTHETIC_PRIVATE_MARKER"}),"VALID",positive,true,true);const s=JSON.stringify(d);for(const x of ["SYNTHETIC_PRIVATE_MARKER","synthetic-runtime-subject","runtime-synthetic-key","11111111-1111-4111-8111-111111111111","privateKey","Bearer ","stackTrace"])assert(!s.includes(x));eq(Object.keys(d).sort().join(","),["version","mode","provenance","reason","syntheticAuthenticationPassed","syntheticPolicySatisfied","compatibilityGapCount","compatibilityGapsResolved",...flags].sort().join(","));
});

Deno.test("RAAT-39 input mutation after classification",async()=>{
  const bytes=request();const pending=check(bytes,"VALID",positive,true,true);bytes.fill(0);await pending;await check(bytes,"VALID","ROUTE_REJECTED");
});

Deno.test("RAAT-40 hostile proxy and recovery",async()=>{
  const x=new Proxy(new Uint8Array(1),{getPrototypeOf(){throw Error("SYNTHETIC_PRIVATE_MARKER");}});const d=await check(x,"VALID","ROUTE_REJECTED");assert(!JSON.stringify(d).includes("SYNTHETIC_PRIVATE_MARKER"));await check(request(),"VALID",positive,true,true);
});
