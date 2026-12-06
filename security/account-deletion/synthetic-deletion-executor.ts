/**
 * WORKNELY Stage 05.2.1 — Synthetic Deletion Executor remediation V1.0.1.
 * Offline fixtures ONLY. Not an HTTP handler, provider adapter or authority.
 * Baseline d67915af1b995331dfaaf161b826388829282eaf.
 */
import { createSyntheticDeletionStateMachine, LIMITS } from "./deletion-state-machine.ts";
// Preserve public contract version asserted by immutable SDET-01.
export const VERSION = "1.0.0";
export const REMEDIATION_VERSION = "1.0.1";
export const SCENARIOS = Object.freeze(["NORMAL","PARTIAL_DATA","LOST_DATA_RESPONSE",
  "LOST_IDENTITY_RESPONSE","VERIFY_READ_FAILURE","VERIFY_ALWAYS_FAIL",
  "UNKNOWN_OWNERSHIP","UNKNOWN_DEPENDENCY","UNKNOWN_RETENTION"] as const);
type Scenario = typeof SCENARIOS[number];
type Owner = "fixture-a" | "fixture-b";
type Kind = "resumes" | "career_analyses" | "job_applications" | "privacy_preferences" |
  "session" | "browser" | "storage" | "identity" | "device_preference" | "retained_audit";
type Row = Readonly<{id:string; owner:Owner | null; kind:Kind; value:string}>;
const DENIED = Object.freeze({securityLock:true,deletionEnabled:false,dryRunAuthorized:false,
  executionAllowed:false,productionAuthorizationGranted:false,deploymentAuthorized:false,
  liveEvidenceVerified:false,accountDeleted:false,operationalInventoryComplete:false,
  providerNetworkAllowed:false,syntheticOnly:true,wasDeferred:true} as const);
const ORDER = Object.freeze(["session","browser","storage","job_applications",
  "career_analyses","resumes","privacy_preferences"] as const);
const TARGET: Owner = "fixture-a";
const FOREIGN: Owner = "fixture-b";
const KINDS: readonly Kind[] = Object.freeze([...ORDER,"identity","retained_audit"]);
type Action = "CONFIRM" | "CANCEL" | "ADVANCE" | "RETRY";
type Command = Readonly<{action:Action;key:number;at:number;revision:number}>;
function integer(v:unknown,min:number,max:number):v is number {
  return typeof v==="number" && Number.isSafeInteger(v) && v>=min && v<=max;
}
function parse(v:unknown):Command|null {
  if(typeof v!=="object" || v===null) return null;
  const proto=Object.getPrototypeOf(v);
  if(proto!==Object.prototype && proto!==null) return null;
  const keys=Reflect.ownKeys(v), expected=["action","key","at","revision"];
  if(keys.length!==4 || keys.some(k=>typeof k!=="string" || !expected.includes(k))) return null;
  const d=Object.create(null) as Record<string,unknown>;
  for(const k of expected){
    const p=Object.getOwnPropertyDescriptor(v,k);
    if(!p || !p.enumerable || !("value" in p)) return null;
    d[k]=p.value;
  }
  if(typeof d.action!=="string" || !["CONFIRM","CANCEL","ADVANCE","RETRY"].includes(d.action) ||
    !integer(d.key,1,Number.MAX_SAFE_INTEGER) || !integer(d.at,0,LIMITS.maxSyntheticTime) ||
    !integer(d.revision,0,LIMITS.maxCommands)) return null;
  return Object.freeze({action:d.action as Action,key:d.key,at:d.at,revision:d.revision});
}
/** Scenario selects a fixed test case, never an identity, resource or authority.
 * No external fixture import, callback, adapter, credential or state import.
 * DI-01–09 modeled by fixtures; DI-10 synthetic retention; DI-11/12 unknown live.
 * Ordering is synthetic, not evidence of actual foreign keys or retention law.
 */
