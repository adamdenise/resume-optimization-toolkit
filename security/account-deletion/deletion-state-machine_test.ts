// Worknely Stage 04.1 V1.0.0 — offline, no external dependencies.
// Source baseline: 7e0ea8459948e1e544cf1647a44b10f75e45e17c
import { VERSION, STATES, EVENTS, TERMINAL_STATES, LIMITS,
  createSyntheticDeletionStateMachine as create,
  getSafeDeletionStateMachineStatus as status } from "./deletion-state-machine.ts";
type Machine = ReturnType<typeof create>;
function eq(a: unknown,b: unknown) {
  if (!Object.is(a,b)) throw new Error("Assertion failed: "+String(a)+" !== "+String(b));
}
function yes(a: unknown) { eq(a,true); }
function send(m: Machine,event:string,at=m.status().snapshot.at,key=m.status().snapshot.revision+1) {
  return m.apply({event,at,key,revision:m.status().snapshot.revision});
}
const path = ["CONFIRM","BLOCK_ACCESS","BEGIN_DATA_PURGE","DATA_PURGED",
  "BEGIN_IDENTITY_PURGE","IDENTITY_PURGED","VERIFY_COMPLETE"];
const targets = ["VERIFIED","ACCESS_BLOCKED","DATA_PURGE_PENDING","DATA_PURGED",
  "IDENTITY_PURGE_PENDING","VERIFYING","COMPLETED"];
