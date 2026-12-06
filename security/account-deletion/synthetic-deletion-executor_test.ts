// Worknely Stage 05.1 V1.0.0 — synthetic offline tests only.
// Baseline ae3b6e0be1c1e2472f6641b7735eceb98c36195b
import { VERSION, SCENARIOS, createSyntheticDeletionExecutor as create,
  getSafeSyntheticDeletionExecutorStatus as safe } from "./synthetic-deletion-executor.ts";
type Executor=ReturnType<typeof create>;
type Report=ReturnType<Executor["status"]>;
function eq(a:unknown,b:unknown){if(!Object.is(a,b))throw new Error("Assertion failed: "+String(a)+" !== "+String(b));}
function yes(a:unknown){eq(a,true);}
function send(e:Executor,action="ADVANCE",at=e.status().at,key=e.status().revision+1){
  return e.apply({action,at,key,revision:e.status().revision});
}
function deny(r:Report|ReturnType<typeof safe>){
  yes(r.securityLock);yes(r.syntheticOnly);yes(r.wasDeferred);
  for(const k of ["deletionEnabled","dryRunAuthorized","executionAllowed","productionAuthorizationGranted",
    "deploymentAuthorized","liveEvidenceVerified","accountDeleted","operationalInventoryComplete","providerNetworkAllowed"] as const)eq(r[k],false);
  eq(r.operationalGatesClosed,0);eq(r.historicalMcpBaseline,680);
}
function integrity(r:Report){yes(r.syntheticForeignIntegrity);yes(r.syntheticForeignAccessPreserved);yes(r.syntheticRetentionPreserved);deny(r);}
function advance(n:number,scenario="NORMAL"){
  const e=create(scenario);
  for(let i=0;i<n;i++){const r=send(e,i===0?"CONFIRM":"ADVANCE");eq(r.code,"APPLIED");integrity(r);}
  return e;
}
function reject(e:Executor,input:unknown,code:string){
  const before=e.status(),r=e.apply(input);eq(r.code,code);
  for(const k of Object.keys(before) as (keyof Report)[])if(k!=="code")eq(r[k],before[k]);
  integrity(r);
}
const cmd={action:"CONFIRM",key:1,at:0,revision:0};
Deno.test("SDET-01 version and exact scenario registry",()=>{eq(VERSION,"1.0.0");eq(SCENARIOS.join(","),"NORMAL,PARTIAL_DATA,LOST_DATA_RESPONSE,LOST_IDENTITY_RESPONSE,VERIFY_READ_FAILURE,VERIFY_ALWAYS_FAIL,UNKNOWN_OWNERSHIP,UNKNOWN_DEPENDENCY,UNKNOWN_RETENTION");yes(Object.isFrozen(SCENARIOS));});
Deno.test("SDET-02 safe static status",()=>{const s=safe();deny(s);eq(s.scenarioCount,9);eq(s.historicalStateMachineTestsPassed,40);for(const k of ["durablePersistenceImplemented","distributedLockingImplemented","authenticationImplemented","realInventoryVerified","operationalExecutorImplemented"] as const)eq(s[k],false);yes(Object.isFrozen(s));});
Deno.test("SDET-03 initial fixture state",()=>{const r=create().status();eq(r.state,"REQUESTED");eq(r.revision,0);eq(r.syntheticDataAbsent,false);eq(r.syntheticIdentityAbsent,false);eq(r.syntheticBarrier,false);eq(r.syntheticCompleted,false);integrity(r);});
Deno.test("SDET-04 foreign and retained resources across normal path",()=>{const e=create();integrity(e.status());for(let i=0;i<7;i++)integrity(send(e,i===0?"CONFIRM":"ADVANCE"));});
Deno.test("SDET-05 independent fixture instances",()=>{const a=advance(7),b=create();yes(a.status().syntheticCompleted);eq(b.status().syntheticDataAbsent,false);eq(b.status().syntheticIdentityAbsent,false);integrity(b.status());});
Deno.test("SDET-06 caller owner forbidden",()=>{reject(create(),{...cmd,owner:"fixture-b"},"INVALID_INPUT");});
Deno.test("SDET-07 caller resource forbidden",()=>{reject(create(),{...cmd,table:"resumes"},"INVALID_INPUT");});
Deno.test("SDET-08 caller fixture injection forbidden",()=>{reject(create(),{...cmd,fixtures:[]},"INVALID_INPUT");});
Deno.test("SDET-09 unknown ownership blocks before purge",()=>{const e=advance(2,"UNKNOWN_OWNERSHIP"),r=send(e);eq(r.state,"MANUAL_REVIEW");eq(r.syntheticDataAbsent,false);eq(r.syntheticIdentityAbsent,false);yes(r.syntheticBarrier);integrity(r);});
Deno.test("SDET-10 unknown dependency blocks before purge",()=>{const r=send(advance(2,"UNKNOWN_DEPENDENCY"));eq(r.state,"MANUAL_REVIEW");eq(r.syntheticDataAbsent,false);eq(r.syntheticIdentityAbsent,false);integrity(r);});
Deno.test("SDET-11 unknown retention blocks before purge",()=>{const r=send(advance(2,"UNKNOWN_RETENTION"));eq(r.state,"MANUAL_REVIEW");eq(r.syntheticDataAbsent,false);eq(r.syntheticIdentityAbsent,false);integrity(r);});
Deno.test("SDET-12 confirmation required",()=>{reject(create(),{...cmd,action:"ADVANCE"},"CONFIRMATION_REQUIRED");});
Deno.test("SDET-13 confirmation alone does not purge",()=>{const r=advance(1).status();eq(r.state,"VERIFIED");eq(r.syntheticBarrier,false);eq(r.syntheticDataAbsent,false);eq(r.syntheticIdentityAbsent,false);});
Deno.test("SDET-14 access barrier precedes purge",()=>{const r=advance(2).status();eq(r.state,"ACCESS_BLOCKED");yes(r.syntheticBarrier);yes(r.syntheticTargetAccessDenied);eq(r.syntheticDataAbsent,false);integrity(r);});
Deno.test("SDET-15 data purge pending preserves identity",()=>{const r=advance(3).status();eq(r.state,"DATA_PURGE_PENDING");eq(r.syntheticIdentityAbsent,false);eq(r.syntheticDataAbsent,false);yes(r.syntheticBarrier);});
Deno.test("SDET-16 data absence before identity purge",()=>{const r=advance(4).status();eq(r.state,"DATA_PURGED");yes(r.syntheticDataAbsent);eq(r.syntheticIdentityAbsent,false);integrity(r);});
Deno.test("SDET-17 identity pending is not identity absence",()=>{const r=advance(5).status();eq(r.state,"IDENTITY_PURGE_PENDING");yes(r.syntheticDataAbsent);eq(r.syntheticIdentityAbsent,false);});
Deno.test("SDET-18 verification precedes completion",()=>{const r=advance(6).status();eq(r.state,"VERIFYING");yes(r.syntheticIdentityAbsent);yes(r.syntheticDataAbsent);eq(r.syntheticCompleted,false);});
Deno.test("SDET-19 normal synthetic completion",()=>{const r=advance(7).status();eq(r.state,"COMPLETED");yes(r.syntheticCompleted);yes(r.syntheticTargetAccessDenied);integrity(r);});
Deno.test("SDET-20 cancellation before barrier",()=>{for(const n of [0,1]){const r=send(advance(n),"CANCEL");eq(r.state,"CANCELLED");eq(r.syntheticBarrier,false);eq(r.syntheticDataAbsent,false);eq(r.syntheticIdentityAbsent,false);integrity(r);}});
Deno.test("SDET-21 cancellation after barrier denied",()=>{for(let n=2;n<=6;n++){const e=advance(n);reject(e,{action:"CANCEL",key:99,at:0,revision:n},"INVALID_TRANSITION");}});
Deno.test("SDET-22 expiry at exact boundary",()=>{const r=send(create(),"CONFIRM",300);eq(r.state,"EXPIRED");eq(r.syntheticBarrier,false);eq(r.syntheticIdentityAbsent,false);});
Deno.test("SDET-23 advance expires unconfirmed operation",()=>{eq(send(create(),"ADVANCE",300).state,"EXPIRED");});
Deno.test("SDET-24 confirmation just before expiry",()=>{eq(send(create(),"CONFIRM",299).state,"VERIFIED");});
Deno.test("SDET-25 partial purge escalates",()=>{const r=send(advance(3,"PARTIAL_DATA"));eq(r.state,"MANUAL_REVIEW");yes(r.syntheticHalted);eq(r.syntheticReconciliations,1);eq(r.syntheticDataAbsent,false);eq(r.syntheticIdentityAbsent,false);yes(r.syntheticBarrier);integrity(r);});
Deno.test("SDET-26 partial purge cannot retry or cancel",()=>{const e=advance(3,"PARTIAL_DATA");send(e);for(const action of ["ADVANCE","RETRY","CANCEL","CONFIRM"])reject(e,{action,key:99,at:0,revision:4},"MANUAL_REVIEW_REQUIRED");});
Deno.test("SDET-27 lost data response reconciled",()=>{const r=advance(4,"LOST_DATA_RESPONSE").status();eq(r.syntheticReconciliations,1);yes(r.syntheticDataAbsent);eq(r.syntheticIdentityAbsent,false);});
Deno.test("SDET-28 lost data response completes safely",()=>{const r=advance(7,"LOST_DATA_RESPONSE").status();yes(r.syntheticCompleted);eq(r.syntheticReconciliations,1);integrity(r);});
Deno.test("SDET-29 lost identity response reconciled",()=>{const r=advance(6,"LOST_IDENTITY_RESPONSE").status();eq(r.syntheticReconciliations,1);yes(r.syntheticIdentityAbsent);eq(r.syntheticCompleted,false);});
Deno.test("SDET-30 lost identity response completes safely",()=>{const r=advance(7,"LOST_IDENTITY_RESPONSE").status();yes(r.syntheticCompleted);eq(r.syntheticReconciliations,1);integrity(r);});
Deno.test("SDET-31 verification read failure schedules retry",()=>{const r=send(advance(6,"VERIFY_READ_FAILURE"));eq(r.state,"RETRY_PENDING");eq(r.retryAt,5);eq(r.retries,1);eq(r.syntheticCompleted,false);integrity(r);});
Deno.test("SDET-32 early retry denied",()=>{const e=advance(6,"VERIFY_READ_FAILURE");send(e);reject(e,{action:"RETRY",key:8,at:4,revision:7},"RETRY_NOT_DUE");});
Deno.test("SDET-33 retry restores verification only",()=>{const e=advance(6,"VERIFY_READ_FAILURE");send(e);const r=send(e,"RETRY",5);eq(r.state,"VERIFYING");eq(r.syntheticCompleted,false);yes(r.syntheticIdentityAbsent);yes(r.syntheticDataAbsent);});
Deno.test("SDET-34 successful verification after retry",()=>{const e=advance(6,"VERIFY_READ_FAILURE");send(e);send(e,"RETRY",5);yes(send(e).syntheticCompleted);});
Deno.test("SDET-35 repeated verification failure bounded",()=>{const e=advance(6,"VERIFY_ALWAYS_FAIL");let at=0;for(const delay of [5,10,20]){const r=send(e,"ADVANCE",at);eq(r.retryAt,at+delay);at+=delay;eq(send(e,"RETRY",at).state,"VERIFYING");}const r=send(e);eq(r.state,"MANUAL_REVIEW");eq(r.retries,3);eq(r.syntheticCompleted,false);integrity(r);});
Deno.test("SDET-36 retry pending cannot advance",()=>{const e=advance(6,"VERIFY_READ_FAILURE");send(e);reject(e,{action:"ADVANCE",key:8,at:5,revision:7},"INVALID_TRANSITION");});
Deno.test("SDET-37 exact confirmation replay",()=>{const e=create();e.apply(cmd);reject(e,cmd,"IDEMPOTENT_REPLAY");});
Deno.test("SDET-38 conflicting key action",()=>{const e=create();e.apply(cmd);reject(e,{...cmd,action:"CANCEL"},"IDEMPOTENCY_CONFLICT");});
Deno.test("SDET-39 conflicting key time and revision",()=>{const e=create();e.apply(cmd);for(const patch of [{at:1},{revision:1}])reject(e,{...cmd,...patch},"IDEMPOTENCY_CONFLICT");});
Deno.test("SDET-40 destructive command replay no extra mutation",()=>{const e=advance(3,"LOST_DATA_RESPONSE"),c={action:"ADVANCE",key:4,at:0,revision:3};e.apply(c);reject(e,c,"IDEMPOTENT_REPLAY");eq(e.status().syntheticReconciliations,1);});
Deno.test("SDET-41 identity purge replay",()=>{const e=advance(5,"LOST_IDENTITY_RESPONSE"),c={action:"ADVANCE",key:6,at:0,revision:5};e.apply(c);reject(e,c,"IDEMPOTENT_REPLAY");eq(e.status().syntheticReconciliations,1);});
Deno.test("SDET-42 stale revision before destructive effects",()=>{const e=advance(3);reject(e,{action:"ADVANCE",key:99,at:0,revision:2},"STALE_REVISION");});
Deno.test("SDET-43 future revision denied",()=>{reject(create(),{...cmd,revision:1},"STALE_REVISION");});
Deno.test("SDET-44 backwards time denied",()=>{const e=create();send(e,"CONFIRM",10);reject(e,{action:"ADVANCE",key:2,at:9,revision:1},"STALE_REVISION");});
Deno.test("SDET-45 terminal replay returns current outcome",()=>{const e=advance(7);reject(e,cmd,"IDEMPOTENT_REPLAY");yes(e.status().syntheticCompleted);});
Deno.test("SDET-46 terminal states reject new commands",()=>{const a=advance(7),b=create(),c=create();send(b,"CANCEL");send(c,"CONFIRM",300);for(const e of [a,b,c])for(const action of ["CONFIRM","CANCEL","ADVANCE","RETRY"])reject(e,{action,key:99,at:e.status().at,revision:e.status().revision},"TERMINAL_STATE");});
Deno.test("SDET-47 malformed input rejected",()=>{const e=create();for(const v of [null,undefined,0,"CONFIRM",[],{},new Date(),{action:"CONFIRM",key:1,at:0}])reject(e,v,"INVALID_INPUT");});
Deno.test("SDET-48 numeric bounds and unknown action",()=>{const e=create();for(const patch of [{key:0},{key:NaN},{key:Infinity},{key:1.5},{key:Number.MAX_SAFE_INTEGER+1},{at:-1},{at:31536001},{revision:129},{revision:0.5},{action:"EXECUTE"},{action:"confirm"}])reject(e,{...cmd,...patch},"INVALID_INPUT");});
Deno.test("SDET-49 forged authority rejected",()=>{const e=create();for(const k of ["approval","evidence","adapter","token","executionAllowed","snapshot","productionAuthorizationGranted"])reject(e,{...cmd,[k]:true},"INVALID_INPUT");});
Deno.test("SDET-50 getters not invoked",()=>{const e=create();let calls=0;reject(e,{...cmd,get action(){calls++;return "CONFIRM";}},"INVALID_INPUT");eq(calls,0);});
Deno.test("SDET-51 inherited hidden and symbol properties rejected",()=>{const e=create();reject(e,Object.create(cmd),"INVALID_INPUT");reject(e,Object.defineProperty({...cmd},"revision",{enumerable:false}),"INVALID_INPUT");reject(e,{...cmd,[Symbol()]:true},"INVALID_INPUT");});
Deno.test("SDET-52 invalid scenario sanitized",()=>{for(const v of [null,{},[],1,"fixture-b","NORMAL "]){let caught=false;try{create(v);}catch(e){caught=true;eq((e as Error).message,"INVALID_SYNTHETIC_SCENARIO");}yes(caught);}});
Deno.test("SDET-53 throwing proxy halts without leaking error",()=>{const e=advance(2);const r=e.apply(new Proxy({}, {ownKeys(){throw new Error("private-marker");}}));eq(r.code,"SIMULATION_FAILED");yes(r.syntheticHalted);yes(r.syntheticBarrier);eq(JSON.stringify(r).includes("private-marker"),false);integrity(r);});
Deno.test("SDET-54 reentrancy denied",()=>{const e=create();let nested="";const p=new Proxy({...cmd},{ownKeys(t){nested=send(e,"CANCEL").code;return Reflect.ownKeys(t);}});eq(e.apply(p).state,"VERIFIED");eq(nested,"REENTRANCY_DENIED");});
Deno.test("SDET-55 immutable reports and copied commands",()=>{const e=create(),before=e.status(),c={...cmd};const r=e.apply(c);c.action="CANCEL";yes(Object.isFrozen(e));yes(Object.isFrozen(r));eq(Reflect.set(r,"accountDeleted",true),false);eq(before.state,"REQUESTED");reject(e,cmd,"IDEMPOTENT_REPLAY");});
Deno.test("SDET-56 null prototype accepted",()=>{eq(create().apply(Object.assign(Object.create(null),cmd)).state,"VERIFIED");});
Deno.test("SDET-57 reports contain no fixture identifiers or values",()=>{const r=advance(7).status(),s=JSON.stringify(r);for(const marker of ["fixture-a","fixture-b","synthetic:","retained_audit"])eq(s.includes(marker),false);});
Deno.test("SDET-58 fail closed across all scenarios and states",()=>{for(const scenario of SCENARIOS){const e=create(scenario);integrity(e.status());for(let i=0;i<20;i++){const s=e.status();if(["COMPLETED","MANUAL_REVIEW","CANCELLED","EXPIRED"].includes(s.state))break;integrity(send(e,i===0?"CONFIRM":s.state==="RETRY_PENDING"?"RETRY":"ADVANCE",s.retryAt??s.at));}integrity(e.status());}});
Deno.test("SDET-59 malformed input must not halt completed operation",()=>{const e=advance(7);const r=e.apply(new Proxy({}, {ownKeys(){throw new Error("private-marker");}}));deny(r);eq(r.state,"COMPLETED");yes(r.syntheticCompleted);eq(r.syntheticHalted,false);});
Deno.test("SDET-60 unexpected failure after barrier must enter manual review",()=>{const e=advance(3);const r=e.apply(new Proxy({}, {ownKeys(){throw new Error("private-marker");}}));deny(r);yes(r.syntheticBarrier);yes(r.syntheticHalted);eq(r.state,"MANUAL_REVIEW");integrity(r);});