export function createSyntheticDeletionExecutor(scenario:unknown="NORMAL") {
  if(typeof scenario!=="string" || !SCENARIOS.includes(scenario as Scenario)) {
    throw new Error("INVALID_SYNTHETIC_SCENARIO");
  }
  const machine=createSyntheticDeletionStateMachine();
  const rows=new Map<string,Row>();
  for(const owner of [TARGET,FOREIGN] as const) {
    for(const kind of KINDS) {
      const id=owner+":"+kind;
      rows.set(id,Object.freeze({id,owner,kind,value:"synthetic:"+id}));
    }
  }
  rows.set("device:preference",Object.freeze({id:"device:preference",owner:null,
    kind:"device_preference",value:"synthetic:language"}));
  const protectedRows=[...rows.values()].filter(r=>r.owner!==TARGET || r.kind==="retained_audit");
  const ledger=new Map<number,Command>();
  let barrier=false, busy=false, halted=false, faultUsed=false, reconciliations=0;
  let verificationPassed=false;
  const protectedIntact=()=>protectedRows.every(r=>rows.get(r.id)===r) &&
    [...rows.values()].filter(r=>r.owner!==TARGET || r.kind==="retained_audit").length===protectedRows.length;
  const absent=(kind:Kind)=>![...rows.values()].some(r=>r.owner===TARGET && r.kind===kind);
  const dataAbsent=()=>ORDER.every(absent);
  function report(code:string) {
    const s=machine.status().snapshot;
    return Object.freeze({...DENIED,version:VERSION,mode:"OFFLINE_ONLY" as const,
      provenance:"SYNTHETIC_DELETION_EXECUTOR" as const,code,state:s.state,revision:s.revision,
      at:s.at,retryAt:s.retryAt,retries:s.retries,syntheticBarrier:barrier,
      syntheticTargetAccessDenied:barrier || absent("identity"),
      syntheticForeignAccessPreserved:rows.has(FOREIGN+":identity") && rows.has(FOREIGN+":session"),
      syntheticForeignIntegrity:protectedIntact(),syntheticDataAbsent:dataAbsent(),
      syntheticIdentityAbsent:absent("identity"),syntheticRetentionPreserved:protectedIntact(),
      syntheticReconciliations:reconciliations,syntheticHalted:halted,
      syntheticCompleted:s.state==="COMPLETED" && verificationPassed && !halted,
      operationalGatesClosed:0,historicalMcpBaseline:680});
  }
  function remove(kind:Kind) {
    if(!barrier || !protectedIntact()) throw new Error("FIXTURE_INVARIANT");
    const id=TARGET+":"+kind, row=rows.get(id);
    if(!row || row.owner!==TARGET || row.kind!==kind || kind==="retained_audit" ||
      kind==="device_preference") throw new Error("FIXTURE_OWNERSHIP");
    rows.delete(id);
  }
  function apply(input:unknown) {
    if(busy) return report("REENTRANCY_DENIED");
    busy=true;
    try {
      const c=parse(input);
      if(!c) return report("INVALID_INPUT");
      const prior=ledger.get(c.key);
      if(prior) return report(prior.action===c.action && prior.at===c.at &&
        prior.revision===c.revision?"IDEMPOTENT_REPLAY":"IDEMPOTENCY_CONFLICT");
      const s=machine.status().snapshot;
      if(halted) return report("MANUAL_REVIEW_REQUIRED");
      if(c.revision!==s.revision || c.at<s.at) return report("STALE_REVISION");
      if(ledger.size>=LIMITS.maxCommands) return report("CAPACITY_EXCEEDED");
      // Internal event dispatch only. A successful transition consumes the external key.
      const transition=(event:string)=>{
        const result=machine.apply({event,key:c.key,at:c.at,revision:c.revision});
        if(result.snapshot.revision!==s.revision) ledger.set(c.key,c);
        return result;
      };
      const move=(event:string)=>report(transition(event).reason);
      const review=()=>{
        halted=true;
        if(s.syntheticBarrier) transition("AMBIGUOUS_FAILURE");
        return report("MANUAL_REVIEW_REQUIRED");
      };
      if(!protectedIntact()) return review();
      if(["COMPLETED","CANCELLED","EXPIRED"].includes(s.state)) return report("TERMINAL_STATE");
      if(s.state==="MANUAL_REVIEW") return report("MANUAL_REVIEW_REQUIRED");
      if(c.action==="CONFIRM") return move("CONFIRM");
      if(c.action==="CANCEL") return move("CANCEL");
      if(c.action==="RETRY") return move("RETRY");
      if(s.state==="REQUESTED") return c.at>=s.expiresAt?move("EXPIRE"):report("CONFIRMATION_REQUIRED");
      if(s.state==="VERIFIED") {
        const result=transition("BLOCK_ACCESS");
        if(result.reason==="APPLIED") barrier=true;
        return report(result.reason);
      }
      if(!barrier || !s.syntheticBarrier) return review();
      if(s.state==="ACCESS_BLOCKED") {
        if(scenario==="UNKNOWN_OWNERSHIP" || scenario==="UNKNOWN_DEPENDENCY" ||
          scenario==="UNKNOWN_RETENTION") return review();
        // Revoke fixture session before beginning data purge.
        remove("session");
        const result=transition("BEGIN_DATA_PURGE");
        if(result.reason!=="APPLIED") {halted=true;return report("MANUAL_REVIEW_REQUIRED");}
        return report(result.reason);
      }
      if(s.state==="DATA_PURGE_PENDING") {
        if(!absent("session")) return review();
        for(const kind of ORDER.slice(1)) {
          remove(kind);
          if(scenario==="PARTIAL_DATA" && kind==="browser") {
            reconciliations++;
            return review(); // Known partial outcome; no destructive retry.
          }
        }
        if(scenario==="LOST_DATA_RESPONSE") reconciliations++;
        // Inspect authoritative private fixture state, never trust response assertions.
        if(!dataAbsent() || !protectedIntact()) return review();
        const result=transition("DATA_PURGED");
        if(result.reason!=="APPLIED") {halted=true;return report("MANUAL_REVIEW_REQUIRED");}
        return report(result.reason);
      }
      if(s.state==="DATA_PURGED") {
        if(!dataAbsent()) return review();
        return move("BEGIN_IDENTITY_PURGE");
      }
      if(s.state==="IDENTITY_PURGE_PENDING") {
        if(!dataAbsent()) return review();
        remove("identity");
        if(scenario==="LOST_IDENTITY_RESPONSE") reconciliations++;
        if(!absent("identity") || !protectedIntact()) return review();
        const result=transition("IDENTITY_PURGED");
        if(result.reason!=="APPLIED") {halted=true;return report("MANUAL_REVIEW_REQUIRED");}
        return report(result.reason);
      }
      if(s.state==="VERIFYING") {
        if(scenario==="VERIFY_ALWAYS_FAIL" || (scenario==="VERIFY_READ_FAILURE" && !faultUsed)){
          faultUsed=true;
          return move("SAFE_FAILURE");
        }
        if(!dataAbsent() || !absent("identity") || !protectedIntact() || !barrier) return review();
        const result=transition("VERIFY_COMPLETE");
        verificationPassed=result.reason==="APPLIED" && result.snapshot.state==="COMPLETED";
        return report(result.reason);
      }
      return report("INVALID_TRANSITION");
    } catch {
      // Terminal outcomes are immutable even if untrusted input inspection throws.
      const current=machine.status().snapshot;
      if(["COMPLETED","CANCELLED","EXPIRED"].includes(current.state)) {
        return report("SIMULATION_FAILED");
      }
      // Halt first; preserve all fixture effects and the access barrier.
      halted=true;
      if(current.syntheticBarrier && current.state!=="MANUAL_REVIEW") {
        barrier=true;
        // Internal-only event, derived from private state, never from failed input.
        // Select an unused key from the bounded private ledger. No external
        // command is recorded for this internal transition.
        let key=Number.MAX_SAFE_INTEGER;
        while(ledger.has(key)) key--;
        machine.apply({event:"AMBIGUOUS_FAILURE",key,at:current.at,revision:current.revision});
        // If the machine refuses escalation, halted remains true: no retry.
      }
      return report("SIMULATION_FAILED");
    } finally {busy=false;}
  }
  return Object.freeze({apply,status:()=>report("STATUS")});
}
export function getSafeSyntheticDeletionExecutorStatus(){
  return Object.freeze({...DENIED,version:VERSION,mode:"OFFLINE_ONLY" as const,
    scenarioCount:SCENARIOS.length,operationalGatesClosed:0,historicalMcpBaseline:680,
    historicalStateMachineTestsPassed:40,durablePersistenceImplemented:false,
    distributedLockingImplemented:false,authenticationImplemented:false,
    realInventoryVerified:false,operationalExecutorImplemented:false});
}
