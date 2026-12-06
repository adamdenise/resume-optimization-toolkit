// WORKNELY MCP Secure Request Router Tests V1.0.0
import {routeRuntimeRequest as route,getSafeRuntimeAuthRouterStatus as status,RUNTIME_AUTH_ROUTER_VERSION,ROUTER_REASONS} from "./runtime-auth-router.ts";
import type {RouterReason} from "./runtime-auth-router.ts";
function assert(x:unknown):asserts x {if(!x)throw Error("Router assertion failed");}
function eq(a:unknown,b:unknown){assert(Object.is(a,b));}
const enc=new TextEncoder();
const flags=["executionAllowed","protectedExecutionAllowed","publicExecutionAllowed","authenticated","authorizationGranted","liveProviderVerified","productionAuthorizationGranted","deploymentAuthorized"] as const;
function check(input:unknown,reason:RouterReason,notification=false){const d=route(input);eq(d.reason,reason);eq(d.responseMode,notification?"NO_JSON_RPC_RESPONSE":"SANITIZED_ERROR");for(const k of flags)eq(d[k],false);eq(d.compatibilityGapsResolved,0);assert(Object.isFrozen(d));if(d.classification){assert(Object.isFrozen(d.classification));for(const k of flags)eq(d.classification[k],false);}return d;}
function raw(s:string,reason:RouterReason,n=false){return check(enc.encode(s),reason,n);}
function req(method:string,params?:unknown,id:unknown=1){return JSON.stringify({jsonrpc:"2.0",method,id,params});}
function call(name:string,args?:unknown){return req("tools/call",{name,arguments:args});}
const ping=req("ping");
Deno.test("RART-01 version and status",()=>{
  eq(RUNTIME_AUTH_ROUTER_VERSION,"1.0.0");assert(Object.isFrozen(ROUTER_REASONS));eq(new Set(ROUTER_REASONS).size,12);const s=status();assert(Object.isFrozen(s));for(const k of flags)eq(s[k],false);eq(s.routerImplemented,true);eq(s.transportImplemented,false);eq(s.credentialHandlingImplemented,false);eq(s.dispatchImplemented,false);
});

Deno.test("RART-02 invalid input types",()=>{
  for(const x of [null,undefined,ping,{},[],new ArrayBuffer(4),new Uint16Array(2)])check(x,"INVALID_INPUT");
});

Deno.test("RART-03 typed array subclass",()=>{
  class Sub extends Uint8Array{};check(new Sub(2),"INVALID_INPUT");
});

Deno.test("RART-04 shared buffer rejected",()=>{
  check(new Uint8Array(new SharedArrayBuffer(8)),"INVALID_INPUT");
});

Deno.test("RART-05 invalid UTF8",()=>{
  for(const x of [[0xc0,0xaf],[0xed,0xa0,0x80],[0xff],[0xe2,0x82]])check(new Uint8Array(x),"INVALID_UTF8");
});

Deno.test("RART-06 BOM rejected",()=>{
  raw("\uFEFF"+ping,"INVALID_JSON");
});

Deno.test("RART-07 body size boundary",()=>{
  raw(ping+" ".repeat(16384-ping.length),"PUBLIC_REVIEW_REQUIRED");raw(ping+" ".repeat(16385-ping.length),"BODY_TOO_LARGE");
});

Deno.test("RART-08 byte size not character count",()=>{
  raw(call("worknely_ats_analysis",{text:"é".repeat(8192)}),"BODY_TOO_LARGE");
});

Deno.test("RART-09 empty and truncated JSON",()=>{
  for(const x of [""," ","{","[","\"abc","{\"a\":"])raw(x,"INVALID_JSON");
});

Deno.test("RART-10 trailing content",()=>{
  for(const x of [ping+"{}",ping+"x",ping+","])raw(x,"INVALID_JSON");
});

Deno.test("RART-11 invalid JSON syntax",()=>{
  for(const x of ['{"a":1,}','[1,]','{"a":01}','{"a":truefalse}','{"a":1.}','{"a":+1}'])raw(x,"INVALID_JSON");
});