function advance(n:number) {
  const m=create();
  for(let i=0;i<n;i++) { const r=send(m,path[i]); eq(r.reason,"APPLIED"); eq(r.snapshot.state,targets[i]); }
  return m;
}
function denied(r: ReturnType<Machine["status"]> | ReturnType<typeof status>) {
  yes(r.securityLock);
  for(const k of ["deletionEnabled","dryRunAuthorized","executionAllowed","productionAuthorizationGranted",
    "deploymentAuthorized","liveEvidenceVerified","accountDeleted","operationalInventoryComplete"] as const) eq(r[k],false);
}
function reject(m:Machine,input:unknown,reason:string) {
  const before=m.status().snapshot;
  const r=m.apply(input); eq(r.reason,reason); eq(r.snapshot,before); denied(r);
}
Deno.test("DSMT-01 version and exact state registry",()=>{
  eq(VERSION,"1.0.0"); eq(STATES.join(","),"REQUESTED,VERIFIED,ACCESS_BLOCKED,DATA_PURGE_PENDING,DATA_PURGED,IDENTITY_PURGE_PENDING,VERIFYING,COMPLETED,RETRY_PENDING,MANUAL_REVIEW,CANCELLED,EXPIRED");
  eq(new Set(STATES).size,12); yes(Object.isFrozen(STATES));
});
Deno.test("DSMT-02 exact events and terminal registry",()=>{
  eq(EVENTS.join(","),"CONFIRM,CANCEL,EXPIRE,BLOCK_ACCESS,BEGIN_DATA_PURGE,DATA_PURGED,BEGIN_IDENTITY_PURGE,IDENTITY_PURGED,VERIFY_COMPLETE,SAFE_FAILURE,AMBIGUOUS_FAILURE,RETRY");
  eq(TERMINAL_STATES.join(","),"COMPLETED,CANCELLED,EXPIRED"); yes(Object.isFrozen(EVENTS)); yes(Object.isFrozen(TERMINAL_STATES));
});
Deno.test("DSMT-03 safe status and limits",()=>{
  const s=status(); denied(s); eq(s.stateCount,12); eq(s.gateCount,22); eq(s.operationalGatesClosed,0); eq(s.historicalMcpBaseline,680);
  eq(s.mode,"OFFLINE_ONLY"); yes(s.wasDeferred); yes(s.syntheticOnly); yes(Object.isFrozen(s));
  for(const k of ["durablePersistenceImplemented","distributedLockingImplemented","authenticationImplemented","executorImplemented","providerNetworkAllowed"] as const) eq(s[k],false);
  eq(LIMITS.confirmationSeconds,300); eq(LIMITS.maxRetries,3); eq(LIMITS.initialRetrySeconds,5); eq(LIMITS.maxCommands,128); eq(LIMITS.maxSyntheticTime,31536000); yes(Object.isFrozen(LIMITS));
});
Deno.test("DSMT-04 initial snapshot",()=>{
  const s=create().status().snapshot; eq(s.state,"REQUESTED"); eq(s.revision,0); eq(s.at,0); eq(s.expiresAt,300); eq(s.syntheticBarrier,false); eq(s.irreversibleStarted,false); eq(s.confirmationConsumed,false); eq(s.retries,0); eq(s.retryAt,null); eq(s.resumeState,null);
});
Deno.test("DSMT-05 full ordered path",()=>{
  const m=create(); for(let i=0;i<path.length;i++){const r=send(m,path[i],i+1); eq(r.reason,"APPLIED"); eq(r.snapshot.state,targets[i]); eq(r.snapshot.revision,i+1); eq(r.snapshot.at,i+1); denied(r);}
});
Deno.test("DSMT-06 confirmation consumed once",()=>{const m=advance(1); yes(m.status().snapshot.confirmationConsumed); eq(send(m,"CONFIRM").reason,"INVALID_TRANSITION");});
Deno.test("DSMT-07 barrier and irreversible flags monotonic",()=>{const m=advance(1); eq(m.status().snapshot.syntheticBarrier,false); yes(send(m,"BLOCK_ACCESS").snapshot.syntheticBarrier); eq(m.status().snapshot.irreversibleStarted,false); yes(send(m,"BEGIN_DATA_PURGE").snapshot.irreversibleStarted); for(const e of path.slice(3)){const s=send(m,e).snapshot; yes(s.syntheticBarrier); yes(s.irreversibleStarted);}});
Deno.test("DSMT-08 skip and reverse transitions denied",()=>{for(let i=0;i<7;i++){const m=advance(i); for(const e of path.filter(e=>e!==path[i])) reject(m,{event:e,key:100,at:0,revision:i},"INVALID_TRANSITION");}});
Deno.test("DSMT-09 completed terminal",()=>{const m=advance(7); for(const e of EVENTS) reject(m,{event:e,key:100,at:0,revision:7},"TERMINAL_STATE");});
Deno.test("DSMT-10 cancel requested",()=>{const m=create(); const r=send(m,"CANCEL",299); eq(r.snapshot.state,"CANCELLED"); eq(r.snapshot.confirmationConsumed,false);});
Deno.test("DSMT-11 cancel verified",()=>{const m=advance(1); eq(send(m,"CANCEL").snapshot.state,"CANCELLED");});
Deno.test("DSMT-12 cancel after barrier denied",()=>{for(let i=2;i<=6;i++){const m=advance(i); reject(m,{event:"CANCEL",key:100,at:0,revision:i},"INVALID_TRANSITION");}});
Deno.test("DSMT-13 cancelled terminal",()=>{const m=create(); send(m,"CANCEL"); for(const e of EVENTS) reject(m,{event:e,key:100,at:0,revision:1},"TERMINAL_STATE");});
Deno.test("DSMT-14 confirm just before expiry",()=>{eq(send(create(),"CONFIRM",299).snapshot.state,"VERIFIED");});
Deno.test("DSMT-15 confirm at expiry",()=>{const r=send(create(),"CONFIRM",300); eq(r.reason,"EXPIRED"); eq(r.snapshot.state,"EXPIRED"); eq(r.snapshot.confirmationConsumed,false);});
Deno.test("DSMT-16 explicit expiry and early rejection",()=>{const m=create(); reject(m,{event:"EXPIRE",key:1,at:299,revision:0},"INVALID_TRANSITION"); eq(send(m,"EXPIRE",301).snapshot.state,"EXPIRED");});
Deno.test("DSMT-17 expiry dominates cancellation",()=>{eq(send(create(),"CANCEL",300).snapshot.state,"EXPIRED");});
Deno.test("DSMT-18 expired terminal",()=>{const m=create(); send(m,"EXPIRE",300); for(const e of EVENTS) reject(m,{event:e,key:100,at:300,revision:1},"TERMINAL_STATE");});
Deno.test("DSMT-19 exact idempotent replay",()=>{const m=create(), c={event:"CONFIRM",key:1,at:1,revision:0}; eq(m.apply(c).reason,"APPLIED"); reject(m,c,"IDEMPOTENT_REPLAY");});
Deno.test("DSMT-20 conflicting key payload",()=>{const m=advance(1); for(const c of [{event:"CANCEL",key:1,at:0,revision:0},{event:"CONFIRM",key:1,at:1,revision:0},{event:"CONFIRM",key:1,at:0,revision:1}]) reject(m,c,"IDEMPOTENCY_CONFLICT");});
Deno.test("DSMT-21 replay after completion returns current state",()=>{const m=advance(7); reject(m,{event:"CONFIRM",key:1,at:0,revision:0},"IDEMPOTENT_REPLAY"); eq(m.status().snapshot.state,"COMPLETED");});
Deno.test("DSMT-22 stale and future revisions",()=>{const m=advance(1); for(const revision of [0,2]) reject(m,{event:"BLOCK_ACCESS",key:2,at:0,revision},"STALE_REVISION");});
Deno.test("DSMT-23 backwards time",()=>{const m=create(); send(m,"CONFIRM",10); reject(m,{event:"BLOCK_ACCESS",key:2,at:9,revision:1},"STALE_REVISION");});
Deno.test("DSMT-24 competing commands same revision",()=>{const m=create(); eq(m.apply({event:"CONFIRM",key:1,at:0,revision:0}).reason,"APPLIED"); reject(m,{event:"CANCEL",key:2,at:0,revision:0},"STALE_REVISION");});
Deno.test("DSMT-25 safe verification retry",()=>{const m=advance(6); const s=send(m,"SAFE_FAILURE",10).snapshot; eq(s.state,"RETRY_PENDING"); eq(s.retryAt,15); eq(s.resumeState,"VERIFYING"); eq(s.retries,1); yes(s.syntheticBarrier); yes(s.irreversibleStarted);});
Deno.test("DSMT-26 retry deadline",()=>{const m=advance(6); send(m,"SAFE_FAILURE",10); reject(m,{event:"RETRY",key:8,at:14,revision:7},"RETRY_NOT_DUE"); const s=send(m,"RETRY",15).snapshot; eq(s.state,"VERIFYING"); eq(s.retryAt,null); eq(s.resumeState,null); eq(s.retries,1);});
Deno.test("DSMT-27 bounded exponential retry and escalation",()=>{const m=advance(6); let at=0; for(const delay of [5,10,20]){const s=send(m,"SAFE_FAILURE",at).snapshot; eq(s.retryAt,at+delay); at+=delay; eq(send(m,"RETRY",at).snapshot.state,"VERIFYING");} const s=send(m,"SAFE_FAILURE",at).snapshot; eq(s.state,"MANUAL_REVIEW"); eq(s.retries,3); yes(s.syntheticBarrier);});
Deno.test("DSMT-28 destructive failure never retried",()=>{for(let i=2;i<=5;i++){const m=advance(i); const s=send(m,"SAFE_FAILURE").snapshot; eq(s.state,"MANUAL_REVIEW"); eq(s.retryAt,null); yes(s.syntheticBarrier);}});
Deno.test("DSMT-29 ambiguous failure and manual review lock",()=>{for(let i=2;i<=6;i++){const m=advance(i); eq(send(m,"AMBIGUOUS_FAILURE").snapshot.state,"MANUAL_REVIEW"); for(const e of EVENTS) reject(m,{event:e,key:100,at:0,revision:i+1},"MANUAL_REVIEW_REQUIRED");}});
Deno.test("DSMT-30 retry pending cannot skip or cancel",()=>{const m=advance(6); send(m,"SAFE_FAILURE"); for(const e of EVENTS.filter(e=>e!=="RETRY"&&e!=="AMBIGUOUS_FAILURE")) reject(m,{event:e,key:100,at:5,revision:7},"INVALID_TRANSITION"); eq(send(m,"AMBIGUOUS_FAILURE",5).snapshot.state,"MANUAL_REVIEW");});
Deno.test("DSMT-31 retry time overflow escalates",()=>{const m=advance(6); const s=send(m,"SAFE_FAILURE",LIMITS.maxSyntheticTime).snapshot; eq(s.state,"MANUAL_REVIEW"); eq(s.retryAt,null);});
Deno.test("DSMT-32 malformed input and exact keys",()=>{const m=create(); for(const v of [null,undefined,0,"CONFIRM",[],{},new Date(0),{event:"CONFIRM",key:1,at:0},{event:"CONFIRM",key:1,at:0,revision:0,owner:"synthetic"},{event:"CONFIRM",key:1,at:0,revision:0,[Symbol()]:true}]) reject(m,v,"INVALID_INPUT");});
Deno.test("DSMT-33 numeric and event boundaries",()=>{const m=create(); const base={event:"CONFIRM",key:1,at:0,revision:0}; for(const patch of [{key:0},{key:-1},{key:1.5},{key:NaN},{key:Infinity},{key:Number.MAX_SAFE_INTEGER+1},{key:"1"},{at:-1},{at:1.5},{at:LIMITS.maxSyntheticTime+1},{revision:-1},{revision:129},{revision:0.5},{event:"confirm"},{event:"EXECUTE"},{event:new String("CONFIRM")}]) reject(m,{...base,...patch},"INVALID_INPUT");});
Deno.test("DSMT-34 getters and inherited properties rejected",()=>{const m=create(); let calls=0; const c={get event(){calls++;return "CONFIRM";},key:1,at:0,revision:0}; reject(m,c,"INVALID_INPUT"); eq(calls,0); reject(m,Object.create({event:"CONFIRM",key:1,at:0,revision:0}),"INVALID_INPUT"); const hidden=Object.defineProperty({event:"CONFIRM",key:1,at:0},"revision",{value:0}); reject(m,hidden,"INVALID_INPUT");});
Deno.test("DSMT-35 forged authority and snapshots rejected",()=>{const m=create(); const c={event:"CONFIRM",key:1,at:0,revision:0}; for(const k of ["owner","session","approval","executionAllowed","evidence","snapshot","adapter","productionAuthorizationGranted","confirmationToken"]) reject(m,{...c,[k]:true},"INVALID_INPUT"); reject(m,m.status().snapshot,"INVALID_INPUT");});
Deno.test("DSMT-36 throwing proxy sanitized and recovery",()=>{const m=create(); const p=new Proxy({}, {ownKeys(){throw new Error("synthetic-private-marker");}}); reject(m,p,"SIMULATION_FAILED"); eq(JSON.stringify(m.status()).includes("synthetic-private-marker"),false); eq(send(m,"CONFIRM").reason,"APPLIED");});
Deno.test("DSMT-37 reentrancy denied",()=>{const m=create(); let nested=""; const p=new Proxy({event:"CONFIRM",key:1,at:0,revision:0},{ownKeys(t){nested=send(m,"CANCEL").reason; return Reflect.ownKeys(t);}}); eq(m.apply(p).reason,"APPLIED"); eq(nested,"SIMULATION_FAILED"); eq(m.status().snapshot.state,"VERIFIED"); eq(m.status().snapshot.revision,1);});
Deno.test("DSMT-38 immutable snapshots and input copy",()=>{const m=create(); const before=m.status(); yes(Object.isFrozen(m)); yes(Object.isFrozen(before)); yes(Object.isFrozen(before.snapshot)); eq(Reflect.set(before.snapshot,"state","COMPLETED"),false); const c={event:"CONFIRM",key:1,at:0,revision:0}; const r=m.apply(c); c.event="CANCEL"; eq(before.snapshot.state,"REQUESTED"); yes(Object.isFrozen(r.snapshot)); reject(m,{event:"CONFIRM",key:1,at:0,revision:0},"IDEMPOTENT_REPLAY");});
Deno.test("DSMT-39 independent instances and null prototype input",()=>{const a=create(),b=create(); const c=Object.assign(Object.create(null),{event:"CONFIRM",key:1,at:0,revision:0}); eq(a.apply(c).reason,"APPLIED"); eq(b.status().snapshot.state,"REQUESTED"); eq(send(b,"CANCEL").snapshot.state,"CANCELLED"); eq(a.status().snapshot.state,"VERIFIED");});
Deno.test("DSMT-40 fail closed across all states and exact report schema",()=>{const reports=Array.from({length:8},(_,i)=>advance(i).status()); const retry=advance(6); reports.push(send(retry,"SAFE_FAILURE")); reports.push(send(retry,"AMBIGUOUS_FAILURE")); reports.push(send(create(),"CANCEL")); reports.push(send(create(),"EXPIRE",300)); eq(new Set(reports.map(r=>r.snapshot.state)).size,12); for(const r of reports){denied(r); eq(r.mode,"OFFLINE_ONLY"); eq(r.provenance,"SYNTHETIC_STATE_MACHINE"); yes(r.syntheticOnly); eq(Object.keys(r).sort().join(","),["securityLock","deletionEnabled","dryRunAuthorized","executionAllowed","productionAuthorizationGranted","deploymentAuthorized","liveEvidenceVerified","accountDeleted","operationalInventoryComplete","version","mode","provenance","reason","snapshot","syntheticOnly"].sort().join(","));}});