Deno.test("RART-12 duplicate root keys",()=>{
  raw('{"jsonrpc":"2.0","method":"ping","method":"tools/call","id":1}',"DUPLICATE_KEY");
});

Deno.test("RART-13 escaped equivalent keys",()=>{
  raw(String.raw`{"jsonrpc":"2.0","method":"ping","\u006dethod":"ping","id":1}`,"DUPLICATE_KEY");
});

Deno.test("RART-14 nested duplicate keys",()=>{
  raw('{"jsonrpc":"2.0","method":"tools/call","id":1,"params":{"name":"worknely_ats_analysis","arguments":{"x":1,"x":2}}}',"DUPLICATE_KEY");
});

Deno.test("RART-15 distinct sibling keys allowed",()=>{
  raw(call("worknely_ats_analysis",{a:{x:1},b:{x:2}}),"PROTECTED_EXECUTION_BLOCKED");
});

Deno.test("RART-16 prototype pollution keys",()=>{
  for(const k of ["__proto__","constructor","prototype"])raw('{"'+k+'":{"polluted":true}}',"INVALID_JSON");eq(Object.hasOwn(Object.prototype,"polluted"),false);
});

Deno.test("RART-17 escaped prototype key",()=>{
  raw('{"\\u005f_proto__":1}',"INVALID_JSON");
});

Deno.test("RART-18 malformed unicode escapes",()=>{
  for(const x of ['{"x":"\\uD800"}','{"x":"\\uDC00"}','{"x":"\\q"}'])raw(x,"INVALID_JSON");
});

Deno.test("RART-19 valid unicode pair",()=>{
  raw(call("worknely_ats_analysis",{text:"😀"}),"PROTECTED_EXECUTION_BLOCKED");
});

Deno.test("RART-20 depth boundary",()=>{
  let x:unknown=0;for(let i=0;i<12;i++)x=[x];raw(call("worknely_ats_analysis",{x}),"PROTECTED_EXECUTION_BLOCKED");raw(call("worknely_ats_analysis",{x:[x]}),"LIMIT_EXCEEDED");
});

Deno.test("RART-21 node boundary",()=>{
  raw(call("worknely_ats_analysis",{x:Array(1015).fill(0)}),"PROTECTED_EXECUTION_BLOCKED");raw(call("worknely_ats_analysis",{x:Array(1016).fill(0)}),"LIMIT_EXCEEDED");
});

Deno.test("RART-22 unsafe numbers",()=>{
  for(const n of ["1e999","9007199254740992","-9007199254740992"])raw('{"x":'+n+'}',"INVALID_JSON");
});

Deno.test("RART-23 batch and scalar rejection",()=>{
  for(const x of ["[]","["+ping+"]","null","true","1",'"ping"'])raw(x,"INVALID_ENVELOPE");
});

Deno.test("RART-24 version and method validation",()=>{
  for(const x of [{jsonrpc:"1.0",method:"ping"},{jsonrpc:"2.0"},{jsonrpc:"2.0",method:1},{jsonrpc:"2.0",method:""}])raw(JSON.stringify(x),"INVALID_ENVELOPE");
});

Deno.test("RART-25 extra envelope fields",()=>{
  raw(JSON.stringify({...JSON.parse(ping),authenticated:true}),"INVALID_ENVELOPE");
});

Deno.test("RART-26 invalid request IDs",()=>{
  for(const id of [null,true,{},[],1.5,"x".repeat(129)])raw(req("ping",undefined,id),"INVALID_ENVELOPE");
});

Deno.test("RART-27 valid request IDs",()=>{
  for(const id of [0,-1,"","x".repeat(128),Number.MAX_SAFE_INTEGER])raw(req("ping",undefined,id),"PUBLIC_REVIEW_REQUIRED");
});

Deno.test("RART-28 public protocol methods",()=>{
  for(const m of ["ping","tools/list"])eq(raw(req(m),"PUBLIC_REVIEW_REQUIRED").classification?.method,m);
});

Deno.test("RART-29 initialize schema",()=>{
  const p={protocolVersion:"2025-11-25",capabilities:{},clientInfo:{name:"synthetic",version:"1"}};raw(req("initialize",p),"PUBLIC_REVIEW_REQUIRED");raw(req("initialize"),"INVALID_ENVELOPE");raw(req("initialize",{...p,clientInfo:{name:"x"}}),"INVALID_ENVELOPE");
});

Deno.test("RART-30 notification semantics",()=>{
  raw('{"jsonrpc":"2.0","method":"notifications/initialized"}',"PUBLIC_REVIEW_REQUIRED",true);raw(req("notifications/initialized"),"INVALID_ENVELOPE");
});

Deno.test("RART-31 unauthorized notifications",()=>{
  for(const m of ["ping","tools/list","unknown"])raw(JSON.stringify({jsonrpc:"2.0",method:m}),m==="unknown"?"UNKNOWN_ROUTE":"INVALID_ENVELOPE",true);raw('{"jsonrpc":"2.0","method":"tools/call","params":{"name":"worknely_ats_analysis"}}',"INVALID_ENVELOPE",true);
});

Deno.test("RART-32 unknown methods",()=>{
  for(const m of ["PING"," ping","resources/list","notifications/cancelled"])raw(req(m),"UNKNOWN_ROUTE");
});

Deno.test("RART-33 invalid params",()=>{
  for(const p of [null,[],1,"x",{cursor:"x"}])raw(req("tools/list",p),"INVALID_ENVELOPE");
});

Deno.test("RART-34 tool schema rejection",()=>{
  for(const p of [undefined,{}, {name:1},{name:""},{name:"x".repeat(129)},{name:"worknely_ats_analysis",arguments:[]},{name:"worknely_ats_analysis",approval:true}])raw(req("tools/call",p),"INVALID_ENVELOPE");
});

Deno.test("RART-35 public capabilities",()=>{
  const d=raw(call("worknely_get_capabilities"),"PUBLIC_REVIEW_REQUIRED");eq(d.classification?.route,"PUBLIC_CANDIDATE");eq(d.classification?.requiredScope,null);
});

Deno.test("RART-36 seven protected tools",()=>{
  for(const [n,s] of [["ats_analysis","ats:analyze"],["skill_gap","skills:analyze"],["job_match","jobs:match"],["resume_optimizer","resume:optimize"],["interview_prep","interview:prepare"],["cover_letter","coverletter:generate"],["career_plan","career:plan"]]){const d=raw(call("worknely_"+n),"PROTECTED_EXECUTION_BLOCKED");eq(d.classification?.route,"PROTECTED");eq(d.classification?.requiredScope,s);}
});

Deno.test("RART-37 unknown tool names",()=>{
  for(const n of ["unknown","*","WORKNELY_ATS_ANALYSIS","worknely_ats_analysis "])raw(call(n),"UNKNOWN_ROUTE");
});

Deno.test("RART-38 sanitized result and forged arguments",()=>{
  const marker="SYNTHETIC_PRIVATE_MARKER";const d=raw(req("tools/call",{name:"worknely_ats_analysis",arguments:{authenticated:true,approval:true,marker}},marker),"PROTECTED_EXECUTION_BLOCKED");assert(!JSON.stringify(d).includes(marker));
});

Deno.test("RART-39 immutable result and input isolation",()=>{
  const bytes=enc.encode(call("worknely_ats_analysis"));const d=check(bytes,"PROTECTED_EXECUTION_BLOCKED");bytes.fill(0);eq(d.classification?.tool,"worknely_ats_analysis");eq(Reflect.set(d,"executionAllowed",true),false);eq(Reflect.set(d.classification!,"authorizationGranted",true),false);
});

Deno.test("RART-40 exception sanitation and recovery",()=>{
  const proxy=new Proxy(new Uint8Array(1),{getPrototypeOf(){throw Error("SYNTHETIC_PRIVATE_MARKER");}});const d=check(proxy,"ROUTER_FAILED");assert(!JSON.stringify(d).includes("SYNTHETIC_PRIVATE_MARKER"));const a=raw(ping,"PUBLIC_REVIEW_REQUIRED");const z=raw(ping,"PUBLIC_REVIEW_REQUIRED");assert(a!==z);
});
